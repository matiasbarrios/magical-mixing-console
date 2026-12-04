import {
    describe, it, expect, beforeEach,
} from 'vitest';
import { patchbay } from '@magical-mixing/mixers/drivers/x32/device/patchbay/index.js';

const values = {};
const sent = [];

const p = patchbay({
    read: address => values[address],
    get: (address, onGotten) => {
        onGotten(values[address]);
        return () => {};
    },
    set: (address, value) => {
        if (!address) return;
        sent.push([address, value]);
    },
});

// Our ids, taken from the published list rather than written down twice
const point = (type, number, playback = false) => p.options
    .find(o => o.type === type && o.number === number && o.playback === playback).id;

const named = (pointId, name) => p.source.options(pointId).find(o => o.name === name).id;

const asked = (feature, ...ids) => {
    let answer = null;
    feature.has(...ids, (v) => { answer = v; });
    return answer;
};

const gotten = (feature, ...ids) => {
    let answer = null;
    feature.get(...ids, (v) => { answer = v; });
    return answer;
};

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
});

describe('x32 patchbay', () => {
    it('lists every point the desk patches, at both grains', () => {
        const count = type => p.options.filter(o => o.type === type).length;
        // Four runs of eight inputs and one aux run, twice over: the live patch and the
        // one kept beside it
        expect(count('input')).toBe(8);
        expect(count('auxin')).toBe(2);
        // Six runs per AES50 port, four on the card, four of rear jacks
        expect(count('aes50')).toBe(12);
        expect(count('card')).toBe(4);
        expect(count('xlr')).toBe(4);
        // And the signal by signal layer, thirty two in and forty eight out
        expect(count('custom')).toBe(80);
        expect(p.options.length).toBe(110);
    });

    it('addresses the live input patch apart from the playback one', () => {
        p.source.set(point('input', '1-8'), named(point('input', '1-8'), 'Preamp 9-16'));
        p.source.set(point('input', '1-8', true), named(point('input', '1-8', true), 'Preamp 9-16'));
        p.source.set(point('auxin', '1-6'), named(point('auxin', '1-6'), 'Card 1-4'));
        p.source.set(point('auxin', '1-6', true), named(point('auxin', '1-6', true), 'Card 1-4'));
        expect(sent).toEqual([
            ['/config/routing/IN/1-8', 1],
            ['/config/routing/PLAY/1-8', 1],
            ['/config/routing/IN/AUX', 11],
            ['/config/routing/PLAY/AUX', 11],
        ]);
    });

    it('pads a point of the signal layer to two digits', () => {
        const first = p.options.find(o => o.type === 'custom' && o.direction === 'in');
        const last = p.options.filter(o => o.type === 'custom' && o.direction === 'out').pop();
        p.source.set(first.id, named(first.id, 'AES A 1'));
        p.source.set(last.id, named(last.id, 'Monitor R'));
        expect(sent).toEqual([
            ['/config/userrout/in/01', 33],
            ['/config/userrout/out/48', 208],
        ]);
    });

    // The sixteen rear jacks are patched four at a time and the lists alternate: a run
    // starting on 1 or 9 is offered the first quarter of each family, one starting on 5 or
    // 13 the second. Offering the same list to all four would patch the wrong quarter.
    it('offers the rear jacks the quarter of each family their run starts on', () => {
        const heads = ['1-4', '5-8', '9-12', '13-16']
            .map(number => p.source.options(point('xlr', number))[0].name);
        expect(heads).toEqual(['Preamp 1-4', 'Preamp 5-8', 'Preamp 1-4', 'Preamp 5-8']);
        const ultranet = number => p.source.options(point('xlr', number))
            .filter(o => o.name.startsWith('P16')).map(o => o.name);
        expect(ultranet('1-4')).toEqual(['P16 1-4', 'P16 9-12']);
        expect(ultranet('5-8')).toEqual(['P16 5-8', 'P16 13-16']);
    });

    // The desk indexes each list from zero. So do we, offset by list, and the two look
    // alike enough that a translation skipped in one direction would still read right.
    it('writes the index the desk uses and reads back the id the app uses', () => {
        const run = point('input', '17-24');
        const card = named(run, 'Card 17-24');
        p.source.set(run, card);
        expect(sent).toEqual([['/config/routing/IN/17-24', 18]]);
        expect(card).not.toBe(18);

        values['/config/routing/IN/17-24'] = 18;
        expect(p.source.read(run)).toBe(card);
        expect(gotten(p.source, run)).toBe(card);
    });

    // Each list has its own range, so a source that belongs to another point is not a
    // number this one could mistake for one of its own
    it('refuses a source the point does not offer', () => {
        const run = point('input', '1-8');
        const elsewhere = named(point('xlr', '1-4'), 'Preamp 1-4');
        p.source.set(run, elsewhere);
        expect(sent).toEqual([]);
        expect(asked(p.source, 9999)).toBe(false);
        expect(p.source.options(9999)).toEqual([]);
    });

    // The aux run takes six connectors. The desk's own label for that choice says four and
    // the reference says the name is kept for older files, so ours says what it carries.
    it('names the aux connectors by how many there are', () => {
        const aux = point('auxin', '1-6');
        expect(p.source.options(aux)[0].name).toBe('Aux In 1-6');
        expect(p.source.options(aux).length).toBe(16);
    });

    it('starts each input run on the connectors of the same number', () => {
        expect(['1-8', '9-16', '17-24', '25-32']
            .map(number => p.source.defaultOption(point('input', number)).name))
            .toEqual(['Preamp 1-8', 'Preamp 9-16', 'Preamp 17-24', 'Preamp 25-32']);
        expect(p.source.defaultOption(point('auxin', '1-6')).name).toBe('Aux In 1-6');
    });

    it('says which of the two input patches is feeding the desk', () => {
        expect(asked(p.playback)).toBe(true);
        values['/config/routing/routswitch'] = 0;
        expect(p.playback.read()).toBe(false);
        values['/config/routing/routswitch'] = 1;
        expect(p.playback.read()).toBe(true);
        p.playback.set(true);
        p.playback.set(false);
        expect(sent).toEqual([
            ['/config/routing/routswitch', 1],
            ['/config/routing/routswitch', 0],
        ]);
    });

    // Only what reaches a bus comes in two patches; what leaves the desk has one
    it('keeps the second patch to the input side', () => {
        expect(p.options.filter(o => o.playback).every(o => o.direction === 'in')).toBe(true);
        expect(p.options.filter(o => o.direction === 'out').some(o => o.playback)).toBe(false);
    });

    it('keeps the desk own numbering out of a point', () => {
        expect(p.options.every(o => typeof o.id === 'number')).toBe(true);
        expect(p.options.every(o => !('osc' in o) && !('sources' in o))).toBe(true);
    });
});
