import { describe, it, expect } from 'vitest';
import { polarity } from '@magical-mixing/mixers/drivers/x32/device/bus/polarity.js';
import { stereoLink } from '@magical-mixing/mixers/drivers/x32/device/bus/stereoLink.js';
import { lowCut } from '@magical-mixing/mixers/drivers/x32/device/bus/lowCut.js';
import { options as busOptions } from '@magical-mixing/mixers/drivers/x32/device/bus/options.js';
import { polarityAndLinkValues } from '../../../src/virtual-devices/x32/run/addressesValuesPolarityAndLink.js';
import { lowCutValues } from '../../../src/virtual-devices/x32/run/addressesValuesLowCut.js';

// The virtual desk answers anything, so an address the driver writes and the desk has
// never heard of reads zero and looks settled. This only checks they name the same places.

const addresses = () => {
    const sent = [];
    const io = { read: () => 0, get: () => () => {}, set: (address) => { sent.push(address); } };
    const low = lowCut(io);
    const features = [polarity(io), stereoLink(io), low.on, low.frequency];
    busOptions.forEach((bus) => {
        features.forEach((feature) => {
            let present = false;
            feature.has(bus.id, (v) => { present = v; });
            if (present) feature.set(bus.id, 0);
        });
    });
    return sent;
};

describe('the virtual X32 keeps polarity, stereo link and low cut where the driver looks', () => {
    it('answers every switch the driver writes', () => {
        const values = { ...polarityAndLinkValues(), ...lowCutValues() };
        const missing = addresses().filter(a => values[a] === undefined);
        expect(missing).toEqual([]);
    });
});
