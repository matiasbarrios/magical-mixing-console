import { describe, it, expect, beforeEach } from 'vitest';
import { patchInOut } from '@magical-mixing/mixers/drivers/x32/device/patchbay/patchInOut.js';

const values = {};
const listeners = {};

const p = patchInOut({
    read: address => values[address],
    get: (address, onGotten) => {
        listeners[address] = onGotten;
        return () => { delete listeners[address]; };
    },
});

const SWITCH = '/config/routing/routswitch';

// PatchInOut ids: In 1–32, then Aux 1–8
const IN_ONE = 0;
const IN_NINE = 8;
const IN_SEVENTEEN = 16;
const IN_TWENTY = 19;
const AUX_ONE = 32;
const AUX_FOUR = 35;
const AUX_FIVE = 36;
const AUX_SEVEN = 38;
const AUX_EIGHT = 39;

// Input ids
const LOCAL_ONE = 0;
const LOCAL_FOUR = 3;
const AES50_A_ONE = 200;
const AES50_A_THREE = 202;
const CARD_ONE = 400;
const CARD_FOUR = 403;
const AUX_IN_ONE = 100;
const AUX_IN_FIVE = 104;
const USB_LEFT = 106;
const USB_RIGHT = 107;

// The mixer's index for each family of an eight wide run
const RUN_LOCAL_ONE_EIGHT = 0;
const RUN_A_ONE_EIGHT = 4;
const RUN_CARD_ONE_EIGHT = 16;
const RUN_CUSTOM_ONE_EIGHT = 20;

// The aux run: Aux In itself, then two, four or six from each family
const AUX_RUN_AUX_IN = 0;
const AUX_RUN_LOCAL_ONE_FOUR = 2;

const input = id => p.input.read(id);

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    Object.keys(listeners).forEach((k) => { delete listeners[k]; });
    values[SWITCH] = 0;
});

describe('x32 patchInOut', () => {
    it('lists In 1–32 and Aux 1–8', () => {
        expect(p.options).toHaveLength(40);
        expect(p.options[IN_ONE]).toMatchObject({ id: IN_ONE, type: 'in', number: '1' });
        expect(p.options[AUX_EIGHT]).toMatchObject({ id: AUX_EIGHT, type: 'aux', number: '8' });
    });

    // The point that decides each one, so a screen can show it and send somebody there
    it('names the Patchbay point behind each one, in both patches', () => {
        expect(p.options[IN_NINE]).toMatchObject({ pointId: 1, playbackPointId: 11 });
        expect(p.options[AUX_ONE]).toMatchObject({ pointId: 4, playbackPointId: 14 });
        expect(p.options[AUX_SEVEN]).toMatchObject({ pointId: null, playbackPointId: null });
    });

    it('says nothing until the mixer has said which patch is live', () => {
        delete values[SWITCH];
        values['/config/routing/IN/1-8'] = RUN_LOCAL_ONE_EIGHT;
        expect(input(IN_ONE)).toBe(undefined);
    });

    it('follows each run of eight to the Inputs it points at', () => {
        values['/config/routing/IN/1-8'] = RUN_LOCAL_ONE_EIGHT;
        values['/config/routing/IN/9-16'] = RUN_A_ONE_EIGHT;
        values['/config/routing/IN/17-24'] = RUN_CARD_ONE_EIGHT;
        expect(input(IN_ONE)).toBe(LOCAL_ONE);
        expect(input(IN_NINE)).toBe(AES50_A_ONE);
        expect(input(IN_SEVENTEEN)).toBe(CARD_ONE);
        expect(input(IN_TWENTY)).toBe(CARD_FOUR);
    });

    // The two patches are kept side by side, and only the live one decides
    it('reads the playback patch while it is the live one', () => {
        values['/config/routing/IN/1-8'] = RUN_LOCAL_ONE_EIGHT;
        values['/config/routing/PLAY/1-8'] = RUN_CARD_ONE_EIGHT;
        expect(input(IN_ONE)).toBe(LOCAL_ONE);
        values[SWITCH] = 1;
        expect(input(IN_ONE)).toBe(CARD_ONE);
    });

    // A run on the Custom in layer hands each PatchInOut its own choice
    it('follows a Custom in to the single Input it picks', () => {
        values['/config/routing/IN/1-8'] = RUN_CUSTOM_ONE_EIGHT;
        values['/config/userrout/in/01'] = 35;
        expect(input(IN_ONE)).toBe(AES50_A_THREE);
        values['/config/userrout/in/01'] = 161;
        expect(input(IN_ONE)).toBe(AUX_IN_ONE);
        // Off, and the talkback, are not Inputs of ours
        values['/config/userrout/in/01'] = 0;
        expect(input(IN_ONE)).toBe(null);
        values['/config/userrout/in/01'] = 167;
        expect(input(IN_ONE)).toBe(null);
    });

    it('lets the aux run take over the first Aux points and leave the rest on Aux In', () => {
        values['/config/routing/IN/AUX'] = AUX_RUN_AUX_IN;
        expect(input(AUX_ONE)).toBe(AUX_IN_ONE);
        values['/config/routing/IN/AUX'] = AUX_RUN_LOCAL_ONE_FOUR;
        expect(input(AUX_ONE)).toBe(LOCAL_ONE);
        expect(input(AUX_FOUR)).toBe(LOCAL_FOUR);
        expect(input(AUX_FIVE)).toBe(AUX_IN_FIVE);
    });

    it('always has the USB player on Aux 7 and 8', () => {
        delete values[SWITCH];
        expect(input(AUX_SEVEN)).toBe(USB_LEFT);
        expect(input(AUX_EIGHT)).toBe(USB_RIGHT);
    });

    it('answers again when the run behind it moves', () => {
        const heard = [];
        values['/config/routing/IN/9-16'] = RUN_LOCAL_ONE_EIGHT;
        p.input.get(IN_NINE, v => heard.push(v));
        values['/config/routing/IN/9-16'] = RUN_A_ONE_EIGHT;
        listeners['/config/routing/IN/9-16']();
        expect(heard).toEqual([LOCAL_ONE, AES50_A_ONE]);
    });

    // The talkback is not an Input of ours, so `input` cannot tell it from nothing at all
    it('says which talkback microphone a Custom in puts there', () => {
        values['/config/routing/IN/1-8'] = RUN_CUSTOM_ONE_EIGHT;
        values['/config/userrout/in/01'] = 167;
        values['/config/userrout/in/02'] = 168;
        values['/config/userrout/in/03'] = 0;
        values['/config/userrout/in/04'] = 1;
        expect([0, 1, 2, 3].map(id => p.talkback.read(id)))
            .toEqual(['internal', 'external', null, null]);
        expect([0, 1, 2].map(id => input(id))).toEqual([null, null, null]);
    });

    it('answers no talkback where the run is not on the signal layer', () => {
        values['/config/routing/IN/1-8'] = RUN_LOCAL_ONE_EIGHT;
        expect(p.talkback.read(IN_ONE)).toBe(null);
        expect(p.talkback.read(AUX_SEVEN)).toBe(null);
        delete values[SWITCH];
        expect(p.talkback.read(IN_ONE)).toBeUndefined();
    });

    it('hears the talkback come and go on the Custom in behind it', () => {
        const heard = [];
        values['/config/routing/IN/1-8'] = RUN_CUSTOM_ONE_EIGHT;
        values['/config/userrout/in/01'] = 1;
        p.talkback.get(IN_ONE, v => heard.push(v));
        values['/config/userrout/in/01'] = 167;
        listeners['/config/userrout/in/01']();
        expect(heard).toEqual([null, 'internal']);
    });

    it('has no PatchInOut past Aux 8, nor for nothing', () => {
        const asked = (id) => {
            let answer;
            p.input.has(id, (v) => { answer = v; });
            return answer;
        };
        expect(asked(AUX_EIGHT)).toBe(true);
        expect(asked(40)).toBe(false);
        expect(asked(null)).toBe(false);
    });
});
