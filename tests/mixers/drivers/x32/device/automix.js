import { describe, it, expect } from 'vitest';
import { automix as group } from '@magical-mixing/mixers/drivers/x32/device/automix/index.js';
import { automix as assignment } from '@magical-mixing/mixers/drivers/x32/device/bus/automix.js';

const asked = (fn, ...args) => {
    let answer = null;
    fn(...args, (v) => { answer = v; });
    return answer;
};

describe('x32 automix', () => {
    const sent = [];
    const feature = group({
        read: () => 0,
        get: () => () => {},
        set: (address, value, translate) => {
            sent.push([address, translate ? translate(value) : value]);
        },
    });

    it('lists none, X and Y, and only X and Y have a switch', () => {
        expect(feature.options.map(o => o.name)).toEqual(['None', 'X', 'Y']);
        expect(asked(feature.has)).toBe(true);
        expect(asked(feature.on.has, 0)).toBe(false);
        expect(asked(feature.on.has, 1)).toBe(true);
        expect(asked(feature.on.has, 2)).toBe(true);
        expect(asked(feature.on.has, 3)).toBe(false);
    });

    it('writes the group switch where the desk keeps it', () => {
        sent.length = 0;
        feature.on.set(1, true);
        feature.on.set(2, false);
        expect(sent).toEqual([
            ['/config/amixenable/X', 1],
            ['/config/amixenable/Y', 0],
        ]);
    });
});

describe('x32 bus automix', () => {
    const sent = [];
    const stored = {};
    const feature = assignment({
        read: address => stored[address],
        get: (address, callback, translate) => {
            callback(translate ? translate(stored[address]) : stored[address]);
            return () => {};
        },
        set: (address, value, translate) => {
            const next = translate ? translate(value) : value;
            stored[address] = next;
            sent.push([address, next]);
        },
    });

    it('is on channels 1 to 8 and nowhere else', () => {
        expect(asked(feature.has, 0)).toBe(true);
        expect(asked(feature.has, 7)).toBe(true);
        expect(asked(feature.has, 8)).toBe(false);
        expect(asked(feature.has, 31)).toBe(false);
        expect(asked(feature.has, 400)).toBe(false);
        expect(asked(feature.has, 100)).toBe(false);
        expect(asked(feature.id.has, 8)).toBe(false);
        expect(asked(feature.weight.has, 8)).toBe(false);
    });

    it('writes the group as the index the desk stores', () => {
        sent.length = 0;
        feature.id.set(0, 2);
        feature.id.set(7, 0);
        expect(sent).toEqual([
            ['/ch/01/automix/group', 2],
            ['/ch/08/automix/group', 0],
        ]);
        expect(feature.id.defaultOption(0).id).toBe(0);
    });

    it('maps the weight from −12…+12 dB onto 0…1', () => {
        sent.length = 0;
        feature.weight.set(0, -12);
        feature.weight.set(1, 0);
        expect(sent[0]).toEqual(['/ch/01/automix/weight', 0]);
        expect(sent[1][1]).toBeCloseTo(0.5, 5);
        let weight = null;
        feature.weight.get(1, (v) => { weight = v; });
        expect(weight).toBeCloseTo(0, 4);
    });
});
