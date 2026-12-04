import { describe, it, expect } from 'vitest';
import { configuration } from '@magical-mixing/mixers/drivers/x32/device/configuration/index.js';

const asked = (fn, ...args) => {
    let answer = null;
    fn(...args, (v) => { answer = v; });
    return answer;
};

describe('x32 configuration', () => {
    const sent = [];
    const stored = {};
    const feature = configuration({
        read: address => stored[address],
        readFresh: address => stored[address],
        get: (address, callback, translate) => {
            callback(translate ? translate(stored[address]) : stored[address]);
            return () => {};
        },
        set: (address, value, translate) => {
            const next = translate ? translate(value) : value;
            stored[address] = next;
            sent.push([address, next]);
        },
    });

    it('lists the desk\'s categories, with the X Air\'s ids where they match', () => {
        expect(asked(feature.has)).toBe(true);
        expect(feature.categories.map(c => c.id)).toEqual([
            'device', 'display', 'audio', 'muteSystem', 'monitor', 'preferences', 'preamps',
            'networkLan', 'midi', 'card',
        ]);
        feature.categories.forEach((c) => {
            expect(feature.options.some(o => o.categoryId === c.id)).toBe(true);
        });
    });

    it('says how the solo behaves under Monitor', () => {
        expect(feature.options.filter(o => o.categoryId === 'monitor').map(o => o.categoryOptionId)).toEqual([
            'soloExclusive', 'soloFollowsSelect', 'selectFollowsSolo', 'mainControlsMonitor',
        ]);
        sent.length = 0;
        feature.monitor.soloExclusive.set(true);
        feature.monitor.mainControlsMonitor.set(false);
        expect(sent).toEqual([['/config/solo/exclusive', 1], ['/config/solo/masterctrl', 0]]);
    });

    it('lists the display and the lamp in the order the desk shows them', () => {
        expect(feature.options.filter(o => o.categoryId === 'display').map(o => o.optionId)).toEqual([
            'display-screenBrightness',
            'display-channelDisplayContrast',
            'display-ledBrightness',
            'display-lamp',
            'display-lampBrightness',
        ]);
    });

    it('declares each number with the range and step the document gives', () => {
        const { display } = feature;
        const ranges = ['screenBrightness', 'channelDisplayContrast', 'ledBrightness', 'lampBrightness']
            .map(id => [display[id].type, display[id].minimum, display[id].maximum, display[id].step,
                display[id].unit]);
        expect(ranges).toEqual([
            ['number', 10, 100, 5, '%'],
            ['number', 0, 100, 2, '%'],
            ['number', 10, 100, 5, '%'],
            ['number', 10, 100, 10, '%'],
        ]);
    });

    // The desk takes every float as 0 to 1 over its range, so a brightness of 10 is the
    // bottom of the wire and not a tenth of it.
    it('writes the range scaled to the wire', () => {
        sent.length = 0;
        feature.display.screenBrightness.set(10);
        feature.display.channelDisplayContrast.set(50);
        feature.display.lampBrightness.set(55);
        expect(sent.map(([address]) => address)).toEqual([
            '/-prefs/bright', '/-prefs/lcdcont', '/-prefs/lamp',
        ]);
        expect(sent[0][1]).toBe(0);
        expect(sent[1][1]).toBeCloseTo(0.5, 5);
        expect(sent[2][1]).toBeCloseTo(0.5, 5);
    });

    it('reads the wire back on the range', () => {
        stored['/-prefs/ledbright'] = 0.5;
        expect(asked(feature.display.ledBrightness.get)).toBeCloseTo(55, 3);
    });

    it('switches the lamp where the desk keeps it', () => {
        sent.length = 0;
        feature.display.lamp.set(true);
        feature.display.lamp.set(false);
        expect(sent).toEqual([['/-prefs/lampon', 1], ['/-prefs/lampon', 0]]);
    });

    // Four settings share one integer, so a write has to put the other three back.
    it('writes one preamp bit and keeps the others', () => {
        stored['/-prefs/haflags'] = 0b1001;
        sent.length = 0;
        feature.preamps.gainSplit.set(true);
        feature.preamps.lockStagebox.set(false);
        expect(sent).toEqual([['/-prefs/haflags', 0b1011], ['/-prefs/haflags', 0b1010]]);
        expect(asked(feature.preamps.haRemoteAes50B.get)).toBe(true);
        expect(asked(feature.preamps.haRemoteAes50A.get)).toBe(false);
    });

    it('reads the 14 MIDI bits in the order the document gives', () => {
        stored['/-prefs/remote/ioenable'] = (1 << 0) | (1 << 13);
        expect(asked(feature.midi.midiPorts.get)).toBe(true);
        expect(asked(feature.midi.cardMidi.get)).toBe(false);
        expect(asked(feature.midi.xTouchEthernet.get)).toBe(true);
        expect(feature.options.filter(o => o.categoryId === 'midi')).toHaveLength(17);
    });

    it('writes an address as four octets and reads them back joined', () => {
        sent.length = 0;
        feature.networkLan.ip.set('192.168.1.40');
        expect(sent).toEqual([
            ['/-prefs/ip/addr/0', 192], ['/-prefs/ip/addr/1', 168],
            ['/-prefs/ip/addr/2', 1], ['/-prefs/ip/addr/3', 40],
        ]);
        expect(feature.networkLan.ip.read()).toBe('192.168.1.40');
        sent.length = 0;
        feature.networkLan.mask.set('300.0.0.0');
        expect(sent).toEqual([]);
    });

    it('hides the addresses while DHCP is on', () => {
        expect(feature.networkLan.ip.hideIf({ 'networkLan-dhcp': true })).toBe(true);
        expect(feature.networkLan.ip.hideIf({ 'networkLan-dhcp': false })).toBe(false);
    });

    it('writes the oscillator level on the fader curve and its frequency on a log scale', () => {
        sent.length = 0;
        feature.audio.oscillatorLevel.set(0);
        feature.audio.oscillatorFrequency1.set(20);
        expect(sent[0][0]).toBe('/config/osc/level');
        expect(sent[0][1]).toBeCloseTo(0.75, 2);
        expect(sent[1]).toEqual(['/config/osc/f1', 0]);
        stored['/config/osc/f2'] = 0.5;
        expect(asked(feature.audio.oscillatorFrequency2.get)).toBeCloseTo(632.5, 0);
        expect(feature.audio.oscillatorDestination.options).toHaveLength(26);
    });

    it('reads autosel without the footnote the document glues to it', () => {
        stored['/-prefs/autosel'] = 1;
        expect(asked(feature.preferences.autoSelect.get)).toBe(true);
    });
});

describe('x32 card settings', () => {
    const listeners = {};
    const stored = {};
    const feature = configuration({
        read: address => stored[address],
        get: (address, callback) => {
            listeners[address] = [...(listeners[address] || []), callback];
            callback(stored[address]);
            return () => {};
        },
        set: () => {},
    });
    const move = (address, value) => {
        stored[address] = value;
        (listeners[address] || []).forEach(callback => callback(value));
    };

    it('shows only the settings of the card in the slot, and follows a swap', () => {
        const answers = {};
        Object.entries(feature.card).forEach(([id, setting]) => {
            setting.has((h) => { answers[id] = h; });
        });
        const present = () => Object.keys(answers).filter(id => answers[id]);

        expect(present()).toEqual([]);
        move('/-stat/xcardtype', 2);
        expect(present()).toEqual(['usbMode']);
        move('/-stat/xcardtype', 5);
        expect(present()).toEqual(['madiMode', 'madiIn', 'madiOut', 'madiSource']);
        move('/-stat/xcardtype', 10);
        expect(present()).toEqual(['usbMode', 'liveSdCard', 'liveTracks', 'livePlayback', 'liveRouting']);
        move('/-stat/xcardtype', 0);
        expect(present()).toEqual([]);
    });
});
