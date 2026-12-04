import { describe, it, expect, beforeEach } from 'vitest';
import { source } from '@magical-mixing/mixers/drivers/x32/device/bus/source.js';

const values = {};
const sent = [];

const i = source({
    read: address => values[address],
    // The desk answers what it holds. Two addresses decide what is feeding a bus — the
    // slot it listens to and the preamp the desk reports behind that slot — so a listener
    // that never calls back cannot tell them apart.
    get: (address, onGotten) => {
        onGotten(values[address]);
        return () => {};
    },
    set: (address, value, translate) => {
        if (!address) return;
        sent.push([address, translate ? translate(value) : value]);
    },
});

const CHANNEL_ONE = 0;
const CHANNEL_THIRTY_TWO = 31;
const AUX_IN_ONE = 400;
const SECONDARY_ONE = 100;
const MATRIX_ONE = 300;
const MAIN_STEREO = 200;

// Our ids for the Source options: off, then one per PatchInOut, per FX output, per bus
const SOURCE_OFF = 500;
const SOURCE_IN_ONE = 600;
const SOURCE_IN_THIRTY_TWO = 631;
const SOURCE_AUX_ONE = 632;
const SOURCE_USB_RIGHT = 639;
const SOURCE_FX_ONE_LEFT = 700;
const SOURCE_BUS_SIXTEEN = 815;

// What the desk reports where nothing with a preamp is in the path
const NO_HEADAMP = -1;

const HEADAMP_LOCAL_ONE = 0;
const HEADAMP_PORT_A_ONE = 32;

// Channel one asks here, aux in one eight slots past the last channel
const HA_CHANNEL_ONE = '/-ha/00/index';
const HA_AUX_IN_ONE = '/-ha/32/index';

const asked = (feature, ...ids) => {
    let answer = null;
    feature.has(...ids, (v) => { answer = v; });
    return answer;
};

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
});

describe('x32 bus source', () => {
    // Only what the desk lets you choose a source for. A secondary bus hears what is sent
    // to it and a matrix hears the buses, so neither has one.
    it('reaches channels and aux inputs, nothing else', () => {
        expect(asked(i, CHANNEL_ONE)).toBe(true);
        expect(asked(i, AUX_IN_ONE)).toBe(true);
        expect(asked(i, SECONDARY_ONE)).toBe(false);
        expect(asked(i, MATRIX_ONE)).toBe(false);
        expect(asked(i, MAIN_STEREO)).toBe(false);
    });

    // What a bus chooses here is a Source, not an Input: the Patchbay decides which Input
    // sits behind each PatchInOut, so the options name the PatchInOut and say so.
    it('offers off, the forty PatchInOut, the eight FX outputs and the sixteen buses', () => {
        const options = i.id.options(CHANNEL_ONE);
        expect(options).toHaveLength(65);
        expect(options[0]).toMatchObject({ id: SOURCE_OFF, type: 'off' });
        expect(options.filter(o => o.type === 'patchInOut')).toHaveLength(40);
        expect(options.filter(o => o.type === 'fx')).toHaveLength(8);
        expect(options.filter(o => o.type === 'bus')).toHaveLength(16);
        expect(options.find(o => o.id === SOURCE_USB_RIGHT)).toMatchObject({ patchInOutId: 39 });
        expect(options.find(o => o.id === SOURCE_BUS_SIXTEEN)).toMatchObject({ busId: 115 });
        expect(i.id.options(SECONDARY_ONE)).toEqual([]);
    });

    it('reads the desk index back as the option it names', () => {
        values['/ch/01/config/source'] = 0;
        expect(i.id.read(CHANNEL_ONE)).toBe(SOURCE_OFF);
        values['/ch/01/config/source'] = 1;
        expect(i.id.read(CHANNEL_ONE)).toBe(SOURCE_IN_ONE);
        values['/ch/01/config/source'] = 32;
        expect(i.id.read(CHANNEL_ONE)).toBe(SOURCE_IN_THIRTY_TWO);
        values['/ch/01/config/source'] = 33;
        expect(i.id.read(CHANNEL_ONE)).toBe(SOURCE_AUX_ONE);
        // The mixer lists Aux 7 and 8 as the USB pair
        values['/ch/01/config/source'] = 40;
        expect(i.id.read(CHANNEL_ONE)).toBe(SOURCE_USB_RIGHT);
        values['/ch/01/config/source'] = 41;
        expect(i.id.read(CHANNEL_ONE)).toBe(SOURCE_FX_ONE_LEFT);
        values['/ch/01/config/source'] = 64;
        expect(i.id.read(CHANNEL_ONE)).toBe(SOURCE_BUS_SIXTEEN);
    });

    it('says nothing until the mixer has answered', () => {
        expect(i.id.read(CHANNEL_ONE)).toBe(undefined);
    });

    it('keeps the choice when the Patchbay moves the preamp behind it', () => {
        values['/ch/01/config/source'] = 1;
        values[HA_CHANNEL_ONE] = HEADAMP_LOCAL_ONE;
        expect(i.id.read(CHANNEL_ONE)).toBe(SOURCE_IN_ONE);
        values[HA_CHANNEL_ONE] = HEADAMP_PORT_A_ONE;
        expect(i.id.read(CHANNEL_ONE)).toBe(SOURCE_IN_ONE);
    });

    it('writes the desk index, not our id', () => {
        i.id.set(CHANNEL_ONE, SOURCE_AUX_ONE);
        i.id.set(AUX_IN_ONE, SOURCE_IN_ONE);
        i.id.set(CHANNEL_ONE, SOURCE_OFF);
        i.id.set(CHANNEL_ONE, SOURCE_BUS_SIXTEEN);
        expect(sent).toEqual([
            ['/ch/01/config/source', 33],
            ['/auxin/01/config/source', 1],
            ['/ch/01/config/source', 0],
            ['/ch/01/config/source', 64],
        ]);
    });

    it('starts each bus on the PatchInOut that shares its number', () => {
        expect(i.id.defaultOption(CHANNEL_ONE).id).toBe(SOURCE_IN_ONE);
        expect(i.id.defaultOption(CHANNEL_THIRTY_TWO).id).toBe(SOURCE_IN_THIRTY_TWO);
        expect(i.id.defaultOption(AUX_IN_ONE).id).toBe(SOURCE_AUX_ONE);
        expect(i.id.defaultOption(SECONDARY_ONE)).toBe(undefined);
    });

    // The mixer keeps one headamp slot per channel and then one per aux in, so the aux ones
    // start eight past the last channel. Reading an aux in at a channel's slot would answer
    // with whatever that channel happens to be fed by.
    it('asks for an aux input past the last channel, not among them', () => {
        values['/ch/01/config/source'] = 1;
        values['/auxin/01/config/source'] = 1;
        values[HA_CHANNEL_ONE] = HEADAMP_LOCAL_ONE;
        values[HA_AUX_IN_ONE] = NO_HEADAMP;
        expect(asked(i.trim, AUX_IN_ONE, SOURCE_IN_ONE)).toBe(true);
        expect(asked(i.trim, CHANNEL_ONE, SOURCE_IN_ONE)).toBe(false);
    });


    // The trim stands in for the gain when there is no preamp to turn, so what decides it
    // is what the desk reports in the path and not the bus, nor the slot it listens to.
    it('offers a trim only where there is no headamp to turn', () => {
        values['/ch/01/config/source'] = 1;
        values[HA_CHANNEL_ONE] = HEADAMP_LOCAL_ONE;
        expect(asked(i.trim, CHANNEL_ONE, SOURCE_IN_ONE)).toBe(false);
        // Over AES50 there is still a preamp to turn: the one in the stage box
        values[HA_CHANNEL_ONE] = HEADAMP_PORT_A_ONE;
        expect(asked(i.trim, CHANNEL_ONE, SOURCE_IN_ONE)).toBe(false);
        // Off the card there is none, which is the whole reason the trim exists
        values[HA_CHANNEL_ONE] = NO_HEADAMP;
        expect(asked(i.trim, CHANNEL_ONE, SOURCE_IN_ONE)).toBe(true);

        values['/ch/01/config/source'] = 33;
        expect(asked(i.trim, CHANNEL_ONE, SOURCE_AUX_ONE)).toBe(true);
        values['/ch/01/config/source'] = 40;
        expect(asked(i.trim, CHANNEL_ONE, SOURCE_USB_RIGHT)).toBe(true);
        // An FX output or a bus has no preamp either
        values['/ch/01/config/source'] = 41;
        expect(asked(i.trim, CHANNEL_ONE, SOURCE_FX_ONE_LEFT)).toBe(true);
        values['/ch/01/config/source'] = 0;
        expect(asked(i.trim, CHANNEL_ONE, SOURCE_OFF)).toBe(false);

        values['/auxin/01/config/source'] = 33;
        values[HA_AUX_IN_ONE] = NO_HEADAMP;
        expect(asked(i.trim, AUX_IN_ONE, SOURCE_AUX_ONE)).toBe(true);
        expect(asked(i.trim, SECONDARY_ONE, SOURCE_AUX_ONE)).toBe(false);
    });

    it('keeps the trim under the bus and spans eighteen dB either way', () => {
        expect(i.trim.minimum).toBe(-18);
        expect(i.trim.maximum).toBe(18);
        i.trim.set(CHANNEL_ONE, SOURCE_AUX_ONE, 0);
        expect(sent[0][0]).toBe('/ch/01/preamp/trim');
        expect(sent[0][1]).toBeCloseTo(0.5, 3);
    });
});
