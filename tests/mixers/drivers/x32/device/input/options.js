import { describe, it, expect } from 'vitest';
import {
    options,
    optionsForModel,
    inputIsPreamp,
    inputHeadampOsc,
    headampHas,
} from '@magical-mixing/mixers/drivers/x32/device/input/options.js';

const LOCAL_ONE = 0;
const AES50_A_ONE = 200;
const AES50_A_NINE = 208;
const AES50_B_ONE = 300;
const AUX_IN_ONE = 100;

// A port with nothing on it answers with an empty string, which is what the emulator does.
const asked = (chains, inputId) => {
    let answer = null;
    headampHas(
        address => chains[address],
        (address, callback) => { callback(); return () => {}; },
    )(inputId, (v) => { answer = v; });
    return answer;
};

describe('x32 input options', () => {
    it('lists every connector and stream that brings sound in', () => {
        // 32 local plus forty eight on each AES50 port
        expect(options.filter(o => o.type === 'preamp')).toHaveLength(32);
        expect(options.filter(o => o.type === 'aes50')).toHaveLength(96);
        expect(options.filter(o => o.port === 'A')).toHaveLength(48);
        expect(options.filter(o => o.port === 'B')).toHaveLength(48);
        expect(options.filter(o => o.type === 'card')).toHaveLength(32);
        expect(options.filter(o => o.type === 'auxin')).toHaveLength(6);
        expect(options.filter(o => o.type === 'usb').map(o => o.number)).toEqual(['L', 'R']);
        // Off is a Source option, not an Input
        expect(options.some(o => o.type === 'off')).toBe(false);
    });

    // The engine is the same on every model; the connectors on the body are not
    it('gives each model the local preamps it has', () => {
        const local = model => optionsForModel(model)
            .filter(o => o.type === 'preamp').length;
        expect(local('X32')).toBe(32);
        expect(local('M32')).toBe(32);
        expect(local('X32-COMPACT')).toBe(16);
        expect(local('X32-RACK')).toBe(16);
        expect(local('M32R')).toBe(16);
        expect(local('X32-CORE')).toBe(0);
        expect(local('M32C')).toBe(0);
    });

    it('pads headamp addresses to three digits', () => {
        expect(inputHeadampOsc(0)).toBe('/headamp/000');
        expect(inputHeadampOsc(9)).toBe('/headamp/009');
        expect(inputHeadampOsc(31)).toBe('/headamp/031');
    });

    // The desk numbers the local XLRs first, then port A, then port B
    it('numbers the remote headamps after the local ones', () => {
        expect(inputHeadampOsc(AES50_A_ONE)).toBe('/headamp/032');
        expect(inputHeadampOsc(AES50_A_ONE + 47)).toBe('/headamp/079');
        expect(inputHeadampOsc(AES50_B_ONE)).toBe('/headamp/080');
        expect(inputHeadampOsc(AES50_B_ONE + 47)).toBe('/headamp/127');
    });

    it('gives aux inputs no headamp, since they are line level', () => {
        expect(inputIsPreamp(0)).toBe(true);
        expect(inputIsPreamp(100)).toBe(false);
        expect(inputHeadampOsc(100)).toBe(null);
        expect(inputHeadampOsc(9999)).toBe(null);
    });
});


describe('x32 remote headamps', () => {
    const empty = { '/-stat/aes50/A': '', '/-stat/aes50/B': '' };

    it('drives a local headamp whatever is plugged into the ports', () => {
        expect(asked(empty, LOCAL_ONE)).toBe(true);
    });

    it('drives no remote headamp while the port reports nothing', () => {
        expect(asked(empty, AES50_A_ONE)).toBe(false);
        expect(asked(empty, AES50_B_ONE)).toBe(false);
        expect(asked({}, AES50_A_ONE)).toBe(false);
    });

    // Four characters name the boxes, then one per group of eight headamps names the
    // preamp card behind them. The assertions sit either side of the eighth slot on
    // purpose: a chain with a single card is the only shape that pins the group size,
    // because any other grouping moves that boundary.
    it('reads the preamp cards eight headamps at a time', () => {
        const oneCard = { '/-stat/aes50/A': 'A   100000', '/-stat/aes50/B': '' };
        expect(asked(oneCard, AES50_A_ONE)).toBe(true);
        expect(asked(oneCard, AES50_A_ONE + 7)).toBe(true);
        expect(asked(oneCard, AES50_A_NINE)).toBe(false);
        expect(asked(oneCard, AES50_A_ONE + 47)).toBe(false);
        expect(asked(oneCard, AES50_B_ONE)).toBe(false);
    });

    // And the far end: six cards reach the last slot, a seventh group would not exist
    it('covers the forty eight slots with six cards and no more', () => {
        const full = { '/-stat/aes50/A': 'W   111111' };
        expect(asked(full, AES50_A_ONE + 40)).toBe(true);
        expect(asked(full, AES50_A_ONE + 47)).toBe(true);
    });

    it('drives no headamp behind a digital card', () => {
        const digital = { '/-stat/aes50/A': 'C   022222' };
        expect(asked(digital, AES50_A_ONE)).toBe(false);
        expect(asked(digital, AES50_A_ONE + 7)).toBe(false);
        expect(asked(digital, AES50_A_NINE)).toBe(true);
    });

    it('leaves an aux input without one, port or no port', () => {
        expect(asked(empty, AUX_IN_ONE)).toBe(false);
    });
});
