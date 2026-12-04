import { describe, it, expect, beforeEach } from 'vitest';
import { monitor } from '@magical-mixing/mixers/drivers/x32/device/bus/monitor.js';

const values = {};
const sent = [];

const m = monitor({
    read: address => values[address],
    get: (address, callback) => {
        if (callback) callback(values[address]);
        return () => {};
    },
    set: (address, value, translate) => {
        sent.push([address, translate ? translate(value) : value]);
    },
});

const CHANNEL_ONE = 0;
const MAIN_STEREO = 200;
const MONITOR = 500;

const asked = (feature, busId) => {
    let answer = null;
    feature.has(busId, (v) => { answer = v; });
    return answer;
};

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
});

describe('x32 monitor bus', () => {
    it('belongs to the monitor bus and to no other', () => {
        [m, m.mono, m.channelLineEffectTap, m.secondaryTap, m.dcaTap, m.source.id, m.dim.on,
            m.delay, m.delay.time].forEach((feature) => {
            expect(asked(feature, MONITOR)).toBe(true);
            expect(asked(feature, CHANNEL_ONE)).toBe(false);
            expect(asked(feature, MAIN_STEREO)).toBe(false);
        });
    });

    it('keeps everything under /config/solo', () => {
        m.mono.set(MONITOR, true);
        m.channelLineEffectTap.set(MONITOR, 1);
        m.secondaryTap.set(MONITOR, 1);
        m.dcaTap.set(MONITOR, 1);
        m.source.id.set(MONITOR, 4);
        m.dim.on.set(MONITOR, true);
        m.dim.atPreLevel.set(MONITOR, true);
        m.delay.on.set(MONITOR, true);
        expect(sent).toEqual([
            ['/config/solo/mono', 1],
            ['/config/solo/chmode', 1],
            ['/config/solo/busmode', 1],
            ['/config/solo/dcamode', 1],
            ['/config/solo/source', 4],
            ['/config/solo/dim', 1],
            ['/config/solo/dimpfl', 1],
            ['/config/solo/delay', 1],
        ]);
    });

    it('scales the trim, the dim and the delay over the ranges the desk takes', () => {
        m.source.trim.set(MONITOR, 0);
        m.dim.attenuation.set(MONITOR, -40);
        m.delay.time.set(MONITOR, 500);
        // The desk's top is just under 1, so compare loosely
        expect(sent.map(([address]) => address)).toEqual([
            '/config/solo/sourcetrim', '/config/solo/dimatt', '/config/solo/delaytime',
        ]);
        expect(sent[0][1]).toBeCloseTo(0.5);
        expect(sent[1][1]).toBe(0);
        expect(sent[2][1]).toBeCloseTo(1);
        expect([m.source.trim.minimum, m.source.trim.maximum]).toEqual([-18, 18]);
        expect([m.delay.time.minimum, m.delay.time.maximum]).toEqual([0.3, 500]);
    });

    it('offers the desk\'s seven sources, the main by default', () => {
        expect(m.source.id.options(MONITOR)).toHaveLength(7);
        expect(m.source.id.defaultOption(MONITOR).name).toBe('Bus reception + main');
    });

    it('offers the trim only while the monitor plays a source', () => {
        values['/config/solo/source'] = 0;
        expect(asked(m.source.trim, MONITOR)).toBe(false);
        values['/config/solo/source'] = 1;
        expect(asked(m.source.trim, MONITOR)).toBe(true);
    });

    it('names the two taps the way the X Air family does', () => {
        expect(m.dcaTap.options(MONITOR).map(o => o.name)).toEqual(['Pre level', 'Post level']);
        expect(m.dcaTap.defaultOption(MONITOR).name).toBe('Pre level');
    });
});
