import { describe, it, expect } from 'vitest';
import { equalizer } from '@magical-mixing/mixers/drivers/x32/device/bus/equalizer.js';

const sent = [];

const eq = equalizer({
    read: () => undefined,
    get: () => () => {},
    set: (address, value, translate) => {
        sent.push([address, translate ? Number(translate(value).toFixed(6)) : value]);
    },
});

const CHANNEL_ONE = 0;
const AUX_IN_ONE = 400;
const MIX_BUS_ONE = 100;
const MAIN_STEREO = 200;

const asked = (feature, ...args) => {
    let answer = null;
    feature.has(...args, (v) => { answer = v; });
    return answer;
};

describe('x32 bus equalizer', () => {
    it('reaches every bus type, unlike the gate and the compressor', () => {
        expect(asked(eq, CHANNEL_ONE)).toBe(true);
        expect(asked(eq, AUX_IN_ONE)).toBe(true);
        expect(asked(eq, MIX_BUS_ONE)).toBe(true);
    });

    // Ids start at zero on our side; the desk numbers its bands from one. On a channel the
    // low cut takes the zero, so the ids land on the desk's own numbers.
    it('numbers bands from zero and names them from one', () => {
        const bands = eq.parametric.options(AUX_IN_ONE);
        expect(bands[0]).toEqual({ id: 0, name: '1' });
        expect(bands[3]).toEqual({ id: 3, name: '4' });
        const channel = eq.parametric.options(CHANNEL_ONE);
        expect(channel[0]).toEqual({ id: 0, name: 'Low cut' });
        expect(channel[1]).toEqual({ id: 1, name: '1' });
        expect(channel[4]).toEqual({ id: 4, name: '4' });
    });

    // Four bands on channels and aux inputs, plus the low cut on a channel; six on secondary
    // buses, mains and matrices.
    it('counts bands by bus type', () => {
        expect(eq.parametric.options(CHANNEL_ONE)).toHaveLength(5);
        expect(eq.parametric.options(AUX_IN_ONE)).toHaveLength(4);
        expect(eq.parametric.options(MIX_BUS_ONE)).toHaveLength(6);
        expect(eq.parametric.options(MAIN_STEREO)).toHaveLength(6);
    });

    it('refuses a band the bus does not have', () => {
        expect(asked(eq.parametric.gain, CHANNEL_ONE, 4)).toBe(true);
        expect(asked(eq.parametric.gain, CHANNEL_ONE, 5)).toBe(false);
        expect(asked(eq.parametric.gain, AUX_IN_ONE, 4)).toBe(false);
        expect(asked(eq.parametric.gain, MIX_BUS_ONE, 5)).toBe(true);
        expect(asked(eq.parametric.gain, MIX_BUS_ONE, 6)).toBe(false);
    });

    // The desk runs Q downwards: the widest sits at the bottom of the wire range.
    it('writes Q upside down, the way the desk holds it', () => {
        sent.length = 0;
        eq.parametric.q.set(CHANNEL_ONE, 1, 10);
        eq.parametric.q.set(CHANNEL_ONE, 1, 0.3);
        expect(sent).toEqual([
            ['/ch/01/eq/1/q', 0],
            ['/ch/01/eq/1/q', 0.999999],
        ]);
        expect(eq.parametric.q.minimum).toBe(0.3);
        expect(eq.parametric.q.maximum).toBe(10);
    });

    it('writes gain and frequency over their own ranges', () => {
        sent.length = 0;
        eq.parametric.gain.set(MIX_BUS_ONE, 5, -15);
        eq.parametric.frequency.set(MIX_BUS_ONE, 5, 20);
        expect(sent).toEqual([
            ['/bus/01/eq/6/g', 0],
            ['/bus/01/eq/6/f', 0],
        ]);
        expect(eq.parametric.frequency.maximum(MIX_BUS_ONE, 0)).toBe(20000);
    });

    it('offers the six band shapes the desk names', () => {
        const types = eq.parametric.type.options(CHANNEL_ONE, 1);
        expect(types.map(t => t.name)).toEqual([
            'Low cut', 'Low shelf', 'Parametric', 'Vintage', 'High shelf', 'High cut',
        ]);
    });

    // The surface controls appendix lists eq/N/on, but the desk does not answer it
    it('has no switch on a band other than the low cut', () => {
        sent.length = 0;
        eq.parametric.on.set(CHANNEL_ONE, 2, true);
        eq.parametric.on.set(MIX_BUS_ONE, 5, false);
        expect(sent).toEqual([]);
        expect(asked(eq.parametric.on, CHANNEL_ONE, 2)).toBe(false);
        expect(asked(eq.parametric.on, MIX_BUS_ONE, 5)).toBe(false);
        expect(asked(eq.parametric.on, CHANNEL_ONE, 0)).toBe(true);
    });
});


describe('x32 channel low cut band', () => {
    it('is the first band of a channel and of nothing else', () => {
        expect(eq.parametric.isLowCut(CHANNEL_ONE, 0)).toBe(true);
        expect(eq.parametric.isLowCut(CHANNEL_ONE, 1)).toBe(false);
        expect(eq.parametric.isLowCut(AUX_IN_ONE, 0)).toBe(false);
        expect(eq.parametric.isLowCut(MIX_BUS_ONE, 0)).toBe(false);
    });

    it('switches, tunes and slopes through the preamp', () => {
        sent.length = 0;
        eq.parametric.on.set(CHANNEL_ONE, 0, true);
        eq.parametric.frequency.set(CHANNEL_ONE, 0, 400);
        eq.parametric.type.set(CHANNEL_ONE, 0, 2);
        expect(sent).toEqual([
            ['/ch/01/preamp/hpon', 1],
            ['/ch/01/preamp/hpf', 0.999999],
            ['/ch/01/preamp/hpslope', 2],
        ]);
        expect(eq.parametric.frequency.minimum(CHANNEL_ONE, 0)).toBe(20);
        expect(eq.parametric.frequency.maximum(CHANNEL_ONE, 0)).toBe(400);
        expect(eq.parametric.frequency.maximum(CHANNEL_ONE, 1)).toBe(20000);
    });

    // The slope is the band's type. The band has no Q, so each is drawn with a fixed one
    it('offers the three slopes as its types', () => {
        const types = eq.parametric.type.options(CHANNEL_ONE, 0);
        expect(types.map(t => t.name)).toEqual(['Low cut 12', 'Low cut 18', 'Low cut 24']);
        expect(types.map(t => t.preset)).toEqual([
            'highPassFixedQ', 'highPass3FixedQ', 'highPass4FixedQ',
        ]);
        expect(eq.parametric.type.defaultOption(CHANNEL_ONE, 0).name).toBe('Low cut 12');
    });

    // No Q, and a gain that stays at zero so the chart cannot drag it
    it('has neither Q nor gain of its own', () => {
        expect(asked(eq.parametric.q, CHANNEL_ONE, 0)).toBe(false);
        expect(eq.parametric.gain.read(CHANNEL_ONE, 0)).toBe(0);
        sent.length = 0;
        eq.parametric.gain.set(CHANNEL_ONE, 0, 12);
        expect(sent).toEqual([]);
    });
});
