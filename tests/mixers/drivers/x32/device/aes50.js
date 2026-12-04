import { describe, it, expect } from 'vitest';
import { aes50 } from '@magical-mixing/mixers/drivers/x32/device/aes50/index.js';

const asked = (fn, ...args) => {
    let answer = null;
    fn(...args, (v) => { answer = v; });
    return answer;
};

// A desk whose values can move, with listeners the test can fire, so `get` is checked
// against what it would hear rather than only against what it reads once.
const desk = (values) => {
    const stored = { ...values };
    const listeners = {};
    const io = {
        read: address => stored[address],
        get: (address, c) => {
            listeners[address] = (listeners[address] || []).concat(c);
            return () => { listeners[address] = listeners[address].filter(l => l !== c); };
        },
    };
    const move = (address, value) => {
        stored[address] = value;
        (listeners[address] || []).forEach(l => l(value));
    };
    return { io, move };
};

describe('x32 aes50 ports', () => {
    it('has the two ports and nothing else', () => {
        const feature = aes50(desk({}).io);
        expect(asked(feature.has)).toBe(true);
        expect(feature.options).toEqual([{ id: 'A' }, { id: 'B' }]);
        expect(asked(feature.connected.has, 'A')).toBe(true);
        expect(asked(feature.connected.has, 'C')).toBe(false);
        expect(feature.name.read('C')).toBeUndefined();
    });

    it('says nothing until the desk has said what is on the port', () => {
        const feature = aes50(desk({}).io);
        expect(feature.connected.read('A')).toBeUndefined();
        expect(feature.name.read('A')).toBeUndefined();
    });

    it('answers an empty port as not connected and with no name', () => {
        const feature = aes50(desk({ '/-stat/aes50/B': '' }).io);
        expect(feature.connected.read('B')).toBe(false);
        expect(feature.name.read('B')).toBe('');
    });

    // The preamp half of the string names cards, not boxes, and must not leak into the name
    it('names the boxes in the chain and only the boxes', () => {
        const feature = aes50(desk({ '/-stat/aes50/A': 'A   110000' }).io);
        expect(feature.connected.read('A')).toBe(true);
        expect(feature.name.read('A')).toBe('S16');
    });

    it('names a chain of boxes in the order the desk lists them', () => {
        const feature = aes50(desk({ '/-stat/aes50/A': 'NR  440000' }).io);
        expect(feature.name.read('A')).toBe('DL16, SD8');
    });

    it('keeps the letter of a box it does not know', () => {
        const feature = aes50(desk({ '/-stat/aes50/A': 'b   000000' }).io);
        expect(feature.connected.read('A')).toBe(true);
        expect(feature.name.read('A')).toBe('b');
    });

    it('tells a listener when a box is plugged in or pulled out, and not otherwise', () => {
        const { io, move } = desk({ '/-stat/aes50/A': '' });
        const feature = aes50(io);
        const heard = [];
        const off = feature.connected.get('A', v => heard.push(v));
        move('/-stat/aes50/A', 'A   110000');
        move('/-stat/aes50/A', 'R   400000');
        move('/-stat/aes50/A', '');
        off();
        move('/-stat/aes50/A', 'A   110000');
        expect(heard).toEqual([false, true, false]);
    });
});
