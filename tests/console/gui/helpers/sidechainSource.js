import { describe, it, expect } from 'vitest';
import { sidechainSourceFind, sidechainSourceName } from '@magical-mixing/console/gui/helpers/sidechainSource.js';

const options = [
    { id: 0, name: 'Self' },
    { id: 1, type: 'channel', number: '1' },
    { id: 17, type: 'secondary', number: '1' },
];

describe('sidechain source name', () => {
    it('names a source the way presets saved it', () => {
        expect(options.map(sidechainSourceName)).toEqual(['Self', 'Channel 1', 'Secondary 1']);
    });

    it('finds the option a saved name points to', () => {
        expect(sidechainSourceFind(options, 'Channel 1').id).toBe(1);
        expect(sidechainSourceFind(options, 'Secondary 1').id).toBe(17);
        expect(sidechainSourceFind(options, 'Channel 9')).toBeUndefined();
    });
});
