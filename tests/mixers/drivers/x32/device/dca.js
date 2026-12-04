import { describe, it, expect } from 'vitest';
import { dca as group } from '@magical-mixing/mixers/drivers/x32/device/dca/index.js';
import { dca as assignment } from '@magical-mixing/mixers/drivers/x32/device/bus/dca.js';

const asked = (fn, ...args) => {
    let answer = null;
    fn(...args, (v) => { answer = v; });
    return answer;
};

const recording = (readValue) => {
    const sent = [];
    const stored = {};
    const io = {
        read: address => (address in stored ? stored[address] : readValue),
        readFresh: address => (address in stored ? stored[address] : readValue),
        get: () => () => {},
        set: (address, value, translate) => {
            const next = translate ? translate(value) : value;
            if (next === undefined) return;
            stored[address] = next;
            sent.push([address, next]);
        },
    };
    return { sent, stored, io };
};

describe('x32 DCAs', () => {
    const { sent, io } = recording(0);
    const feature = group(io);

    it('lists the eight, with a meter either side of the fader', () => {
        expect(feature.options.map(o => o.number)).toEqual([
            '1', '2', '3', '4', '5', '6', '7', '8',
        ]);
        expect(asked(feature.has)).toBe(true);
        expect(asked(feature.mute.has, 0)).toBe(true);
        expect(asked(feature.mute.has, 7)).toBe(true);
        expect(asked(feature.mute.has, 8)).toBe(false);
        expect(feature.level.minimum).toBe(-90);
        expect(feature.level.maximum).toBe(10);
        expect(asked(feature.level.pre.has, 0)).toBe(true);
        expect(asked(feature.level.post.has, 7)).toBe(true);
        expect(asked(feature.level.pre.has, 8)).toBe(false);
    });

    it('writes mute as the inverse of on, and the fader on the bus law', () => {
        sent.length = 0;
        feature.mute.set(0, true);
        feature.mute.set(7, false);
        feature.level.set(0, 0);
        expect(sent).toEqual([
            ['/dca/1/on', 0],
            ['/dca/8/on', 1],
            ['/dca/1/fader', 0.75],
        ]);
    });

    it('writes the name, the color and the picture the desk stores', () => {
        sent.length = 0;
        feature.name.set(0, 'Vocals');
        feature.color.set(1, 3);
        feature.icon.set(0, 0);
        feature.icon.set(1, 4);
        expect(sent).toEqual([
            ['/dca/1/config/name', 'Vocals'],
            ['/dca/2/config/color', 3],
            ['/dca/1/config/icon', 1],
            ['/dca/2/config/icon', 5],
        ]);
    });

    it('solos on switches 73 and 80', () => {
        sent.length = 0;
        feature.solo.set(0, true);
        feature.solo.set(7, false);
        expect(sent).toEqual([
            ['/-stat/solosw/73', 1],
            ['/-stat/solosw/80', 0],
        ]);
    });
});

describe('x32 bus DCA', () => {
    const { sent, stored, io } = recording(0);
    const feature = assignment(io);

    it('is on every bus except the monitor', () => {
        expect(asked(feature.has, 0)).toBe(true);
        expect(asked(feature.has, 400)).toBe(true);
        expect(asked(feature.has, 100)).toBe(true);
        expect(asked(feature.has, 300)).toBe(true);
        expect(asked(feature.has, 200)).toBe(true);
        expect(asked(feature.has, 201)).toBe(true);
        expect(asked(feature.has, 500)).toBe(false);
        expect(asked(feature.on.has, 500, 0)).toBe(false);
        expect(asked(feature.on.has, 0, 8)).toBe(false);
    });

    it('reads bit 0 as DCA 1 and bit 7 as DCA 8', () => {
        stored['/ch/01/grp/dca'] = 1;
        expect(feature.on.read(0, 0)).toBe(true);
        expect(feature.on.read(0, 1)).toBe(false);
        stored['/main/st/grp/dca'] = 128;
        expect(feature.on.read(200, 7)).toBe(true);
        expect(feature.on.read(200, 0)).toBe(false);
    });

    it('sets one bit and leaves the others', () => {
        stored['/ch/01/grp/dca'] = 2;
        stored['/bus/01/grp/dca'] = 2;
        stored['/main/m/grp/dca'] = 2;
        sent.length = 0;
        feature.on.set(0, 0, true);
        feature.on.set(100, 1, false);
        feature.on.set(201, 7, true);
        expect(sent).toEqual([
            ['/ch/01/grp/dca', 3],
            ['/bus/01/grp/dca', 0],
            ['/main/m/grp/dca', 130],
        ]);
    });

    it('writes nothing while the desk has not answered', () => {
        const unknown = recording(undefined);
        assignment(unknown.io).on.set(0, 2, true);
        expect(unknown.sent).toEqual([]);
    });
});
