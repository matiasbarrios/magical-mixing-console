import { describe, it, expect } from 'vitest';
import { gate } from '@magical-mixing/mixers/drivers/x32/device/bus/gate.js';

const sent = [];

const io = {
    read: () => undefined,
    get: () => () => {},
    set: (address, value, translate) => {
        sent.push([address, translate ? translate(value) : value]);
    },
};

const g = gate(io);

const CHANNEL_ONE = 0;
const MIX_BUS_ONE = 100;
const MAIN_STEREO = 200;

const asked = (feature, busId) => {
    let answer = null;
    feature.has(busId, (v) => { answer = v; });
    return answer;
};

describe('x32 bus gate', () => {
    it('belongs to channels and to nothing else', () => {
        expect(asked(g, CHANNEL_ONE)).toBe(true);
        expect(asked(g, MIX_BUS_ONE)).toBe(false);
        expect(asked(g, MAIN_STEREO)).toBe(false);
        expect(asked(g.threshold, MIX_BUS_ONE)).toBe(false);
    });

    it('writes the ranges the desk publishes', () => {
        sent.length = 0;
        g.threshold.set(CHANNEL_ONE, -80);
        g.threshold.set(CHANNEL_ONE, 0);
        g.range.set(CHANNEL_ONE, 3);
        g.attack.set(CHANNEL_ONE, 120);
        expect(sent).toEqual([
            ['/ch/01/gate/thr', 0],
            ['/ch/01/gate/thr', 0.999999],
            ['/ch/01/gate/range', 0],
            ['/ch/01/gate/attack', 0.999999],
        ]);
        expect(g.threshold.minimum).toBe(-80);
        expect(g.range.maximum).toBe(60);
        expect(g.release.maximum).toBe(4000);
    });

    it('inverts nothing: the desk stores the gate as on', () => {
        sent.length = 0;
        g.on.set(CHANNEL_ONE, true);
        g.sidechain.on.set(CHANNEL_ONE, false);
        expect(sent).toEqual([
            ['/ch/01/gate/on', 1],
            ['/ch/01/gate/filter/on', 0],
        ]);
    });

    // off, the 32 inputs, 6 aux, the USB pair, the 8 outputs of FX 1 to 4 and the 16 secondary buses
    it('offers the 65 key sources the desk counts', () => {
        const sources = g.sidechain.source.options(CHANNEL_ONE);
        expect(sources).toHaveLength(65);
        expect(sources[0]).toEqual({ id: 0, name: 'Self' });
        expect(sources[32]).toEqual({ id: 32, type: 'channel', number: '32' });
        expect(sources[33]).toEqual({ id: 33, type: 'auxin', number: '1' });
        expect(sources[39]).toEqual({ id: 39, name: 'USB L' });
        expect(sources[41]).toEqual({ id: 41, name: 'FX 1 L' });
        expect(sources[64]).toEqual({ id: 64, type: 'secondary', number: '16' });
    });

    it('offers the five modes, defaulting to the gate', () => {
        expect(g.mode.options(CHANNEL_ONE)).toHaveLength(5);
        expect(g.mode.defaultOption(CHANNEL_ONE).name).toBe('Gate');
    });
});
