import { describe, it, expect, beforeEach } from 'vitest';
import { scene } from '@magical-mixing/mixers/drivers/x32/device/scene/index.js';
import { sceneOsc } from '@magical-mixing/mixers/drivers/x32/device/scene/options.js';

const values = {};
const sent = [];
const commands = [];

const s = scene({
    read: address => values[address],
    readFresh: address => values[address],
    get: () => () => {},
    set: (address, value, translate) => {
        if (!address) return;
        const next = translate ? translate(value) : value;
        if (next === undefined) return;
        sent.push([address, next]);
    },
    setLocal: (address, value) => { values[address] = value; },
    send: (address, ...args) => { commands.push([address, ...args]); },
});

const SCENE_ZERO = 0;
const SCENE_SEVEN = 7;
const SCENE_NINETY_NINE = 99;

const TALKBACK = 0;
const EFFECTS = 1;
const CONFIGURATION = 4;
const PREAMP = 5;
const OUTPUT_PATCH = 6;
const ROUTING = 7;

const asked = (feature, ...ids) => {
    let answer = null;
    feature.has(...ids, (v) => { answer = v; });
    return answer;
};

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
    commands.length = 0;
});

describe('x32 scenes', () => {
    it('carries a hundred slots numbered from zero', () => {
        expect(s.options).toHaveLength(100);
        expect(s.options[0]).toEqual({ id: 0, number: '0' });
        expect(s.options[99]).toEqual({ id: 99, number: '99' });
    });

    it('pads a scene slot to three digits', () => {
        expect(sceneOsc(SCENE_ZERO)).toBe('/-show/showfile/scene/000');
        expect(sceneOsc(SCENE_SEVEN)).toBe('/-show/showfile/scene/007');
        expect(sceneOsc(SCENE_NINETY_NINE)).toBe('/-show/showfile/scene/099');
        expect(sceneOsc(100)).toBe(null);
    });

    // A slot either holds a scene or is empty. It is not "the one the desk is on":
    // nothing in the protocol says which that is.
    it('calls a slot active when it holds data', () => {
        values['/-show/showfile/scene/007/hasdata'] = 0;
        expect(s.active.read(SCENE_SEVEN)).toBe(false);
        values['/-show/showfile/scene/007/hasdata'] = 1;
        expect(s.active.read(SCENE_SEVEN)).toBe(true);
    });

    it('reads a name from the slot', () => {
        values['/-show/showfile/scene/007/name'] = 'Chorus';
        expect(s.name.read(SCENE_SEVEN)).toBe('Chorus');
    });

    it('saves, renames and deletes with dataset commands', () => {
        s.save(SCENE_SEVEN, 'Chorus');
        s.name.set(SCENE_SEVEN, 'Verse');
        s.erase(SCENE_SEVEN);
        expect(commands).toEqual([
            ['/save', 'scene', 7, 'Chorus', ''],
            ['/rename', 'scene', 7, 'Verse'],
            ['/delete', 'scene', 7],
        ]);
    });

    it('holds what a save, a rename and a delete leave in the slot', () => {
        s.save(SCENE_SEVEN, 'Chorus');
        expect(s.active.read(SCENE_SEVEN)).toBe(true);
        expect(s.name.read(SCENE_SEVEN)).toBe('Chorus');
        s.name.set(SCENE_SEVEN, 'Verse');
        expect(s.name.read(SCENE_SEVEN)).toBe('Verse');
        s.erase(SCENE_SEVEN);
        expect(s.active.read(SCENE_SEVEN)).toBe(false);
        expect(s.name.read(SCENE_SEVEN)).toBe('');
    });

    it('keeps no name for a rename of an empty slot', () => {
        s.name.set(SCENE_SEVEN, 'Verse');
        expect(s.name.read(SCENE_SEVEN)).toBe(undefined);
    });

    it('goes to a scene the way the desk’s own button does', () => {
        s.load(SCENE_SEVEN);
        expect(sent).toEqual([['/-action/goscene', 7]]);
        expect(commands).toEqual([]);
    });

    it('does nothing for a slot that is not there', () => {
        s.save(100, 'Nope');
        s.erase(100);
        s.load(100);
        expect(commands).toEqual([]);
        expect(sent).toEqual([]);
    });
});


describe('x32 scene scope', () => {
    it('offers the eight areas the desk can leave alone', () => {
        expect(s.scope.options(SCENE_SEVEN)).toHaveLength(8);
        expect(s.scope.options(SCENE_SEVEN)[0].category).toBe('talkback');
        expect(s.scope.options(100)).toEqual([]);
        expect(asked(s.scope.on, SCENE_SEVEN, TALKBACK)).toBe(true);
        expect(asked(s.scope.on, SCENE_SEVEN, 8)).toBe(false);
    });

    // The desk stores what a scene must NOT touch; the app asks what it does. The two are
    // inverses, and this is the test that says so.
    it('reads a safe as out of scope', () => {
        values['/-show/showfile/scene/007/safes'] = 0;
        expect(s.scope.on.read(SCENE_SEVEN, TALKBACK)).toBe(true);
        expect(s.scope.on.read(SCENE_SEVEN, CONFIGURATION)).toBe(true);

        values['/-show/showfile/scene/007/safes'] = 0b10;
        expect(s.scope.on.read(SCENE_SEVEN, TALKBACK)).toBe(false);
        expect(s.scope.on.read(SCENE_SEVEN, EFFECTS)).toBe(true);
    });

    // The desk's own /showdump answers in the protocol documentation
    it('reads the safes the desk reports, from bit 1', () => {
        const outOfScope = () => s.scope.options(SCENE_SEVEN)
            .filter(o => s.scope.on.read(SCENE_SEVEN, o.id) === false)
            .map(o => o.id);

        values['/-show/showfile/scene/007/safes'] = 0b111111110;
        expect(outOfScope()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);

        values['/-show/showfile/scene/007/safes'] = 0b000000010;
        expect(outOfScope()).toEqual([TALKBACK]);

        values['/-show/showfile/scene/007/safes'] = 0b110000000;
        expect(outOfScope()).toEqual([OUTPUT_PATCH, ROUTING]);

        // Bit 0 is not a safe
        values['/-show/showfile/scene/007/safes'] = 0b1;
        expect(outOfScope()).toEqual([]);
    });

    // Writing one area means writing the whole map back
    it('keeps the other areas when one is switched', () => {
        values['/-show/showfile/scene/007/safes'] = 0b100100;

        // Taking talkback out of scope sets its safe
        s.scope.on.set(SCENE_SEVEN, TALKBACK, false);
        expect(sent[0]).toEqual(['/-show/showfile/scene/007/safes', 0b100110]);

        sent.length = 0;
        // Putting effects back in scope clears its safe
        s.scope.on.set(SCENE_SEVEN, EFFECTS, true);
        expect(sent[0]).toEqual(['/-show/showfile/scene/007/safes', 0b100000]);

        sent.length = 0;
        s.scope.on.set(SCENE_SEVEN, PREAMP, false);
        expect(sent[0]).toEqual(['/-show/showfile/scene/007/safes', 0b1100100]);
    });
});
