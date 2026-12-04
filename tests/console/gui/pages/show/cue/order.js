import { describe, it, expect } from 'vitest';
import {
    orderIsValid, orderLabel, orderLevel, orderParts, orderSort, orderText,
} from '@magical-mixing/console/gui/pages/show/cue/order.js';

describe('cue numbering on screen', () => {
    it('splits the three parts and puts them back', () => {
        expect(orderParts('103.2.7')).toEqual([103, 2, 7]);
        expect(orderText([103, 2, 7])).toBe('103.2.7');
        expect(orderParts('1.0.0')).toEqual([1, 0, 0]);
    });

    it('refuses anything that is not three whole numbers', () => {
        ['1.2', '1.2.3.4', 'a.b.c', '', '1.-2.3', '1.2.x'].forEach((v) => {
            expect(orderParts(v)).toBe(null);
        });
    });

    // The desk leaves off the parts that say nothing, and so do we
    it('reads a number the way the desk prints it', () => {
        expect(orderLabel('103.2.7')).toBe('103.2.7');
        expect(orderLabel('103.2.0')).toBe('103.2');
        expect(orderLabel('103.0.0')).toBe('103');
        expect(orderLabel('500.0.0')).toBe('500');
        expect(orderLabel('nonsense')).toBe('');
    });

    it('says how deep a cue sits', () => {
        expect(orderLevel('2.0.0')).toBe(0);
        expect(orderLevel('2.1.0')).toBe(1);
        expect(orderLevel('2.1.1')).toBe(2);
        expect(orderLevel('2.0.1')).toBe(2);
    });

    // The list is laid out by this rather than by slot. A sort that ignored a part would
    // put two cues in the wrong order without anything else noticing.
    it('sorts by every part of the number', () => {
        const sorted = ['3.0.0', '2.1.1', '1.0.0', '2.0.0', '2.1.0']
            .sort((a, b) => orderSort(a) - orderSort(b));
        expect(sorted).toEqual(['1.0.0', '2.0.0', '2.1.0', '2.1.1', '3.0.0']);
    });

    it('holds a number to what the desk can store', () => {
        expect(orderIsValid([1, 0, 0])).toBe(true);
        expect(orderIsValid([499, 9, 9])).toBe(true);
        expect(orderIsValid([500, 0, 0])).toBe(true);
        // Past the top of the range
        expect(orderIsValid([501, 0, 0])).toBe(false);
        expect(orderIsValid([500, 0, 1])).toBe(false);
        // A part the packing has no room for
        expect(orderIsValid([1, 10, 0])).toBe(false);
        expect(orderIsValid([1, 0, 10])).toBe(false);
        // Zero is the blank slot, not a cue
        expect(orderIsValid([0, 0, 0])).toBe(false);
        expect(orderIsValid([0, 0, 1])).toBe(true);
    });
});
