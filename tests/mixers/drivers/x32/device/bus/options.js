import { describe, it, expect } from 'vitest';
import {
    options,
    optionsForModel,
    busOsc,
    busIsOfType,
    busSoloNumber,
} from '@magical-mixing/mixers/drivers/x32/device/bus/options.js';

describe('x32 bus options', () => {
    it('exposes the buses implemented so far', () => {
        expect(options.filter(o => o.type === 'channel')).toHaveLength(32);
        expect(options.filter(o => o.type === 'secondary')).toHaveLength(16);
        expect(options.filter(o => o.type === 'main')).toHaveLength(2);
        expect(options.filter(o => o.type === 'matrix')).toHaveLength(6);
        expect(options.filter(o => o.type === 'auxin')).toHaveLength(8);
        expect(options.filter(o => o.type === 'effect')).toHaveLength(8);
        expect(options.filter(o => o.type === 'monitor')).toHaveLength(1);
    });

    it('offers the same buses on every model of the family', () => {
        expect(optionsForModel('X32')).toHaveLength(options.length);
        expect(optionsForModel('M32R')).toHaveLength(options.length);
        expect(optionsForModel('X32-RACK')[0].models).toBeUndefined();
    });

    it('pads the bus number, which this family needs and the X Air does not', () => {
        expect(busOsc(0)).toBe('/ch/01');
        expect(busOsc(31)).toBe('/ch/32');
        expect(busOsc(100)).toBe('/bus/01');
        expect(busOsc(115)).toBe('/bus/16');
        expect(busOsc(200)).toBe('/main/st');
        expect(busOsc(201)).toBe('/main/m');
        expect(busOsc(400)).toBe('/auxin/01');
        expect(busOsc(300)).toBe('/mtx/01');
        expect(busOsc(500)).toBe('/config/solo');
        expect(busOsc(305)).toBe('/mtx/06');
    });

    // The number the operator reads is a label, 1L to 4R. The desk's own number is the
    // position, 01 to 08, and the two must not be confused.
    it('labels the Effect buses by side and addresses them by position', () => {
        const returns = options.filter(o => o.type === 'effect');
        expect(returns.map(o => o.number)).toEqual([
            '1L', '1R', '2L', '2R', '3L', '3R', '4L', '4R',
        ]);
        expect(busOsc(600)).toBe('/fxrtn/01');
        expect(busOsc(601)).toBe('/fxrtn/02');
        expect(busOsc(607)).toBe('/fxrtn/08');
    });

    // The desk lists them after the aux inputs and before the secondary buses
    it('lists the Effect buses in the desk order', () => {
        const types = options.map(o => o.type);
        expect(types.indexOf('effect')).toBe(types.lastIndexOf('auxin') + 1);
        expect(types.lastIndexOf('effect') + 1).toBe(types.indexOf('secondary'));
    });

    it('knows the type of a bus', () => {
        expect(busIsOfType(0, 'channel')).toBe(true);
        expect(busIsOfType(100, 'channel', 'main')).toBe(false);
        expect(busIsOfType(9999, 'channel')).toBe(false);
    });

    // Solo is one flat list across every bus and then the DCAs, including the groups no
    // stage has implemented yet. Getting the offsets wrong solos something else silently.
    it('numbers solo through the desk groups, not through our option list', () => {
        expect(busSoloNumber(0)).toBe(1); // channel 1
        expect(busSoloNumber(31)).toBe(32); // channel 32
        // 32 channels + 8 aux in + 8 Effect buses come before the secondary buses
        expect(busSoloNumber(400)).toBe(33); // aux in 1, straight after the 32 channels
        expect(busSoloNumber(600)).toBe(41); // Effect bus 1L, after the 8 aux ins
        expect(busSoloNumber(607)).toBe(48); // Effect bus 4R
        expect(busSoloNumber(100)).toBe(49); // secondary bus 1
        expect(busSoloNumber(115)).toBe(64); // secondary bus 16
        expect(busSoloNumber(200)).toBe(71); // main stereo
        expect(busSoloNumber(201)).toBe(72); // main mono
        expect(busSoloNumber(300)).toBe(65); // matrix 1
        expect(busSoloNumber(305)).toBe(70); // matrix 6
    });

    // The screens that just want "the main" must never land on the mono one.
    it('marks exactly one main as the default, and it is the stereo one', () => {
        const mains = options.filter(o => o.type === 'main');
        const defaults = mains.filter(o => o.isDefault);
        expect(defaults).toHaveLength(1);
        expect(defaults[0].stereo).toBe(true);
        expect(mains[0].isDefault).toBe(true);
    });

    // The footer needs one, and a driver without it crashes the layout.
    it('has a monitor bus, which carries no solo switch of its own', () => {
        expect(options.filter(o => o.type === 'monitor')).toHaveLength(1);
        expect(busSoloNumber(500)).toBe(null);
    });

    it('returns nothing for an unknown bus', () => {
        expect(busOsc(9999)).toBe(null);
        expect(busSoloNumber(9999)).toBe(null);
    });
});
