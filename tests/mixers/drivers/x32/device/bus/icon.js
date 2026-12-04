import { describe, it, expect } from 'vitest';
import { icon } from '@magical-mixing/mixers/drivers/x32/device/bus/icon.js';

const sent = [];
let translate = null;

const feature = icon({
    read: () => undefined,
    get: (address, onGotten, tr) => { translate = tr; return () => { onGotten(); }; },
    set: (address, value, tr) => { sent.push([address, tr ? tr(value) : value]); },
});

const asked = (busId) => {
    let answer = null;
    feature.has(busId, (v) => { answer = v; });
    return answer;
};

describe('x32 bus icon', () => {
    it('is on every bus except the monitor', () => {
        expect(asked(0)).toBe(true);
        expect(asked(400)).toBe(true);
        expect(asked(500)).toBe(false);
    });

    it('lists the empty picture and the seventy three drawings', () => {
        const options = feature.options(0);
        expect(options).toHaveLength(74);
        expect(options[0]).toEqual({ id: 0, name: 'none' });
        expect(options[1]).toEqual({ id: 1, name: 'x32-kick-back' });
        expect(options[73]).toEqual({ id: 73, name: 'x32-smiley' });
        expect(feature.defaultOption(0)).toEqual({ id: 0, name: 'none' });
    });

    it('writes one higher than the id, because the desk starts at 1', () => {
        sent.length = 0;
        feature.set(0, 0);
        feature.set(0, 1);
        feature.set(300, 73);
        expect(sent).toEqual([
            ['/ch/01/config/icon', 1],
            ['/ch/01/config/icon', 2],
            ['/mtx/01/config/icon', 74],
        ]);
    });

    it('reads the desk number back down, and a blank 0 as the empty picture', () => {
        feature.get(0, () => {});
        expect(translate(0)).toBe(0);
        expect(translate(1)).toBe(0);
        expect(translate(2)).toBe(1);
        expect(translate(74)).toBe(73);
        expect(translate(75)).toBe(0);
    });
});
