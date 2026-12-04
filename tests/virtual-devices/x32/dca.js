import { describe, it, expect } from 'vitest';
import { dca as group } from '@magical-mixing/mixers/drivers/x32/device/dca/index.js';
import { dca as assignment } from '@magical-mixing/mixers/drivers/x32/device/bus/dca.js';
import { options as busOptions } from '@magical-mixing/mixers/drivers/x32/device/bus/options.js';
import { dcaValues } from '../../../src/virtual-devices/x32/run/addressesValuesDca.js';

// The virtual desk answers anything, so an address the driver writes and the desk has
// never heard of reads zero and looks settled. This only checks they name the same places.

const addresses = () => {
    const sent = [];
    const record = (address) => { sent.push(address); };
    const io = { read: () => 0, get: () => () => {}, set: record };
    const groups = group(io);
    const buses = assignment(io);
    groups.options.forEach((o) => {
        groups.mute.set(o.id, false);
        groups.level.set(o.id, -90);
        groups.name.set(o.id, '');
        groups.color.set(o.id, 0);
        groups.icon.set(o.id, 0);
        groups.solo.set(o.id, false);
    });
    busOptions.forEach((bus) => {
        let present = false;
        buses.has(bus.id, (v) => { present = v; });
        if (present) buses.on.set(bus.id, 0, false);
    });
    return sent;
};

describe('the virtual X32 keeps a DCA where the driver looks', () => {
    it('answers every fader, every picture and every bus map', () => {
        const values = dcaValues();
        const missing = addresses().filter(a => values[a] === undefined);
        expect(missing).toEqual([]);
    });
});
