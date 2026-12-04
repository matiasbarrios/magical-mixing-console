import { describe, it, expect } from 'vitest';
import { card } from '@magical-mixing/mixers/drivers/x32/device/card/index.js';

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
    return { io, move, listeners };
};

describe('x32 expansion card', () => {
    it('says nothing until the desk has said which card it has', () => {
        const feature = card(desk({}).io);
        expect(asked(feature.has)).toBe(true);
        expect(feature.name.read()).toBeUndefined();
        expect(feature.inputs.read()).toBeUndefined();
    });

    it('answers an empty slot with no name and no channels', () => {
        const feature = card(desk({ '/-stat/xcardtype': 0 }).io);
        expect(feature.name.read()).toBe('');
        expect(feature.inputs.read()).toBe(0);
        expect(feature.outputs.read()).toBe(0);
    });

    // The mode names the computer's side: 8 in / 32 out is thirty two tracks into the desk
    it('reads an X-USB mode as the computer names it', () => {
        const { io } = desk({ '/-stat/xcardtype': 2, '/-prefs/card/USBmode': 3 });
        const feature = card(io);
        expect(feature.name.read()).toBe('X-USB');
        expect(feature.outputs.read()).toBe(8);
        expect(feature.inputs.read()).toBe(32);
    });

    it('waits for the mode of a card that has one', () => {
        const feature = card(desk({ '/-stat/xcardtype': 1 }).io);
        expect(feature.inputs.read()).toBeUndefined();
    });

    it('carries 32 each way on a card with no mode, and on one it does not know', () => {
        expect(card(desk({ '/-stat/xcardtype': 3 }).io).inputs.read()).toBe(32);
        const unknown = card(desk({ '/-stat/xcardtype': 40 }).io);
        expect(unknown.name.read()).toBe('40');
        expect(unknown.outputs.read()).toBe(32);
    });

    it('takes nothing out of a MADI card whose output is off', () => {
        const feature = card(desk({ '/-stat/xcardtype': 5, '/-prefs/card/MADIout': 0 }).io);
        expect(feature.outputs.read()).toBe(0);
        expect(feature.inputs.read()).toBe(32);
    });

    it('listens to the mode the card in the slot uses, and follows it', () => {
        const { io, move, listeners } = desk({ '/-stat/xcardtype': 2, '/-prefs/card/USBmode': 0 });
        const heard = [];
        const off = card(io).inputs.get(v => heard.push(v));
        expect(listeners['/-prefs/card/MADIout']).toBeUndefined();
        move('/-prefs/card/USBmode', 1);
        move('/-prefs/card/USBmode', 1);
        move('/-stat/xcardtype', 5);
        expect(listeners['/-prefs/card/USBmode']).toEqual([]);
        move('/-prefs/card/MADIout', 1);
        expect(heard).toEqual([32, 16, 32]);
        off();
        expect(listeners['/-stat/xcardtype']).toEqual([]);
    });
});
