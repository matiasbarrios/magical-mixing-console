import { describe, it, expect } from 'vitest';
import { insert } from '@magical-mixing/mixers/drivers/x32/device/bus/insert.js';

const sent = [];

const i = insert({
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

const asked = (feature, busId) => {
    let answer = null;
    feature.has(busId, (v) => { answer = v; });
    return answer;
};

describe('x32 bus insert', () => {
    it('reaches the same buses as the compressor', () => {
        expect(asked(i, CHANNEL_ONE)).toBe(true);
        expect(asked(i, MIX_BUS_ONE)).toBe(true);
        expect(asked(i, MATRIX_ONE)).toBe(true);
        expect(asked(i, AUX_IN_ONE)).toBe(false);
    });

    // Off, then the eight effect slots split into left and right, then the six aux sends.
    // Each FX slot names the FX it is, and the aux sends name none.
    it('offers the twenty-three things the desk can insert', () => {
        const options = i.fx.options(CHANNEL_ONE);
        expect(options).toHaveLength(23);
        expect(options[0]).toEqual({ id: 0, name: 'Off', fxId: null });
        expect(options[1].name).toBe('FX 1 L');
        expect(options[16].name).toBe('FX 8 R');
        expect(options[2].fxId).toBe(0);
        expect(options[16].fxId).toBe(7);
        expect(options[22]).toEqual({ id: 22, name: 'Aux 6' });
        expect(i.fx.unassignedOption).toEqual({ id: 0, name: 'Off', fxId: null });
    });

    // Pre-EQ and post-EQ, the same referent the compressor uses. 0 is PRE.
    it('carries an insertion point the X Air desks do not have', () => {
        sent.length = 0;
        i.position.set(MIX_BUS_ONE, 1);
        expect(sent).toEqual([['/bus/01/insert/pos', 1]]);
        expect(i.position.options(MIX_BUS_ONE).map(o => o.name)).toEqual(['Pre EQ', 'Post EQ']);
    });

    it('writes the switch and the selection', () => {
        sent.length = 0;
        i.on.set(CHANNEL_ONE, true);
        i.fx.set(MIX_BUS_ONE, 5);
        expect(sent).toEqual([
            ['/ch/01/insert/on', 1],
            ['/bus/01/insert/sel', 5],
        ]);
    });
});
