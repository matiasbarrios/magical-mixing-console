import { describe, it, expect, beforeEach } from 'vitest';
import { talkback } from '@magical-mixing/mixers/drivers/x32/device/talkback/index.js';

const values = {};
const sent = [];

const t = talkback({
    read: address => values[address],
    readFresh: address => values[address],
    get: () => () => {},
    set: (address, value, translate) => {
        if (!address) return;
        const next = translate ? translate(value) : value;
        if (next === undefined) return;
        sent.push([address, next]);
    },
    model: 'X32',
});

const A = 0;
const B = 1;
const SECONDARY_ONE = 100;
const SECONDARY_SIXTEEN = 115;
const MAIN_STEREO = 200;
const MAIN_MONO = 201;
const CHANNEL_ONE = 0;

const asked = (feature, ...ids) => {
    let answer = null;
    feature.has(...ids, (v) => { answer = v; });
    return answer;
};

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
});

describe('x32 talkback', () => {
    it('carries the two paths the desk has', () => {
        expect(t.options).toEqual([{ id: 0, name: 'A' }, { id: 1, name: 'B' }]);
        expect(asked(t.on, A)).toBe(true);
        expect(asked(t.on, B)).toBe(true);
        expect(asked(t.on, 2)).toBe(false);
    });

    it('shares the enable and the microphone between both paths', () => {
        t.enabled.set(true);
        t.source.set(1);
        expect(sent).toEqual([['/config/talk/enable', 1], ['/config/talk/source', 1]]);
        expect(t.source.options()).toEqual([
            { id: 0, name: 'Internal' }, { id: 1, name: 'External' },
        ]);
    });

    it('presses talk on the status address, not the config one', () => {
        t.on.set(A, true);
        t.on.set(B, false);
        expect(sent).toEqual([['/-stat/talk/A', 1], ['/-stat/talk/B', 0]]);
    });

    it('keeps dim, latch and level on each path', () => {
        t.dim.set(A, true);
        t.latch.set(B, true);
        t.level.set(A, -10);
        expect(sent[0]).toEqual(['/config/talk/A/dim', 1]);
        expect(sent[1]).toEqual(['/config/talk/B/latch', 1]);
        expect(sent[2][0]).toBe('/config/talk/A/level');
        expect(t.level.minimum).toBe(-90);
        expect(t.level.maximum).toBe(10);
    });
});


describe('x32 talkback destinations', () => {
    // Eighteen bits, and the desk has exactly eighteen buses that can take talkback
    it('reaches the sixteen mix buses and the two mains, and nothing else', () => {
        const where = t.to.options(A);
        expect(where).toHaveLength(18);
        expect(where.filter(b => b.type === 'secondary')).toHaveLength(16);
        expect(where.filter(b => b.type === 'main')).toHaveLength(2);
        expect(asked(t.to.on, A, CHANNEL_ONE)).toBe(false);
        expect(asked(t.to.on, A, SECONDARY_ONE)).toBe(true);
        expect(asked(t.to.on, A, MAIN_MONO)).toBe(true);
    });

    it('reads one destination as one bit of the map', () => {
        values['/config/talk/A/destmap'] = 0;
        expect(t.to.on.read(A, SECONDARY_ONE)).toBe(false);
        values['/config/talk/A/destmap'] = 1;
        expect(t.to.on.read(A, SECONDARY_ONE)).toBe(true);
        expect(t.to.on.read(A, SECONDARY_ONE + 1)).toBe(false);
        // The two mains sit at the top of the run
        values['/config/talk/A/destmap'] = 1 << 16;
        expect(t.to.on.read(A, MAIN_STEREO)).toBe(true);
        values['/config/talk/A/destmap'] = 1 << 17;
        expect(t.to.on.read(A, MAIN_MONO)).toBe(true);
        expect(t.to.on.read(A, MAIN_STEREO)).toBe(false);
        expect(t.to.on.read(A, SECONDARY_SIXTEEN)).toBe(false);
    });

    // Writing one destination means writing the whole map back, so what is already set
    // has to survive the write
    it('keeps the other destinations when one is switched', () => {
        values['/config/talk/A/destmap'] = 0b101;
        t.to.on.set(A, SECONDARY_ONE + 1, true);
        expect(sent[0]).toEqual(['/config/talk/A/destmap', 0b111]);

        sent.length = 0;
        t.to.on.set(A, SECONDARY_ONE, false);
        expect(sent[0]).toEqual(['/config/talk/A/destmap', 0b100]);
    });

    it('writes nothing while the desk has not answered', () => {
        t.to.on.set(B, MAIN_STEREO, true);
        expect(sent).toEqual([]);
    });
});
