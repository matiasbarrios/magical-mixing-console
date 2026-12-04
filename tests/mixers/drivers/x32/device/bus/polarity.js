import { describe, it, expect } from 'vitest';
import { polarity } from '@magical-mixing/mixers/drivers/x32/device/bus/polarity.js';

const sent = [];

const p = polarity({
    read: () => undefined,
    get: () => () => {},
    set: (address, value, translate) => {
        sent.push([address, translate ? translate(value) : value]);
    },
});

const CHANNEL_ONE = 0;
const AUX_IN_EIGHT = 407;
const FX_RETURN_ONE = 600;
const MIX_BUS_ONE = 100;
const MAIN_STEREO = 200;
const MATRIX_TWO = 301;

const asked = busId => {
    let answer = null;
    p.has(busId, (v) => { answer = v; });
    return answer;
};

describe('x32 bus polarity', () => {
    it('inverts at the channel, the aux input and the matrix, and nowhere else', () => {
        expect(asked(CHANNEL_ONE)).toBe(true);
        expect(asked(AUX_IN_EIGHT)).toBe(true);
        expect(asked(MATRIX_TWO)).toBe(true);
        expect(asked(MIX_BUS_ONE)).toBe(false);
        expect(asked(MAIN_STEREO)).toBe(false);
        expect(asked(FX_RETURN_ONE)).toBe(false);
    });

    // The matrix one follows the node list, not the config/preamp the protocol sheet prints
    it('writes under preamp on every bus that has it', () => {
        sent.length = 0;
        p.set(CHANNEL_ONE, true);
        p.set(AUX_IN_EIGHT, false);
        p.set(MATRIX_TWO, true);
        expect(sent).toEqual([
            ['/ch/01/preamp/invert', 1],
            ['/auxin/08/preamp/invert', 0],
            ['/mtx/02/preamp/invert', 1],
        ]);
    });
});
