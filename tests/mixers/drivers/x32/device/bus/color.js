import { describe, it, expect } from 'vitest';
import { color } from '@magical-mixing/mixers/drivers/x32/device/bus/color.js';

const sent = [];

const feature = color({
    read: () => undefined,
    get: () => () => {},
    set: (address, value) => { sent.push([address, value]); },
});

const asked = (busId) => {
    let answer = null;
    feature.has(busId, (v) => { answer = v; });
    return answer;
};

describe('x32 bus color', () => {
    it('is on every bus except the monitor', () => {
        expect(asked(0)).toBe(true);
        expect(asked(400)).toBe(true);
        expect(asked(100)).toBe(true);
        expect(asked(300)).toBe(true);
        expect(asked(200)).toBe(true);
        expect(asked(201)).toBe(true);
        expect(asked(500)).toBe(false);
    });

    it('uses the sixteen names the screen already paints', () => {
        expect(feature.options(0).map(o => o.name)).toEqual([
            'none', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
            'gray', 'red border', 'green border', 'yellow border', 'blue border',
            'magenta border', 'cyan border', 'white border',
        ]);
        expect(feature.defaultOption(0)).toEqual({ id: 0, name: 'none' });
    });

    it('writes the color as the integer the desk stores', () => {
        sent.length = 0;
        feature.set(0, 4);
        feature.set(300, 9);
        expect(sent).toEqual([
            ['/ch/01/config/color', 4],
            ['/mtx/01/config/color', 9],
        ]);
    });
});
