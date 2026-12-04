import {
    describe, it, expect, beforeEach,
} from 'vitest';
import { manualAddressRecall, manualAddressRemember } from '@magical-mixing/console/gui/pages/device/connect/manualAddress.js';

// The suite runs in node, where there is no storage of its own.
const store = new Map();
globalThis.localStorage = {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key),
};

const KEY = 'mmc-connect-manual-address';

describe('manual address', () => {
    beforeEach(() => store.clear());

    it('recalls nothing until an address is remembered', () => {
        expect(manualAddressRecall()).toBeNull();
    });

    it('remembers an address and gives it back as text', () => {
        manualAddressRemember('192.168.1.10', '10024');
        expect(manualAddressRecall()).toEqual({ ip: '192.168.1.10', port: '10024' });
    });

    it('refuses an address that is not a real one', () => {
        manualAddressRemember('192.168.1.999', '10024');
        manualAddressRemember('192.168.1.10', '70000');
        manualAddressRemember('', '');
        expect(manualAddressRecall()).toBeNull();
    });

    it('ignores stored text that is not an address', () => {
        store.set(KEY, 'not json');
        expect(manualAddressRecall()).toBeNull();
        store.set(KEY, JSON.stringify({ ip: 'desk.local', port: '10024' }));
        expect(manualAddressRecall()).toBeNull();
    });
});
