import { describe, it, expect } from 'vitest';
import {
    modelIsSupported,
    modelResolve,
    modelBrand,
} from '@magical-mixing/mixers/drivers/x32/model.js';

describe('x32 model helpers', () => {
    it('recognizes every model in the family', () => {
        expect(modelIsSupported('X32')).toBe(true);
        expect(modelIsSupported('X32 RACK')).toBe(true);
        expect(modelIsSupported('M32')).toBe(true);
        expect(modelIsSupported('M32R')).toBe(true);
        expect(modelIsSupported('UNKNOWN')).toBe(false);
        expect(modelIsSupported(undefined)).toBe(false);
    });

    it('normalizes spacing and separators', () => {
        expect(modelResolve('X32 COMPACT')).toBe('X32-COMPACT');
        expect(modelResolve('x32_producer')).toBe('X32-PRODUCER');
        expect(modelResolve('M32-R')).toBe('M32R');
    });

    it('falls back to the family for unknown variants', () => {
        expect(modelResolve('X32 SOMETHING NEW')).toBe('X32');
        expect(modelResolve('M32 SOMETHING NEW')).toBe('M32');
    });

    it('tells the two brands apart', () => {
        expect(modelBrand('X32-RACK')).toBe('Behringer');
        expect(modelBrand('M32R')).toBe('Midas');
    });
});
