import { describe, it, expect } from 'vitest';
import { patchbay } from '@magical-mixing/mixers/drivers/x32/device/patchbay/index.js';
import { options as busOptions } from '@magical-mixing/mixers/drivers/x32/device/bus/options.js';
import { headampIndexOsc } from '@magical-mixing/mixers/drivers/x32/device/bus/options.js';
import { patchbayValues } from '../../../src/virtual-devices/x32/run/addressesValuesPatchbay.js';

// The virtual desk and the driver share one understanding, so this cannot say either reads
// an X32 right, only that they name the same addresses. The desk answers anything, so an
// address it never heard of would read zero and look settled.

const addressOf = (p) => {
    const sent = [];
    const probe = patchbay({
        read: () => undefined,
        get: () => () => {},
        set: (address) => { sent.push(address); },
    });
    // Writing the point's own first source is the only way to make the driver name the
    // address it uses, which is the point: the table is not read from here
    probe.source.set(p.id, probe.source.options(p.id)[0].id);
    return sent[0];
};

const p = patchbay({ read: () => undefined, get: () => () => {}, set: () => {} });

describe('the virtual X32 is wired where the driver looks', () => {
    it('answers every point the driver patches', () => {
        const values = patchbayValues();
        const missing = p.options.map(addressOf).filter(a => values[a] === undefined);
        expect(missing).toEqual([]);
    });

    it('carries no address the driver never reaches for', () => {
        const values = patchbayValues();
        // Everything the driver asks about the wiring. Two of them are not points: the
        // switch between the two input patches, and the preamp the desk reports for each
        // bus, which a desk works out from the runs rather than being told.
        const reached = new Set([
            ...p.options.map(addressOf),
            '/config/routing/routswitch',
            ...busOptions.map(b => headampIndexOsc(b.id)).filter(a => a),
        ]);
        expect(Object.keys(values).filter(a => !reached.has(a))).toEqual([]);
    });

    // The desk keeps one slot per channel and then one per aux in, and the aux ones answer
    // with no preamp while the live patch is on the local connectors
    it('reports a preamp for every bus that can be fed by one', () => {
        const values = patchbayValues();
        const slots = busOptions
            .map(b => headampIndexOsc(b.id))
            .filter(a => a);
        expect(slots.length).toBe(40);
        expect(slots.filter(a => values[a] === undefined)).toEqual([]);
        expect(slots.filter(a => values[a] === -1).length).toBe(8);
    });

    it('holds a source each point actually offers', () => {
        const values = patchbayValues();
        const wrong = p.options
            .map(o => [o, values[addressOf(o)]])
            .filter(([o, index]) => p.source.options(o.id)[index] === undefined)
            .map(([o, index]) => `${o.type} ${o.number}: ${index}`);
        expect(wrong).toEqual([]);
    });
});
