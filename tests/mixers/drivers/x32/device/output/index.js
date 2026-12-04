import { describe, it, expect, beforeEach } from 'vitest';
import { output } from '@magical-mixing/mixers/drivers/x32/device/output/index.js';
import { patchOutIn } from '@magical-mixing/mixers/drivers/x32/device/patchbay/patchOutIn.js';
import { patchOutInOutputs } from '@magical-mixing/mixers/drivers/x32/device/patchbay/patchOutInOutputs.js';

const values = {};
const sent = [];

const io = {
    read: address => values[address],
    get: (address, onGotten) => { onGotten(values[address]); return () => {}; },
    set: (address, value) => { sent.push([address, value]); },
    model: 'X32',
};

const o = output(io);
const p = patchOutIn(io);
const reach = patchOutInOutputs(io);

const read = id => o.source.read(id);
const optionOf = (id, value) => o.source.options(id).find(x => x.id === value);

// Output ids
const XLR_ONE = 0;
const XLR_FIVE = 4;
const AUX_OUT_ONE = 100;
const AES50_A_NINE = 208;
const CARD_THREE = 402;
const P16_OUT_TWO = 501;
const AES_EBU_ONE = 600;

// The mixer's index for each family of a run, in its own order
const PORT_RUN_OUT_ONE_EIGHT = 20;
const PORT_RUN_LOCAL_ONE_EIGHT = 0;
const OUT_RUN_OUT_FIRST = 20;
const PORT_RUN_CUSTOM_OUT_ONE_EIGHT = 26;

beforeEach(() => {
    Object.keys(values).forEach((k) => { delete values[k]; });
    sent.length = 0;
});

describe('x32 outputs', () => {
    it('lists the connectors the model has, and how each is fed', () => {
        const count = type => o.options.filter(x => x.type === type).length;
        expect(count('xlr')).toBe(16);
        expect(count('analog')).toBe(6);
        expect(count('aes50')).toBe(96);
        expect(count('card')).toBe(32);
        expect(count('ultranet')).toBe(16);
        expect(count('aes')).toBe(2);
        expect(count('rec')).toBe(2);
        expect(o.options.find(x => x.id === XLR_FIVE))
            .toMatchObject({ feed: 'patchbay', pointId: 401, position: 0 });
        expect(o.options.find(x => x.id === AUX_OUT_ONE))
            .toMatchObject({ feed: 'fixed', patchOutInId: 200 });
        expect(o.options.find(x => x.id === AES_EBU_ONE)).toMatchObject({ feed: 'own' });
        expect(output({ ...io, model: 'X32-COMPACT' }).options
            .filter(x => x.type === 'xlr')).toHaveLength(8);
    });

    // The Ultranet port and the rear aux outs carry one PatchOutIn each, always
    it('feeds the fixed Outputs from their own PatchOutIn', () => {
        expect(optionOf(P16_OUT_TWO, read(P16_OUT_TWO))).toMatchObject({ type: 'patchOutIn', patchOutInId: 101 });
        expect(optionOf(AUX_OUT_ONE, read(AUX_OUT_ONE))).toMatchObject({ type: 'patchOutIn', patchOutInId: 200 });
    });

    it('follows an eight wide run to the PatchOutIn or the Input it carries', () => {
        values['/config/routing/AES50A/9-16'] = PORT_RUN_OUT_ONE_EIGHT;
        expect(optionOf(AES50_A_NINE, read(AES50_A_NINE))).toMatchObject({ type: 'patchOutIn', patchOutInId: 0 });
        // An Input sent straight out, with no bus in between
        values['/config/routing/CARD/1-8'] = PORT_RUN_LOCAL_ONE_EIGHT;
        expect(optionOf(CARD_THREE, read(CARD_THREE))).toMatchObject({ type: 'input', inputId: 2 });
    });

    // The rear jacks go four at a time, and a run starting on 5 reads the second quarter
    it('follows a four wide run from where it starts', () => {
        values['/config/routing/OUT/1-4'] = OUT_RUN_OUT_FIRST;
        values['/config/routing/OUT/5-8'] = OUT_RUN_OUT_FIRST;
        expect(optionOf(XLR_ONE, read(XLR_ONE))).toMatchObject({ patchOutInId: 0 });
        expect(optionOf(XLR_FIVE, read(XLR_FIVE))).toMatchObject({ patchOutInId: 4 });
    });

    it('follows a Custom out to what it picks', () => {
        values['/config/routing/AES50A/9-16'] = PORT_RUN_CUSTOM_OUT_ONE_EIGHT;
        values['/config/userrout/out/01'] = 185;
        expect(optionOf(AES50_A_NINE, read(AES50_A_NINE))).toMatchObject({ patchOutInId: 100 });
        values['/config/userrout/out/01'] = 207;
        expect(optionOf(AES50_A_NINE, read(AES50_A_NINE))).toMatchObject({ type: 'bus', busId: 500, side: 'Left' });
        values['/config/userrout/out/01'] = 0;
        expect(optionOf(AES50_A_NINE, read(AES50_A_NINE))).toMatchObject({ type: 'off' });
    });

    it('says nothing until the run has answered', () => {
        expect(read(AES50_A_NINE)).toBe(undefined);
    });

    it('changes AES/EBU itself and leaves patched Outputs to the Patchbay', () => {
        const mainLeft = o.source.options(AES_EBU_ONE).find(x => x.type === 'bus' && x.busId === 200 && x.side === 'Left');
        o.source.set(AES_EBU_ONE, mainLeft.id);
        o.source.set(XLR_ONE, mainLeft.id);
        expect(sent).toEqual([['/outputs/aes/01/src', 1]]);
    });
});

describe('x32 patchOutIn', () => {
    it('lists Out 1–16, P16 1–16 and Aux 1–6', () => {
        expect(p.options).toHaveLength(38);
        expect(p.options.find(x => x.id === 100)).toMatchObject({ type: 'p16', number: '1' });
    });

    it('reads and writes the signal and its tap where the mixer keeps them', () => {
        values['/outputs/main/01/src'] = 4;
        values['/outputs/main/01/pos'] = 8;
        const signal = p.source.options(0).find(x => x.id === p.source.read(0));
        expect(signal).toMatchObject({ type: 'bus', busId: 100 });
        expect(p.tap.read(0)).toBe(10);
        p.source.set(200, signal.id);
        p.tap.set(100, 2);
        expect(sent).toEqual([['/outputs/aux/01/src', 4], ['/outputs/p16/01/pos', 0]]);
    });
});


// The other direction: from a PatchOutIn to every Output the Patchbay takes it to
describe('x32 patchOutIn outputs', () => {
    // Every run and Custom out answered, all pointing at Preamp so nothing reaches by accident
    const everyRunOnPreamp = () => {
        ['1-4', '5-8', '9-12', '13-16'].forEach((r) => { values[`/config/routing/OUT/${r}`] = 0; });
        ['A', 'B'].forEach(port => ['1-8', '9-16', '17-24', '25-32', '33-40', '41-48']
            .forEach((r) => { values[`/config/routing/AES50${port}/${r}`] = 0; }));
        ['1-8', '9-16', '17-24', '25-32'].forEach((r) => { values[`/config/routing/CARD/${r}`] = 0; });
        for (let n = 1; n <= 48; n += 1) values[`/config/userrout/out/${String(n).padStart(2, '0')}`] = 0;
        for (let n = 1; n <= 32; n += 1) values[`/config/userrout/in/${String(n).padStart(2, '0')}`] = 0;
    };

    it('says nothing until every run has answered', () => {
        expect(reach.read(0)).toBe(undefined);
    });

    it('lists the connectors a PatchOutIn reaches, fixed and patched', () => {
        everyRunOnPreamp();
        values['/config/routing/OUT/1-4'] = OUT_RUN_OUT_FIRST;
        values['/config/routing/AES50A/1-8'] = PORT_RUN_OUT_ONE_EIGHT;
        // Out 1 reaches the first XLR and the first AES50 A output
        expect(reach.read(0)).toEqual([XLR_ONE, 200]);
        // P16 2 reaches the second Ultranet output and nothing else
        expect(reach.read(101)).toEqual([P16_OUT_TWO]);
    });
});


describe('x32 output polarity and delay', () => {
    const asked = (feature, id) => {
        let answer;
        feature.has(id, (v) => { answer = v; });
        return answer;
    };

    it('puts polarity on every PatchOutIn and delay on the Outs alone', () => {
        expect(asked(p.polarity, 0)).toBe(true);
        expect(asked(p.polarity, 100)).toBe(true);
        expect(asked(p.polarity, 205)).toBe(true);
        expect(asked(p.delay, 15)).toBe(true);
        expect(asked(p.delay, 100)).toBe(false);
        expect(asked(p.delay.time, 200)).toBe(false);
    });

    it('writes them where the mixer keeps them', () => {
        p.polarity.set(100, true);
        p.delay.on.set(0, true);
        p.delay.time.set(0, 500);
        p.delay.time.set(100, 10);
        expect(sent.map(([address]) => address)).toEqual([
            '/outputs/p16/01/invert',
            '/outputs/main/01/delay/on',
            '/outputs/main/01/delay/time',
        ]);
        expect(p.delay.time.minimum).toBe(0.3);
        expect(p.delay.time.maximum).toBe(500);
    });

    it('inverts AES/EBU and not Rec', () => {
        expect(asked(o.polarity, AES_EBU_ONE)).toBe(true);
        expect(asked(o.polarity, 700)).toBe(false);
        expect(asked(o.polarity, XLR_ONE)).toBe(false);
    });
});


describe('x32 factory signals', () => {
    const named = option => option && `${option.type}:${option.busId}${option.side ? `:${option.side}` : ''}`;

    it('ships Out 1–14 with Mix 1–14 and Out 15–16 with the main', () => {
        expect(named(p.source.defaultOption(0))).toBe('bus:100');
        expect(named(p.source.defaultOption(13))).toBe('bus:113');
        expect(named(p.source.defaultOption(14))).toBe('bus:200:Left');
        expect(named(p.source.defaultOption(15))).toBe('bus:200:Right');
    });

    it('ships the recorder with the main', () => {
        expect(named(o.source.defaultOption(700))).toBe('bus:200:Left');
        expect(named(o.source.defaultOption(701))).toBe('bus:200:Right');
    });

    it('says nothing for P16, Aux and AES/EBU, nor for an Output fed by the Patchbay', () => {
        expect(p.source.defaultOption(100)).toBeUndefined();
        expect(p.source.defaultOption(200)).toBeUndefined();
        expect(o.source.defaultOption(AES_EBU_ONE)).toBeUndefined();
        expect(o.source.defaultOption(XLR_ONE)).toBeUndefined();
    });
});
