import { describe, it, expect, beforeEach } from 'vitest';
import { to } from '@magical-mixing/mixers/drivers/x32/device/bus/to/index.js';
import { optionsForModel } from '@magical-mixing/mixers/drivers/x32/device/bus/options.js';

const values = {};
const sent = [];

const t = to({
    read: (address, translate) => (translate && values[address] !== undefined ? translate(values[address]) : values[address]),
    // Answers at once with what is stored, the way the controller does for a known address
    get: (address, callback) => {
        if (callback) callback(values[address]);
        return () => {};
    },
    // The controller drops a write with no address, so the fake does too: what reaches
    // this list is what would reach the wire.
    set: (address, value, translate) => {
        if (!address) return;
        sent.push([address, translate ? translate(value) : value]);
    },
    model: 'X32',
});

const CHANNEL_ONE = 0;
const AUX_IN_ONE = 400;
const FX_RETURN_ONE = 600;
const FX_RETURN_EIGHT = 607;
const MIX_BUS_ONE = 100;
const MIX_BUS_TWO = 101;
const MAIN_STEREO = 200;
const MAIN_MONO = 201;
const MATRIX_ONE = 300;
const MATRIX_THREE = 302;
const MONITOR = 500;

const asked = (feature, ...ids) => {
    let answer = null;
    feature.has(...ids, (v) => { answer = v; });
    return answer;
};

const destinations = busId => t.options(busId).map(o => `${o.type}${o.number}`);

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
});

describe('x32 bus sends', () => {
    // The destination list is derived from the routing table, so this is the table itself
    // read back: who may feed what on this family.
    it('sends a channel to the secondary buses, both mains and the monitor', () => {
        const where = destinations(CHANNEL_ONE);
        expect(where).toHaveLength(19);
        expect(where).toContain('secondary1');
        expect(where).toContain('secondary16');
        expect(where).toContain('mainLR');
        expect(where).toContain('mainM');
        expect(where).toContain('monitor');
        expect(where.filter(w => w.startsWith('matrix'))).toEqual([]);
    });

    it('sends an aux input the same places as a channel', () => {
        expect(destinations(AUX_IN_ONE)).toEqual(destinations(CHANNEL_ONE));
    });

    it('sends an Effect bus the same places as a channel', () => {
        expect(destinations(FX_RETURN_ONE)).toEqual(destinations(CHANNEL_ONE));
        expect(destinations(FX_RETURN_EIGHT)).toEqual(destinations(CHANNEL_ONE));
    });

    // An Effect bus hears its FX, and an FX is fed from its own source or an insert
    it('sends nothing into an Effect bus', () => {
        const buses = optionsForModel('X32');
        buses.forEach((from) => {
            expect(asked(t.on, from.id, FX_RETURN_ONE)).toBe(false);
        });
    });

    it('sends a secondary bus to the matrices and the mains, never to another secondary bus', () => {
        const where = destinations(MIX_BUS_ONE);
        expect(where).toHaveLength(9);
        expect(where.filter(w => w.startsWith('matrix'))).toHaveLength(6);
        expect(where).toContain('mainLR');
        expect(where).toContain('mainM');
        expect(where.filter(w => w.startsWith('secondary'))).toEqual([]);
    });

    it('sends a main only to the matrices', () => {
        expect(destinations(MAIN_STEREO)).toEqual([
            'matrix1', 'matrix2', 'matrix3', 'matrix4', 'matrix5', 'matrix6', 'monitor',
        ]);
        expect(destinations(MAIN_MONO)).toEqual(destinations(MAIN_STEREO));
    });

    it('leaves a matrix with nowhere to go but the monitor', () => {
        expect(destinations(MATRIX_ONE)).toEqual(['monitor']);
    });

    it('gives the monitor bus no sends at all', () => {
        expect(destinations(MONITOR)).toEqual([]);
        expect(asked(t, MONITOR)).toBe(false);
        expect(asked(t, CHANNEL_ONE)).toBe(true);
        expect(asked(t, MATRIX_ONE)).toBe(true);
    });
});


describe('x32 bus send addresses', () => {
    it('numbers a send to a secondary bus by the destination', () => {
        t.on.set(CHANNEL_ONE, MIX_BUS_TWO, true);
        t.level.set(CHANNEL_ONE, MIX_BUS_TWO, 0);
        expect(sent[0]).toEqual(['/ch/01/mix/02/on', 1]);
        expect(sent[1][0]).toBe('/ch/01/mix/02/level');
    });

    it('sends to the stereo main through the source fader and pan', () => {
        t.on.set(CHANNEL_ONE, MAIN_STEREO, true);
        t.level.set(CHANNEL_ONE, MAIN_STEREO, 0);
        t.pan.set(CHANNEL_ONE, MAIN_STEREO, 0);
        expect(sent.map(s => s[0])).toEqual([
            '/ch/01/mix/st', '/ch/01/mix/fader', '/ch/01/mix/pan',
        ]);
        expect(t.level.isBusLevel.read(CHANNEL_ONE, MAIN_STEREO)).toBe(true);
        expect(t.pan.isBusPan.read(CHANNEL_ONE, MAIN_STEREO)).toBe(true);
    });

    it('sends to the mono main through its own level', () => {
        t.on.set(CHANNEL_ONE, MAIN_MONO, true);
        t.level.set(CHANNEL_ONE, MAIN_MONO, 0);
        expect(sent.map(s => s[0])).toEqual(['/ch/01/mix/mono', '/ch/01/mix/mlevel']);
        expect(asked(t.pan, CHANNEL_ONE, MAIN_MONO)).toBe(false);
        expect(t.level.isBusLevel.read(CHANNEL_ONE, MAIN_MONO)).toBe(false);
    });

    it('numbers a matrix send off the secondary bus and off the main', () => {
        t.on.set(MIX_BUS_ONE, MATRIX_THREE, true);
        t.on.set(MAIN_STEREO, MATRIX_THREE, true);
        t.on.set(MAIN_MONO, MATRIX_THREE, true);
        expect(sent.map(s => s[0])).toEqual([
            '/bus/01/mix/03/on', '/main/st/mix/03/on', '/main/m/mix/03/on',
        ]);
    });

    it('sends an Effect bus by its position, not by its label', () => {
        t.on.set(FX_RETURN_EIGHT, MIX_BUS_TWO, true);
        t.level.set(FX_RETURN_EIGHT, MAIN_MONO, 0);
        t.pan.set(FX_RETURN_ONE, MAIN_STEREO, 0);
        t.on.set(FX_RETURN_EIGHT, MONITOR, true);
        expect(sent.map(s => s[0])).toEqual([
            '/fxrtn/08/mix/02/on', '/fxrtn/08/mix/mlevel', '/fxrtn/01/mix/pan',
            '/-stat/solosw/48',
        ]);
    });

    it('solos through the one flat list the desk keeps', () => {
        t.on.set(CHANNEL_ONE, MONITOR, true);
        t.on.set(MATRIX_ONE, MONITOR, true);
        t.on.set(MAIN_STEREO, MONITOR, true);
        expect(sent.map(s => s[0])).toEqual([
            '/-stat/solosw/01', '/-stat/solosw/65', '/-stat/solosw/71',
        ]);
    });

    it('offers no route a channel cannot take', () => {
        expect(asked(t.on, CHANNEL_ONE, MATRIX_ONE)).toBe(false);
        expect(asked(t.on, MIX_BUS_ONE, MIX_BUS_TWO)).toBe(false);
        expect(asked(t.on, MAIN_STEREO, MAIN_MONO)).toBe(false);
        expect(asked(t.on, MATRIX_ONE, MAIN_STEREO)).toBe(false);
    });
});


describe('x32 bus send pan and tap', () => {
    it('keeps the pan and the tap on the odd half of the destination pair', () => {
        values['/config/buslink/1-2'] = 1;
        expect(asked(t.pan, CHANNEL_ONE, MIX_BUS_ONE)).toBe(true);
        expect(asked(t.tap, CHANNEL_ONE, MIX_BUS_ONE)).toBe(true);
        expect(asked(t.pan, CHANNEL_ONE, MIX_BUS_TWO)).toBe(false);
        expect(asked(t.tap, CHANNEL_ONE, MIX_BUS_TWO)).toBe(false);
    });

    // An unlinked destination is a mono bus: the pan it keeps does nothing
    it('offers the pan only while the destination pair is linked', () => {
        expect(asked(t.pan, CHANNEL_ONE, MIX_BUS_ONE)).toBe(false);
        expect(asked(t.pan.isBusPan, CHANNEL_ONE, MIX_BUS_ONE)).toBe(false);
        expect(asked(t.tap, CHANNEL_ONE, MIX_BUS_ONE)).toBe(true);
        expect(asked(t.pan, MIX_BUS_ONE, MATRIX_THREE)).toBe(false);
        values['/config/mtxlink/3-4'] = 1;
        expect(asked(t.pan, MIX_BUS_ONE, MATRIX_THREE)).toBe(true);
        expect(asked(t.pan, CHANNEL_ONE, MAIN_STEREO)).toBe(true);
    });

    it('offers the six taps into a secondary bus and five into a matrix', () => {
        const toMixBus = t.tap.options(CHANNEL_ONE, MIX_BUS_ONE);
        expect(toMixBus.map(o => o.name)).toEqual([
            'Input', 'Pre equalizer', 'Post equalizer', 'Pre level', 'Post level', 'Same level',
        ]);
        const toMatrix = t.tap.options(MIX_BUS_ONE, MATRIX_ONE);
        expect(toMatrix.map(o => o.name)).not.toContain('Same level');
        expect(toMatrix).toHaveLength(5);
        expect(t.tap.defaultOption(CHANNEL_ONE, MIX_BUS_ONE).name).toBe('Pre level');
        expect(t.tap.options(CHANNEL_ONE, MIX_BUS_TWO)).toEqual([]);
    });

    // The protocol reference starts the Effect buses' pan and tap at the third destination;
    // the emulator answers both on the first, like every other source.
    it('keeps the pan and the six taps of an Effect bus on the first pair too', () => {
        values['/config/buslink/1-2'] = 1;
        expect(asked(t.pan, FX_RETURN_ONE, MIX_BUS_ONE)).toBe(true);
        expect(t.tap.options(FX_RETURN_ONE, MIX_BUS_ONE)).toHaveLength(6);
        values['/fxrtn/01/mix/01/type'] = 5;
        expect(t.level.isBusLevel.read(FX_RETURN_ONE, MIX_BUS_ONE)).toBe(true);
    });

    it('reads the source fader once the tap says same level', () => {
        values['/ch/01/mix/01/type'] = 4;
        expect(t.level.isBusLevel.read(CHANNEL_ONE, MIX_BUS_ONE)).toBe(false);
        values['/ch/01/mix/01/type'] = 5;
        expect(t.level.isBusLevel.read(CHANNEL_ONE, MIX_BUS_ONE)).toBe(true);

        values['/ch/01/mix/fader'] = 0.6;
        values['/ch/01/mix/01/level'] = 0.25;
        expect(t.level.read(CHANNEL_ONE, MIX_BUS_ONE)).toBe(-6);
        t.level.set(CHANNEL_ONE, MIX_BUS_ONE, 0);
        expect(sent[0][0]).toBe('/ch/01/mix/fader');
    });

    // A bus feeding a matrix has no such tap, so its level is always its own
    it('never takes a matrix send at the source level', () => {
        values['/bus/01/mix/01/type'] = 5;
        expect(t.level.isBusLevel.read(MIX_BUS_ONE, MATRIX_ONE)).toBe(false);
    });

    it('reads the source pan once the send is told to follow it', () => {
        expect(t.pan.isBusPan.read(CHANNEL_ONE, MIX_BUS_ONE)).toBe(false);
        values['/ch/01/mix/01/panFollow'] = 1;
        expect(t.pan.isBusPan.read(CHANNEL_ONE, MIX_BUS_ONE)).toBe(true);

        values['/ch/01/mix/pan'] = 0.25;
        values['/ch/01/mix/01/pan'] = 0.625;
        expect(t.pan.read(CHANNEL_ONE, MIX_BUS_ONE)).toBe(-50);
        t.pan.set(CHANNEL_ONE, MIX_BUS_ONE, 0);
        expect(sent[0][0]).toBe('/ch/01/mix/pan');
    });
});


// A send into the monitor carries no level of its own. Taken AFL, it is the source's fader.
describe('x32 bus send into the monitor', () => {
    it('has a level only while its tap is AFL', () => {
        values['/config/solo/chmode'] = 0;
        expect(asked(t.level, CHANNEL_ONE, MONITOR)).toBe(false);
        values['/config/solo/chmode'] = 1;
        expect(asked(t.level, CHANNEL_ONE, MONITOR)).toBe(true);
        expect(asked(t.level, MIX_BUS_ONE, MONITOR)).toBe(false);
    });

    it('follows the mix bus tap for the mix buses', () => {
        values['/config/solo/busmode'] = 1;
        expect(asked(t.level, MIX_BUS_ONE, MONITOR)).toBe(true);
        expect(asked(t.level, CHANNEL_ONE, MONITOR)).toBe(false);
    });

    it('has no level and no meter where the manual names no tap', () => {
        values['/config/solo/chmode'] = 1;
        values['/config/solo/busmode'] = 1;
        [FX_RETURN_ONE, MATRIX_ONE, MAIN_STEREO].forEach((from) => {
            expect(asked(t.level, from, MONITOR)).toBe(false);
            expect(asked(t.meter, from, MONITOR)).toBe(false);
        });
        expect(asked(t.meter, CHANNEL_ONE, MONITOR)).toBe(true);
    });

    it('reads and writes the source fader', () => {
        values['/config/solo/chmode'] = 1;
        values['/ch/01/mix/fader'] = 0.6;
        expect(t.level.isBusLevel.read(CHANNEL_ONE, MONITOR)).toBe(true);
        expect(t.level.read(CHANNEL_ONE, MONITOR)).toBe(-6);
        t.level.set(CHANNEL_ONE, MONITOR, 0);
        expect(sent[0][0]).toBe('/ch/01/mix/fader');
    });
});


// Sends are the one sparse corner of the tree: most pairs of buses are not a route at all.
// The app walks the whole grid, so every pair has to answer rather than throw.
describe('x32 bus sends over the whole grid', () => {
    it('answers every pair of buses without throwing', () => {
        const buses = optionsForModel('X32');
        const parameters = [t.on, t.level, t.pan, t.tap];
        buses.forEach((from) => {
            buses.forEach((destination) => {
                parameters.forEach((parameter) => {
                    expect(() => {
                        asked(parameter, from.id, destination.id);
                        parameter.read(from.id, destination.id);
                        parameter.get(from.id, destination.id, () => {});
                        parameter.set(from.id, destination.id, 0);
                    }).not.toThrow();
                });
                expect(() => t.tap.options(from.id, destination.id)).not.toThrow();
                expect(() => t.level.isBusLevel.read(from.id, destination.id)).not.toThrow();
                expect(() => t.pan.isBusPan.read(from.id, destination.id)).not.toThrow();
            });
        });
    });

    it('writes nothing where there is no route', () => {
        t.on.set(MATRIX_ONE, MIX_BUS_ONE, true);
        t.level.set(CHANNEL_ONE, MATRIX_ONE, 0);
        t.pan.set(CHANNEL_ONE, MAIN_MONO, 0);
        t.tap.set(CHANNEL_ONE, MIX_BUS_TWO, 1);
        expect(sent).toEqual([]);
    });
});
