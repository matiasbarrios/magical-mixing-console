import { describe, it, expect } from 'vitest';
import { automix as group } from '@magical-mixing/mixers/drivers/x32/device/automix/index.js';
import { automix as assignment } from '@magical-mixing/mixers/drivers/x32/device/bus/automix.js';
import { options as busOptions } from '@magical-mixing/mixers/drivers/x32/device/bus/options.js';
import { automixValues } from '../../../src/virtual-devices/x32/run/addressesValuesAutomix.js';

// The virtual desk answers anything, so an address the driver writes and the desk has
// never heard of reads zero and looks settled. This only checks they name the same places.

const addresses = () => {
    const sent = [];
    const record = (address) => { sent.push(address); };
    const io = { read: () => 0, get: () => () => {}, set: record };
    const groups = group(io);
    const buses = assignment(io);
    groups.options.forEach((o) => {
        let present = false;
        groups.on.has(o.id, (v) => { present = v; });
        if (present) groups.on.set(o.id, false);
    });
    busOptions.forEach((bus) => {
        let present = false;
        buses.has(bus.id, (v) => { present = v; });
        if (!present) return;
        buses.id.set(bus.id, 0);
        buses.weight.set(bus.id, 0);
    });
    return sent;
};

describe('the virtual X32 keeps automix where the driver looks', () => {
    it('answers both group switches and every channel that has automix', () => {
        const values = automixValues();
        const missing = addresses().filter(a => values[a] === undefined);
        expect(missing).toEqual([]);
    });
});
