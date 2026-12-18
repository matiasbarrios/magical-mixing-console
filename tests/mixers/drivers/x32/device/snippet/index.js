import { describe, it, expect, beforeEach } from 'vitest';
import { snippet } from '@magical-mixing/mixers/drivers/x32/device/snippet/index.js';
import { scopeOptions } from '@magical-mixing/mixers/drivers/x32/device/snippet/options.js';

const values = {};
const sent = [];
const commands = [];

const s = snippet({
    read: address => values[address],
    readFresh: address => values[address],
    get: () => () => {},
    set: (address, value, translate) => {
        if (!address) return;
        sent.push([address, translate ? translate(value) : value]);
    },
    setLocal: (address, value) => { values[address] = value; },
    send: (address, ...args) => { commands.push([address, ...args]); },
});

const SNIPPET_THREE = 3;
const SLOT = '/-show/showfile/snippet/003';

const scopeOf = (field, bit) => scopeOptions.find(o => o.field === field && o.bit === bit).id;

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
    commands.length = 0;
});

describe('x32 snippets', () => {
    it('carries a hundred slots like the scenes do', () => {
        expect(s.options).toHaveLength(100);
        expect(s.options[0]).toEqual({ id: 0, number: '0' });
    });

    it('holds what a save, a rename and a delete leave in the slot', () => {
        s.save(SNIPPET_THREE, 'Solo up');
        expect(s.active.read(SNIPPET_THREE)).toBe(true);
        expect(s.name.read(SNIPPET_THREE)).toBe('Solo up');
        s.name.set(SNIPPET_THREE, 'Solo down');
        expect(s.name.read(SNIPPET_THREE)).toBe('Solo down');
        s.erase(SNIPPET_THREE);
        expect(s.active.read(SNIPPET_THREE)).toBe(false);
        expect(values[`${SLOT}/name`]).toBe('');
    });

    it('saves, renames, deletes and goes', () => {
        s.save(SNIPPET_THREE, 'Solo up');
        s.name.set(SNIPPET_THREE, 'Solo down');
        s.erase(SNIPPET_THREE);
        s.load(SNIPPET_THREE);
        expect(commands).toEqual([
            ['/save', 'snippet', 3, 'Solo up'],
            ['/rename', 'snippet', 3, 'Solo down'],
            ['/delete', 'snippet', 3],
        ]);
        expect(sent).toEqual([['/-action/gosnippet', 3]]);
    });
});


describe('x32 snippet scope', () => {
    // Four maps, and the desk's bit ranges are what says the table is right: twenty five
    // parameter areas, thirty two channels, thirty two returns and buses, sixteen
    // mains, matrices and DCAs.
    it('spreads a hundred and five switches over four maps', () => {
        expect(scopeOptions).toHaveLength(105);
        const perField = {};
        scopeOptions.forEach((o) => { perField[o.field] = (perField[o.field] || 0) + 1; });
        expect(perField).toEqual({
            eventtyp: 25, channels: 32, auxbuses: 32, maingrps: 16,
        });
        expect(s.scope.options(SNIPPET_THREE)).toHaveLength(105);
        expect(s.scope.options(100)).toEqual([]);
    });

    // Unlike a scene's safes, a snippet's maps say what it DOES reach
    it('reads a set bit as in scope, with no inversion', () => {
        const preamp = scopeOf('eventtyp', 0);
        values[`${SLOT}/eventtyp`] = 0;
        expect(s.scope.on.read(SNIPPET_THREE, preamp)).toBe(false);
        values[`${SLOT}/eventtyp`] = 1;
        expect(s.scope.on.read(SNIPPET_THREE, preamp)).toBe(true);
    });

    it('sends each switch to the map that holds it', () => {
        const channelOne = scopeOf('channels', 0);
        const mixOne = scopeOf('auxbuses', 16);
        const dcaEight = scopeOf('maingrps', 15);
        values[`${SLOT}/channels`] = 0;
        values[`${SLOT}/auxbuses`] = 0;
        values[`${SLOT}/maingrps`] = 0;

        s.scope.on.set(SNIPPET_THREE, channelOne, true);
        s.scope.on.set(SNIPPET_THREE, mixOne, true);
        s.scope.on.set(SNIPPET_THREE, dcaEight, true);

        expect(sent).toEqual([
            [`${SLOT}/channels`, 1],
            [`${SLOT}/auxbuses`, 1 << 16],
            [`${SLOT}/maingrps`, 1 << 15],
        ]);
    });

    it('keeps the other switches in the same map', () => {
        const channelOne = scopeOf('channels', 0);
        const channelTwo = scopeOf('channels', 1);
        values[`${SLOT}/channels`] = 0b10;

        s.scope.on.set(SNIPPET_THREE, channelOne, true);
        expect(sent[0]).toEqual([`${SLOT}/channels`, 0b11]);

        sent.length = 0;
        s.scope.on.set(SNIPPET_THREE, channelTwo, false);
        expect(sent[0]).toEqual([`${SLOT}/channels`, 0]);
    });

    it('puts the two mains between the matrices and the DCAs', () => {
        const mains = scopeOptions.filter(o => o.type === 'main');
        expect(mains.map(o => o.number)).toEqual(['LR', 'M']);
        expect(mains.map(o => o.bit)).toEqual([6, 7]);
    });

    // The row that draws these hangs the number off `type`. With it anywhere else the
    // screen shows "Bus | Channel" thirty two times with no number.
    it('gives every numbered switch something to hang its number on', () => {
        const numbered = scopeOptions.filter(o => o.number);
        expect(numbered.length).toBeGreaterThan(0);
        const orphaned = numbered.filter(o => !o.type && o.category === 'bus');
        expect(orphaned).toEqual([]);
        const channels = scopeOptions.filter(o => o.type === 'channel');
        expect(channels).toHaveLength(32);
        expect(channels[0].number).toBe('1');
        expect(channels[31].number).toBe('32');
    });
});
