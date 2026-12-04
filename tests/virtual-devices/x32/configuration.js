import { describe, it, expect } from 'vitest';
import { configuration } from '@magical-mixing/mixers/drivers/x32/device/configuration/index.js';
import { addressesValues } from '../../../src/virtual-devices/x32/run/addressesValues.js';
import { configurationValues } from '../../../src/virtual-devices/x32/run/addressesValuesConfiguration.js';

// A setting the virtual desk does not answer reads undefined, and the settings screen hides
// an option with no value: it would vanish from the demo without anything failing. This
// only checks they name the same places.

const addresses = () => {
    const asked = new Set();
    const io = {
        read: (address) => { asked.add(address); return 0; },
        get: () => () => {},
        set: () => {},
    };
    const feature = configuration(io);
    feature.options.forEach(({ categoryId, categoryOptionId }) => {
        feature[categoryId][categoryOptionId].read();
    });
    return [...asked];
};

describe('the virtual X32 keeps its settings where the driver looks', () => {
    it('answers every address a setting reads', () => {
        const values = { ...addressesValues, ...configurationValues() };
        const missing = addresses().filter(a => values[a] === undefined);
        expect(missing).toEqual([]);
    });
});
