import { describe, it, expect } from 'vitest';
import {
    floatsRead, gainsRead, inOutGet, linearToDb, meterSubscription, rtaRead,
} from '@magical-mixing/mixers/drivers/x32/device/meters.js';
import { busMeterGet } from '@magical-mixing/mixers/drivers/x32/device/bus/options.js';
import { level } from '@magical-mixing/mixers/drivers/x32/device/bus/level.js';
import { patchOutInVolumeIndex } from '@magical-mixing/mixers/drivers/x32/device/patchbay/patchOutIn.js';
import { meter } from '@magical-mixing/mixers/drivers/x32/device/bus/to/meter.js';

// A blob as the OSC layer hands it over: the desk's own count, then the values
const blob = (width, values, write) => {
    const buffer = Buffer.alloc(4 + (values.length * width));
    buffer.writeInt32LE(values.length, 0);
    values.forEach((v, i) => write(buffer, v, 4 + (i * width)));
    return buffer;
};

const floats = values => blob(4, values, (b, v, at) => b.writeFloatLE(v, at));

const shorts = values => blob(2, values, (b, v, at) => b.writeInt16LE(v, at));

describe('x32 meters', () => {
    it('reads a linear level as dB, flooring silence', () => {
        expect(linearToDb(1)).toBeCloseTo(0);
        expect(linearToDb(0.5)).toBeCloseTo(-6.02, 2);
        expect(linearToDb(8)).toBeCloseTo(18.06, 2);
        expect(linearToDb(0)).toBe(-128);
    });

    it('reads a bank of floats, and nothing from a blob too short for it', () => {
        expect(floatsRead(6)(floats([1, 0.5, 1, 0]))).toEqual([
            0, expect.closeTo(-6.02, 2), 0, -128,
        ]);
        expect(floatsRead(6)(floats([1, 1]))).toEqual([]);
    });

    it('reads the analyser as dB times 256', () => {
        const values = Array.from({ length: 100 }, () => -64 * 256);
        values[0] = -32768;
        values[99] = 0;
        const read = rtaRead(shorts(values));
        expect(read).toHaveLength(100);
        expect([read[0], read[1], read[99]]).toEqual([-128, -64, 0]);
    });

    it('reads the gains of bank 16, and automix as a base 2 logarithm', () => {
        const values = Array(96).fill(32767);
        values[88] = -256;
        const read = gainsRead(shorts(values));
        expect(read[0]).toBeCloseTo(0);
        expect(read[88]).toBeCloseTo(-6.02, 2);
    });

    it('asks through an alias of its own, and renews and stops by it', () => {
        const s = meterSubscription(6, { argOne: 17 });
        expect(s.address).toBe('/batchsubscribe');
        expect(s.args).toEqual(['/meters/6/17/0', '/meters/6', 17, 0, 1]);
        expect(s.addressToListenTo).toBe('/meters/6/17/0');
        expect(s.renew).toEqual({ address: '/renew', args: ['/meters/6/17/0'] });
        expect(s.unsubscribe).toEqual({ address: '/unsubscribe', args: ['/meters/6/17/0'] });
        expect(meterSubscription(4).addressToListenTo).toBe('/meters/4');
    });

    // Each bank answers with its values numbered from zero, so a value of -i is index i
    const placed = (busId, pick) => {
        let at = null;
        const subscribe = (subscription, onValue, translate) => {
            const bank = Array.from({ length: 96 }, (unused, i) => -i);
            at = { bank: subscription.addressToListenTo, value: translate(bank) };
            return () => {};
        };
        busMeterGet(subscribe, busId, pick, () => {});
        return at;
    };

    it('finds each bus ahead of its fader in banks 1 to 3', () => {
        const levels = m => m.levels;
        expect(placed(31, levels)).toEqual({ bank: '/meters/1', value: [-31] });
        expect(placed(401, levels)).toEqual({ bank: '/meters/3', value: [-7] });
        expect(placed(607, levels)).toEqual({ bank: '/meters/3', value: [-21] });
        expect(placed(115, levels)).toEqual({ bank: '/meters/2', value: [-15] });
        expect(placed(305, levels)).toEqual({ bank: '/meters/2', value: [-21] });
        expect(placed(200, levels)).toEqual({ bank: '/meters/2', value: [-22, -23] });
        expect(placed(201, levels)).toEqual({ bank: '/meters/2', value: [-24] });
        expect(placed(500, levels)).toBe(null);
    });

    it('finds the gains beside the levels, where the bus has them', () => {
        const gains = m => [m.gate, m.compressor];
        expect(placed(1, gains).value).toEqual([-33, -65]);
        expect(placed(100, gains).value).toEqual([undefined, -25]);
        expect(placed(305, gains).value).toEqual([undefined, -46]);
        expect(placed(200, gains).value).toEqual([undefined, -47]);
        expect(placed(201, gains).value).toEqual([undefined, -48]);
        expect(placed(400, gains).value).toEqual([undefined, undefined]);
    });

    it('adds the fader after the level, and gives silence while muted', () => {
        const values = { '/ch/01/mix/fader': 0.75, '/ch/01/mix/on': 1 };
        let deliver;
        const io = {
            read: address => values[address],
            get: () => () => {},
            set: () => {},
            subscribe: (subscription, onValue, translate) => {
                deliver = v => onValue(translate(v));
                return () => {};
            },
        };
        const heard = [];
        level(io).post.get(0, v => heard.push(v));
        const bank = Array.from({ length: 96 }, () => -20);
        deliver(bank);
        values['/ch/01/mix/on'] = 0;
        deliver(bank);
        expect(heard[0]).toBe(-20);
        expect(heard[1]).toBeLessThan(-100);
    });

    it('finds each PatchOutIn in the routing bank', () => {
        expect(patchOutInVolumeIndex(0)).toBe(40);
        expect(patchOutInVolumeIndex(115)).toBe(71);
        expect(patchOutInVolumeIndex(205)).toBe(77);
    });

    it('answers nothing while bank 4 has no index to read', () => {
        const heard = [];
        let deliver;
        const subscribe = (subscription, onValue, translate) => {
            deliver = values => onValue(translate(values));
            return () => {};
        };
        let index = null;
        inOutGet(subscribe, () => index, v => heard.push(v));
        deliver([-10, -20]);
        index = 1;
        deliver([-10, -20]);
        expect(heard).toEqual([-20]);
    });

    // A screen of sends shows every source at once; one strip each would be forty
    it('reads the sends of many sources from one shared bank', () => {
        const asked = new Set();
        const deliveries = [];
        const subscribe = (subscription, onValue, translate) => {
            asked.add(subscription.addressToListenTo);
            deliveries.push(values => onValue(translate(values)));
            return () => {};
        };
        const io = {
            read: () => undefined, get: () => () => {}, set: () => {}, subscribe,
        };
        const heard = [];
        const { source } = meter(io);
        [0, 1, 400, 600].forEach(from => source.get(from, 100, v => heard.push(v)));
        expect([...asked]).toEqual(['/meters/0']);
        const bank = Array.from({ length: 70 }, (unused, i) => -i);
        deliveries.forEach(deliver => deliver(bank));
        expect(heard).toEqual([-0, -1, -32, -40]);
    });
});
