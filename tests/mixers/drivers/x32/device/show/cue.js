import { describe, it, expect, beforeEach } from 'vitest';
import { cue } from '@magical-mixing/mixers/drivers/x32/device/show/cue/index.js';

const values = {};
const sent = [];

// The cache holds what the desk holds, which is what the controller does: a `set` leaves
// the raw value there until the desk echoes it back. Everything a reader sees is converted
// where it is read.
const c = cue({
    read: address => values[address],
    get: (address, callback) => {
        callback(values[address]);
        return () => {};
    },
    set: (address, value, translate) => {
        if (!address) return;
        sent.push([address, translate ? translate(value) : value]);
    },
    send: (...command) => { sent.push(command); },
});

const SLOT = '/-show/showfile/cue/003';
const CUE_THREE = 3;

const gotten = (feature, ...ids) => {
    let seen;
    feature.get(...ids, (v) => { seen = v; });
    return seen;
};

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
});

describe('x32 cues', () => {
    it('carries a hundred slots, the hundred the desk can go to', () => {
        expect(c.options).toHaveLength(100);
        expect(c.options[0]).toEqual({ id: 0, number: '0' });
    });

    it('addresses a slot by its three digit number', () => {
        c.name.set(CUE_THREE, 'Act one');
        expect(sent).toEqual([[`${SLOT}/name`, 'Act one']]);
    });

    it('goes to a cue with the desk\'s own go', () => {
        c.load(CUE_THREE);
        expect(sent).toEqual([['/-action/gocue', 3]]);
    });

    it('answers nothing for a slot past the hundredth', () => {
        const seen = [];
        c.name.has(100, v => seen.push(v));
        c.name.has(99, v => seen.push(v));
        expect(seen).toEqual([false, true]);
        c.name.set(100, 'Nowhere');
        c.load(100);
        c.erase(100);
        expect(sent).toEqual([]);
    });
});


describe('x32 cue numbering', () => {
    // The desk packs the three parts into one integer. Getting the packing wrong moves a
    // cue somewhere else in the show, which is the one thing a running order cannot do.
    it('unpacks the number the desk stores', () => {
        const unpack = (n) => {
            values[`${SLOT}/numb`] = n;
            return gotten(c.order, CUE_THREE);
        };
        expect(unpack(10327)).toBe('103.2.7');
        expect(unpack(100)).toBe('1.0.0');
        expect(unpack(49999)).toBe('499.9.9');
        expect(unpack(50000)).toBe('500.0.0');
        expect(unpack(0)).toBe('0.0.0');
    });

    it('packs it back the same way', () => {
        c.order.set(CUE_THREE, '103.2.7');
        c.order.set(CUE_THREE, '1.0.0');
        c.order.set(CUE_THREE, '499.9.9');
        c.order.set(CUE_THREE, '500.0.0');
        expect(sent).toEqual([
            [`${SLOT}/numb`, 10327],
            [`${SLOT}/numb`, 100],
            [`${SLOT}/numb`, 49999],
            [`${SLOT}/numb`, 50000],
        ]);
    });

    // A number the desk cannot hold is not written at all. Clamping it would move the cue
    // silently, which is worse than refusing.
    it('refuses a number the desk could not hold', () => {
        ['1.2', '1.2.3.4', '1.2.10', '1.10.2', '501.0.0', '500.0.1', 'a.b.c', '', '-1.0.0']
            .forEach(v => c.order.set(CUE_THREE, v));
        expect(sent).toEqual([]);
    });
});


describe('x32 new cues', () => {
    // Writing the fields of a blank slot creates nothing on the desk
    it('adds a cue to a blank slot before numbering it', () => {
        values[`${SLOT}/numb`] = 0;
        values[`${SLOT}/name`] = 'Intro';
        c.order.set(CUE_THREE, '1.2.0');
        expect(sent).toEqual([
            ['/add', 'cue', 120, 'Intro'],
            [`${SLOT}/numb`, 120],
        ]);
    });

    it('renumbers a cue that is already there', () => {
        values[`${SLOT}/numb`] = 100;
        c.order.set(CUE_THREE, '2.0.0');
        expect(sent).toEqual([[`${SLOT}/numb`, 200]]);
    });
});


describe('x32 cue slots', () => {
    // There is no hasdata here the way there is for a scene, so the number stands in for
    // one: the desk numbers from 1.0.0 and never calls a cue zero.
    it('reads a slot numbered zero as empty', () => {
        values[`${SLOT}/numb`] = 0;
        expect(c.active.read(CUE_THREE)).toBe(false);
        values[`${SLOT}/numb`] = 100;
        expect(c.active.read(CUE_THREE)).toBe(true);
    });

    // Nothing read yet is nothing known yet. A slot that answered "taken" before its
    // number arrived would draw a row with no cue in it.
    it('says nothing about a slot it has not read', () => {
        expect(c.active.read(CUE_THREE)).toBe(undefined);
        expect(gotten(c.active, CUE_THREE)).toBe(undefined);
    });

    // The cache holds what was written until the desk echoes it, and the desk may never
    // echo. A reader that took the cache as it is would draw a row with no number on it.
    it('reads back what was just written, converted', () => {
        c.order.set(CUE_THREE, '103.2.7');
        values[`${SLOT}/numb`] = sent[0][1];
        expect(c.order.read(CUE_THREE)).toBe('103.2.7');
        expect(gotten(c.order, CUE_THREE)).toBe('103.2.7');
    });
});


describe('x32 cue references', () => {
    // Zero could not have carried "none": scene zero always exists and cannot be deleted.
    it('reads no scene and no snippet as nothing, not as the first one', () => {
        values[`${SLOT}/scene`] = -1;
        values[`${SLOT}/bit`] = 0;
        expect(gotten(c.scene, CUE_THREE)).toBe(null);
        expect(gotten(c.snippet, CUE_THREE)).toBe(0);
    });

    it('writes nothing back as the desk spells it', () => {
        c.scene.set(CUE_THREE, 4);
        c.scene.set(CUE_THREE, null);
        c.snippet.set(CUE_THREE, 0);
        c.snippet.set(CUE_THREE, undefined);
        expect(sent).toEqual([
            [`${SLOT}/scene`, 4],
            [`${SLOT}/scene`, -1],
            [`${SLOT}/bit`, 0],
            [`${SLOT}/bit`, -1],
        ]);
    });

    it('keeps the snippet under the name this project uses for it', () => {
        c.snippet.set(CUE_THREE, 7);
        expect(sent[0][0]).toBe(`${SLOT}/bit`);
    });
});


describe('x32 cue skip and erase', () => {
    it('reads and writes the skip flag as a switch', () => {
        values[`${SLOT}/skip`] = 1;
        expect(gotten(c.skip, CUE_THREE)).toBe(true);
        c.skip.set(CUE_THREE, false);
        expect(sent).toEqual([[`${SLOT}/skip`, 0]]);
    });

    // There is no command to delete a cue, so blanking the slot is what we have. The MIDI
    // fields are not ours to blank.
    it('blanks what it manages and leaves the MIDI fields alone', () => {
        c.erase(CUE_THREE);
        expect(sent).toEqual([
            [`${SLOT}/numb`, 0],
            [`${SLOT}/name`, ''],
            [`${SLOT}/skip`, 0],
            [`${SLOT}/scene`, -1],
            [`${SLOT}/bit`, -1],
        ]);
    });
});
