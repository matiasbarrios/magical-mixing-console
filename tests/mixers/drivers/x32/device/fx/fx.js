import { describe, it, expect } from 'vitest';
import { fx as fxFeature } from '@magical-mixing/mixers/drivers/x32/device/fx/index.js';
import { fx as busFxFeature } from '@magical-mixing/mixers/drivers/x32/device/bus/fx.js';

const wire = {};
const sent = [];

const fx = fxFeature({
    read: (address, translate) => (translate && wire[address] !== undefined ? translate(wire[address]) : wire[address]),
    get: (address, c) => {
        if (wire[address] !== undefined) c(wire[address]);
        return () => {};
    },
    set: (address, value, translate) => {
        sent.push([address, translate ? translate(value) : value]);
    },
    setBatch: (writes) => { writes.forEach(({ address, value }) => sent.push([address, value])); },
    model: 'X32',
});

const busFx = busFxFeature();

const asked = (feature, ...args) => {
    let answer = null;
    feature.has(...args, (v) => { answer = v; });
    return answer;
};

const CHANNEL_ONE = 0;
const MIX_BUS_TWO = 101;
const EFFECT_1R = 601;
const EFFECT_4R = 607;
const MONO_MAIN = 201;


describe('x32 fx', () => {
    it('has eight FX, and only the first four return into Effect buses', () => {
        expect(fx.options).toHaveLength(8);
        expect(fx.options[0].busIds).toEqual([600, 601]);
        expect(fx.options[3].busIds).toEqual([606, 607]);
        expect(fx.options[4].busIds).toEqual([]);
        expect(asked(fx.bus, 0)).toBe(true);
        expect(asked(fx.bus, 4)).toBe(false);
        expect(fx.bus.read(1)).toEqual([602, 603]);
        expect(fx.bus.options(1).map(b => b.number)).toEqual(['2L', '2R']);
    });

    it('loads any of the 61 types on FX 1 to 4 and a subset of 34 on FX 5 to 8', () => {
        expect(fx.type.options(0)).toHaveLength(61);
        expect(fx.type.options(4)).toHaveLength(34);
        expect(fx.type.options(4)[0].name).toBe('Dual Graphic EQ');
    });

    // On FX 5 to 8 the desk numbers the subset on its own, so a type keeps one id everywhere
    it('translates the types of FX 5 to 8 to and from the desk', () => {
        wire['/fx/6/type'] = 30;
        expect(fx.type.read(5)).toBe(15);
        sent.length = 0;
        fx.type.set(5, 15);
        fx.type.set(0, 15);
        expect(sent).toEqual([['/fx/6/type', 30], ['/fx/1/type', 15]]);
    });

    it('knows the parameters of every type, and reads them in the units of each one', () => {
        expect(fx.parameters.options(0, 7).map(p => p.name).at(-1)).toBe('Freeze');
        expect(fx.parameters.options(4, 27)).toHaveLength(64);
        wire['/fx/1/par/02'] = 1;
        expect(fx.parameters.parameter.read(0, 0, 1)).toBeCloseTo(5, 1);
        wire['/fx/1/par/02'] = 0;
        expect(fx.parameters.parameter.read(0, 0, 1)).toBeCloseTo(0.2, 3);
    });

    it('chooses the source of FX 1 to 4 among the insert, the Mix buses and the mono main', () => {
        const options = fx.source.left.options(0);
        expect(options).toHaveLength(18);
        expect(options[0].type).toBe('insert');
        expect(options[2]).toMatchObject({ type: 'bus', busId: MIX_BUS_TWO });
        expect(options[17]).toMatchObject({ type: 'bus', busId: MONO_MAIN });
        expect(asked(fx.source, 4)).toBe(false);
        sent.length = 0;
        fx.source.right.set(2, 17);
        expect(sent).toEqual([['/fx/3/source/r', 17]]);
    });

    // There is no insert switch: an FX goes into insert mode by choosing INS as its source
    it('finds where each side of an FX is inserted from the buses', () => {
        expect(asked(fx.insert.on, 0)).toBe(false);
        wire['/ch/01/insert/sel'] = 3;
        wire['/bus/02/insert/sel'] = 4;
        expect(fx.insert.left.read(1)).toBe(CHANNEL_ONE);
        expect(fx.insert.right.read(1)).toBe(MIX_BUS_TWO);
        sent.length = 0;
        fx.insert.left.set(1, null);
        expect(sent).toEqual([['/ch/01/insert/sel', 0]]);
    });

    it('ties each Effect bus to its FX, with no send switch or level', () => {
        expect(busFx.id.read(EFFECT_1R)).toBe(0);
        expect(busFx.id.read(EFFECT_4R)).toBe(3);
        expect(busFx.id.options(EFFECT_4R)[0].name).toBe('FX 4');
        expect(asked(busFx.id, CHANNEL_ONE)).toBe(false);
        expect(asked(busFx.on, EFFECT_1R)).toBe(false);
        expect(asked(busFx.gain, EFFECT_1R)).toBe(false);
    });
});
