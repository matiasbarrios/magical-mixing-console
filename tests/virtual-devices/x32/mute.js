import { describe, it, expect } from 'vitest';
import { mg as group } from '@magical-mixing/mixers/drivers/x32/device/mg/index.js';
import { mg as assignment } from '@magical-mixing/mixers/drivers/x32/device/bus/mg.js';
import { options as busOptions } from '@magical-mixing/mixers/drivers/x32/device/bus/options.js';
import { muteValues } from '../../../src/virtual-devices/x32/run/addressesValuesMute.js';

// The virtual desk answers anything, so an address the driver writes and the desk has
// never heard of reads zero and looks settled. This only checks they name the same places.

const addresses = () => {
    const sent = [];
    const record = (address) => { sent.push(address); };
    const io = { read: () => 0, get: () => () => {}, set: record };
    const groups = group(io);
    const buses = assignment(io);
    groups.options.forEach((o) => { groups.mute.set(o.id, false); });
    busOptions.forEach((bus) => {
        let present = false;
        buses.has(bus.id, (v) => { present = v; });
        if (present) buses.on.set(bus.id, 0, false);
    });
    return sent;
};

describe('the virtual X32 keeps a mute group where the driver looks', () => {
    it('answers every group and every bus map', () => {
        const values = muteValues();
        const missing = addresses().filter(a => values[a] === undefined);
        expect(missing).toEqual([]);
    });
});
