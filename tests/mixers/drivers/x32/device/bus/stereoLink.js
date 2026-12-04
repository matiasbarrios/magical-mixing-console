import { describe, it, expect } from 'vitest';
import { stereoLink } from '@magical-mixing/mixers/drivers/x32/device/bus/stereoLink.js';

const sent = [];

const l = stereoLink({
    read: () => undefined,
    get: () => () => {},
    set: (address, value, translate) => {
        sent.push([address, translate ? translate(value) : value]);
    },
});

const CHANNEL_ONE = 0;
const CHANNEL_THIRTY_TWO = 31;
const AUX_IN_SEVEN = 406;
const FX_RETURN_ONE_RIGHT = 601;
const FX_RETURN_FOUR_LEFT = 606;
const MIX_BUS_SIXTEEN = 115;
const MAIN_STEREO = 200;
const MAIN_MONO = 201;
const MATRIX_FIVE = 304;
const MONITOR = 500;

const asked = busId => {
    let answer = null;
    l.has(busId, (v) => { answer = v; });
    return answer;
};

describe('x32 bus stereo link', () => {
    it('pairs every type that has a list, and neither main nor the monitor', () => {
        expect(asked(CHANNEL_ONE)).toBe(true);
        expect(asked(AUX_IN_SEVEN)).toBe(true);
        expect(asked(FX_RETURN_ONE_RIGHT)).toBe(true);
        expect(asked(MIX_BUS_SIXTEEN)).toBe(true);
        expect(asked(MATRIX_FIVE)).toBe(true);
        expect(asked(MAIN_STEREO)).toBe(false);
        expect(asked(MAIN_MONO)).toBe(false);
        expect(asked(MONITOR)).toBe(false);
    });

    it('writes the switch of the pair, from either half', () => {
        sent.length = 0;
        l.set(CHANNEL_ONE, true);
        l.set(CHANNEL_THIRTY_TWO, true);
        l.set(AUX_IN_SEVEN, false);
        l.set(FX_RETURN_ONE_RIGHT, true);
        l.set(FX_RETURN_FOUR_LEFT, true);
        l.set(MIX_BUS_SIXTEEN, true);
        l.set(MATRIX_FIVE, true);
        expect(sent).toEqual([
            ['/config/chlink/1-2', 1],
            ['/config/chlink/31-32', 1],
            ['/config/auxlink/7-8', 0],
            ['/config/fxlink/1-2', 1],
            ['/config/fxlink/7-8', 1],
            ['/config/buslink/15-16', 1],
            ['/config/mtxlink/5-6', 1],
        ]);
    });

    // The Effect buses are labelled 1L to 4R, so the side comes from their place, not the label
    it('names the side and the other half', () => {
        expect(l.side(CHANNEL_ONE)).toBe('L');
        expect(l.pair(CHANNEL_ONE)).toBe(CHANNEL_ONE + 1);
        expect(l.side(CHANNEL_THIRTY_TWO)).toBe('R');
        expect(l.pair(CHANNEL_THIRTY_TWO)).toBe(CHANNEL_THIRTY_TWO - 1);
        expect(l.side(FX_RETURN_ONE_RIGHT)).toBe('R');
        expect(l.pair(FX_RETURN_ONE_RIGHT)).toBe(FX_RETURN_ONE_RIGHT - 1);
        expect(l.side(MATRIX_FIVE)).toBe('L');
        expect(l.pair(MATRIX_FIVE)).toBe(MATRIX_FIVE + 1);
    });
});
