import { describe, it, expect } from 'vitest';
import { mg as group } from '@magical-mixing/mixers/drivers/x32/device/mg/index.js';
import { mg as assignment } from '@magical-mixing/mixers/drivers/x32/device/bus/mg.js';

const asked = (fn, ...args) => {
    let answer = null;
    fn(...args, (v) => { answer = v; });
    return answer;
};

describe('x32 mute groups', () => {
    const sent = [];
    const feature = group({
        read: () => 0,
        get: () => () => {},
        set: (address, value, translate) => {
            sent.push([address, translate ? translate(value) : value]);
        },
    });

    it('lists the six groups and keeps name and icon off the desk', () => {
        expect(feature.options.map(o => o.number)).toEqual(['1', '2', '3', '4', '5', '6']);
        expect(asked(feature.has)).toBe(true);
        expect(asked(feature.mute.has, 0)).toBe(true);
        expect(asked(feature.mute.has, 5)).toBe(true);
        expect(asked(feature.mute.has, 6)).toBe(false);
        expect(asked(feature.name.has, 0)).toBe(false);
        expect(asked(feature.icon.has, 0)).toBe(false);
    });

    it('writes the group button as the integer the desk stores', () => {
        sent.length = 0;
        feature.mute.set(0, true);
        feature.mute.set(5, false);
        expect(sent).toEqual([
            ['/config/mute/1', 1],
            ['/config/mute/6', 0],
        ]);
    });
});

describe('x32 bus mute group', () => {
    const sent = [];
    const stored = {};
    const feature = assignment({
        read: address => stored[address],
        readFresh: address => stored[address],
        get: (address, callback) => {
            callback(stored[address]);
            return () => {};
        },
        set: (address, value, translate) => {
            const next = translate ? translate(value) : value;
            stored[address] = next;
            sent.push([address, next]);
        },
    });

    it('is on every bus except the monitor', () => {
        expect(asked(feature.has, 0)).toBe(true);
        expect(asked(feature.has, 400)).toBe(true);
        expect(asked(feature.has, 100)).toBe(true);
        expect(asked(feature.has, 300)).toBe(true);
        expect(asked(feature.has, 200)).toBe(true);
        expect(asked(feature.has, 201)).toBe(true);
        expect(asked(feature.has, 500)).toBe(false);
        expect(asked(feature.on.has, 500, 0)).toBe(false);
        expect(asked(feature.on.has, 0, 6)).toBe(false);
    });

    it('reads bit 0 as group 1 and bit 5 as group 6', () => {
        stored['/ch/01/grp/mute'] = 1;
        expect(feature.on.read(0, 0)).toBe(true);
        expect(feature.on.read(0, 1)).toBe(false);
        stored['/main/st/grp/mute'] = 32;
        expect(feature.on.read(200, 5)).toBe(true);
        expect(feature.on.read(200, 0)).toBe(false);
        stored['/mtx/01/grp/mute'] = 33;
        expect(feature.on.read(300, 0)).toBe(true);
        expect(feature.on.read(300, 5)).toBe(true);
    });

    it('sets one bit and leaves the others', () => {
        stored['/ch/01/grp/mute'] = 2;
        stored['/bus/01/grp/mute'] = 2;
        stored['/main/m/grp/mute'] = 2;
        sent.length = 0;
        feature.on.set(0, 0, true);
        feature.on.set(100, 1, false);
        feature.on.set(201, 5, true);
        expect(sent).toEqual([
            ['/ch/01/grp/mute', 3],
            ['/bus/01/grp/mute', 0],
            ['/main/m/grp/mute', 34],
        ]);
    });
});
