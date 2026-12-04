import { describe, it, expect, beforeEach } from 'vitest';
import { show } from '@magical-mixing/mixers/drivers/x32/device/show/index.js';
import { scopeFields, scopeOptions } from '@magical-mixing/mixers/drivers/x32/device/show/options.js';

const values = {};
const sent = [];

const s = show({
    read: address => values[address],
    readFresh: address => values[address],
    get: () => () => {},
    set: (address, value, translate) => {
        if (!address) return;
        const next = translate ? translate(value) : value;
        if (next === undefined) return;
        sent.push([address, next]);
    },
});

const SHOW = '/-show/showfile/show';

const scopeOf = (field, bit) => scopeOptions.find(o => o.field === field && o.bit === bit).id;

const countPerField = () => {
    const per = {};
    scopeOptions.forEach((o) => { per[o.field] = (per[o.field] || 0) + 1; });
    return per;
};

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
});

describe('x32 show', () => {
    it('names the showfile the desk has loaded', () => {
        values[`${SHOW}/name`] = 'Autumn Tour';
        expect(s.name.read()).toBe('Autumn Tour');
        s.name.set('Winter Tour');
        expect(sent).toEqual([[`${SHOW}/name`, 'Winter Tour']]);
    });

    it('says where the operator stands, counting slots from zero', () => {
        expect(s.position.read()).toBe(undefined);
        values['/-prefs/show_control'] = 1;
        values['/-show/prepos/current'] = 0;
        expect(s.position.read()).toEqual({ type: 'scene', id: 0 });
        values['/-prefs/show_control'] = 0;
        values['/-show/prepos/current'] = 4;
        expect(s.position.read()).toEqual({ type: 'cue', id: 4 });
        values['/-prefs/show_control'] = 2;
        expect(s.position.read()).toEqual({ type: 'snippet', id: 4 });
    });
});


describe('x32 show scope', () => {
    // Ten bitmaps, which is what the desk reports between the show name and its firmware
    // when the whole node is asked for at once. Four of them are the parameters a recall
    // may change and six are the buses it may change at all.
    it('spreads its switches over the ten maps the desk keeps', () => {
        expect(scopeFields).toEqual([
            'inputs', 'mxsends', 'mxbuses', 'console',
            'chan16', 'chan32', 'return', 'buses', 'lrmtxdca', 'effects',
        ]);
        expect(countPerField()).toEqual({
            inputs: 8,
            mxsends: 16,
            mxbuses: 8,
            console: 4,
            chan16: 16,
            chan32: 16,
            return: 16,
            buses: 16,
            lrmtxdca: 16,
            effects: 8,
        });
        expect(s.scope.options).toHaveLength(124);
    });

    // The desk splits the thirty two channels across two maps and the second one starts
    // at seventeen. Reading both from one means the second sixteen rows name the wrong
    // buses, and nothing else would say so.
    it('starts the second channel map at seventeen', () => {
        const first = scopeOptions.filter(o => o.field === 'chan16');
        const second = scopeOptions.filter(o => o.field === 'chan32');
        expect(first.map(o => o.number)).toEqual(
            Array.from({ length: 16 }, (unused, i) => `${i + 1}`),
        );
        expect(second.map(o => o.number)).toEqual(
            Array.from({ length: 16 }, (unused, i) => `${i + 17}`),
        );
        expect(second.every(o => o.type === 'channel')).toBe(true);
    });

    // Unlike a snippet's maps, these are safes: the desk stores what a recall must NOT
    // touch, so a set bit is out of scope.
    it('reads a set bit as out of scope', () => {
        const preamp = scopeOf('inputs', 0);
        values[`${SHOW}/inputs`] = 0;
        expect(s.scope.on.read(preamp)).toBe(true);
        values[`${SHOW}/inputs`] = 1;
        expect(s.scope.on.read(preamp)).toBe(false);
    });

    it('writes in scope as the safe off', () => {
        const mute = scopeOf('inputs', 7);
        values[`${SHOW}/inputs`] = 0b10000000;

        s.scope.on.set(mute, true);
        expect(sent[0]).toEqual([`${SHOW}/inputs`, 0]);

        sent.length = 0;
        s.scope.on.set(mute, false);
        expect(sent[0]).toEqual([`${SHOW}/inputs`, 0b10000000]);
    });

    it('leaves the other switches in the same map alone', () => {
        const equalizer = scopeOf('inputs', 2);
        values[`${SHOW}/inputs`] = 0b00100101;

        s.scope.on.set(equalizer, true);
        expect(sent[0]).toEqual([`${SHOW}/inputs`, 0b00100001]);
    });

    it('sends each switch to the map that holds it', () => {
        const matrixOne = scopeOf('lrmtxdca', 0);
        const effectEight = scopeOf('effects', 7);
        const mixSendSixteen = scopeOf('mxsends', 15);
        values[`${SHOW}/lrmtxdca`] = 0;
        values[`${SHOW}/effects`] = 0;
        values[`${SHOW}/mxsends`] = 0;

        s.scope.on.set(matrixOne, false);
        s.scope.on.set(effectEight, false);
        s.scope.on.set(mixSendSixteen, false);

        expect(sent).toEqual([
            [`${SHOW}/lrmtxdca`, 1],
            [`${SHOW}/effects`, 1 << 7],
            [`${SHOW}/mxsends`, 1 << 15],
        ]);
    });

    it('writes nothing while the desk has not answered', () => {
        sent.length = 0;
        s.scope.on.set(scopeOf('console', 0), true);
        expect(sent).toEqual([]);
    });

    it('answers nothing for a switch it does not have', () => {
        const seen = [];
        s.scope.on.has(124, v => seen.push(v));
        s.scope.on.has(0, v => seen.push(v));
        expect(seen).toEqual([false, true]);
        expect(s.scope.on.read(124)).toBe(undefined);
        s.scope.on.set(124, true);
        expect(sent).toEqual([]);
    });

    // The row that draws these hangs the number off `type`. Without it the screen shows
    // the same unnumbered label sixteen times over.
    it('gives every numbered switch something to hang its number on', () => {
        const numbered = scopeOptions.filter(o => o.number);
        expect(numbered).toHaveLength(104);
        expect(numbered.filter(o => o.category === 'bus' && !o.type)).toEqual([]);
    });
});
