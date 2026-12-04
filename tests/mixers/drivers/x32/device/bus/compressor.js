import { describe, it, expect } from 'vitest';
import { compressor } from '@magical-mixing/mixers/drivers/x32/device/bus/compressor.js';

const sent = [];

const c = compressor({
    read: () => undefined,
    get: () => () => {},
    set: (address, value, translate) => {
        sent.push([address, translate ? translate(value) : value]);
    },
});

const CHANNEL_ONE = 0;
const AUX_IN_ONE = 400;
const MATRIX_ONE = 300;
const MIX_BUS_ONE = 100;
const MAIN_STEREO = 200;

const asked = (feature, busId) => {
    let answer = null;
    feature.has(busId, (v) => { answer = v; });
    return answer;
};

describe('x32 bus compressor', () => {
    it('skips the aux inputs and the Effect buses', () => {
        expect(asked(c, CHANNEL_ONE)).toBe(true);
        expect(asked(c, MIX_BUS_ONE)).toBe(true);
        expect(asked(c, MAIN_STEREO)).toBe(true);
        expect(asked(c, MATRIX_ONE)).toBe(true);
        expect(asked(c, AUX_IN_ONE)).toBe(false);
    });

    it('writes the ranges the desk publishes', () => {
        sent.length = 0;
        c.threshold.set(CHANNEL_ONE, -60);
        c.gain.set(CHANNEL_ONE, 24);
        c.mix.set(CHANNEL_ONE, 100);
        c.knee.set(MIX_BUS_ONE, 0);
        expect(sent).toEqual([
            ['/ch/01/dyn/thr', 0],
            ['/ch/01/dyn/mgain', 0.999999],
            ['/ch/01/dyn/mix', 0.999999],
            ['/bus/01/dyn/knee', 0],
        ]);
        expect(c.threshold.minimum).toBe(-60);
        expect(c.gain.maximum).toBe(24);
        expect(c.knee.step).toBe(1);
    });

    it('offers the twelve ratios, defaulting to 2:1', () => {
        const ratios = c.ratio.options(CHANNEL_ONE);
        expect(ratios).toHaveLength(12);
        expect(ratios[0].name).toBe('1.1:1');
        expect(ratios[11].name).toBe('100:1');
        expect(c.ratio.defaultOption(CHANNEL_ONE).name).toBe('2:1');
    });

    it('names the two-value switches instead of leaving them as numbers', () => {
        expect(c.mode.options(CHANNEL_ONE).map(o => o.name)).toEqual(['Compressor', 'Expander']);
        expect(c.envelope.options(CHANNEL_ONE).map(o => o.name)).toEqual(['Linear', 'Logarithmic']);
        expect(c.determination.options(CHANNEL_ONE).map(o => o.name)).toEqual(['Peak', 'RMS']);
    });

    it('says where it sits relative to the equalizer', () => {
        sent.length = 0;
        c.position.set(CHANNEL_ONE, 1);
        expect(sent).toEqual([['/ch/01/dyn/pos', 1]]);
        expect(c.position.options(CHANNEL_ONE).map(o => o.name)).toEqual(['Pre EQ', 'Post EQ']);
        expect(c.position.defaultOption(CHANNEL_ONE).name).toBe('Pre EQ');
    });

    it('shares the key source list with the gate', () => {
        expect(c.sidechain.source.options(CHANNEL_ONE)).toHaveLength(65);
    });
});
