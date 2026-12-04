import { describe, it, expect } from 'vitest';
import { lowCut } from '@magical-mixing/mixers/drivers/x32/device/bus/lowCut.js';

const sent = [];

const l = lowCut({
    read: () => undefined,
    get: () => () => {},
    set: (address, value, translate) => {
        sent.push([address, translate ? translate(value) : value]);
    },
});

const CHANNEL_ONE = 0;
const CHANNEL_THIRTY_TWO = 31;
const AUX_IN_ONE = 400;
const MIX_BUS_ONE = 100;
const MATRIX_ONE = 300;

const asked = (feature, busId) => {
    let answer = null;
    feature.has(busId, (v) => { answer = v; });
    return answer;
};

describe('x32 bus low cut', () => {
    // The aux input's preamp has a trim and an invert, and no filter
    it('is on the channel only', () => {
        expect(asked(l, CHANNEL_ONE)).toBe(true);
        expect(asked(l.frequency, CHANNEL_THIRTY_TWO)).toBe(true);
        expect(asked(l, AUX_IN_ONE)).toBe(false);
        expect(asked(l.on, MIX_BUS_ONE)).toBe(false);
        expect(asked(l, MATRIX_ONE)).toBe(false);
    });

    it('runs from 20 to 400 Hz on a logarithmic wire', () => {
        expect(l.frequency.minimum).toBe(20);
        expect(l.frequency.maximum).toBe(400);
        sent.length = 0;
        l.on.set(CHANNEL_ONE, true);
        l.frequency.set(CHANNEL_ONE, 20);
        l.frequency.set(CHANNEL_THIRTY_TWO, 400);
        l.frequency.set(CHANNEL_ONE, Math.sqrt(20 * 400));
        expect(sent[0]).toEqual(['/ch/01/preamp/hpon', 1]);
        expect(sent[1]).toEqual(['/ch/01/preamp/hpf', 0]);
        expect(sent[2][0]).toBe('/ch/32/preamp/hpf');
        expect(sent[2][1]).toBeCloseTo(1);
        expect(sent[3][1]).toBeCloseTo(0.5);
    });
});
