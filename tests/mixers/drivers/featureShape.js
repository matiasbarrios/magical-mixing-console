import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { bus as x32Bus } from '@magical-mixing/mixers/drivers/x32/device/bus/index.js';
import { input as x32Input } from '@magical-mixing/mixers/drivers/x32/device/input/index.js';
import { scene as x32Scene } from '@magical-mixing/mixers/drivers/x32/device/scene/index.js';
import { show as x32Show } from '@magical-mixing/mixers/drivers/x32/device/show/index.js';
import { snippet as x32Snippet } from '@magical-mixing/mixers/drivers/x32/device/snippet/index.js';
import { talkback as x32Talkback } from '@magical-mixing/mixers/drivers/x32/device/talkback/index.js';
import { patchbay as x32Patchbay } from '@magical-mixing/mixers/drivers/x32/device/patchbay/index.js';
import { mg as x32Mg } from '@magical-mixing/mixers/drivers/x32/device/mg/index.js';
import { dca as x32Dca } from '@magical-mixing/mixers/drivers/x32/device/dca/index.js';
import { output as x32Output } from '@magical-mixing/mixers/drivers/x32/device/output/index.js';
import { card as x32Card } from '@magical-mixing/mixers/drivers/x32/device/card/index.js';
import { aes50 as x32Aes50 } from '@magical-mixing/mixers/drivers/x32/device/aes50/index.js';
import { automix as x32Automix } from '@magical-mixing/mixers/drivers/x32/device/automix/index.js';
import { configuration as x32Configuration } from '@magical-mixing/mixers/drivers/x32/device/configuration/index.js';
import { fx as x32Fx } from '@magical-mixing/mixers/drivers/x32/device/fx/index.js';
import { bus as xAirBus } from '@magical-mixing/mixers/drivers/xair/device/bus/index.js';
import { input as xAirInput } from '@magical-mixing/mixers/drivers/xair/device/input/index.js';
import { automix as xAirAutomix } from '@magical-mixing/mixers/drivers/xair/device/automix/index.js';
import { configuration as xAirConfiguration } from '@magical-mixing/mixers/drivers/xair/device/configuration/index.js';
import { dca as xAirDca } from '@magical-mixing/mixers/drivers/xair/device/dca/index.js';
import { fx as xAirFx } from '@magical-mixing/mixers/drivers/xair/device/fx/index.js';
import { mg as xAirMg } from '@magical-mixing/mixers/drivers/xair/device/mg/index.js';
import { output as xAirOutput } from '@magical-mixing/mixers/drivers/xair/device/output/index.js';
import { scene as xAirScene } from '@magical-mixing/mixers/drivers/xair/device/scene/index.js';
import { absentFeatures as xAirAbsentFeatures } from '@magical-mixing/mixers/drivers/xair/device/absent.js';

// The app destructures features, so a branch a driver leaves out is a crash on connect, not
// a missing capability. This locks every driver to the published schema.

const definition = JSON.parse(
    readFileSync(join(process.cwd(), 'src/mixers/definition.json'), 'utf8'),
);

const io = model => ({
    read: () => undefined,
    get: () => () => {},
    set: () => {},
    setBatch: () => {},
    subscribe: () => () => {},
    model,
});

const isPlainObject = v => !!v && typeof v === 'object' && !Array.isArray(v);

// Branches the schema writes as a template rather than a literal. `configuration` declares
// the shape any category and any option take, so `categoryId` and `optionId` stand for
// names a driver chooses; comparing them as if they were real keys would fail on every
// driver and pass on none.
const TEMPLATED = ['configuration.categoryId'];

const isTemplated = path => TEMPLATED.some(t => path === t || path.startsWith(`${t}.`));

// The flip side: a driver's real categories are instances of that template, so they are
// not undeclared branches however much they look like it.
const CONFIGURATION_DECLARED = ['has', 'categories', 'options', 'reset'];

const isCategoryInstance = (path) => {
    if (!path.startsWith('configuration.')) return false;
    return !CONFIGURATION_DECLARED.includes(path.split('.')[1]);
};

const paths = (node, prefix = '') => {
    if (!isPlainObject(node)) return [];
    return Object.keys(node).flatMap((key) => {
        const path = prefix ? `${prefix}.${key}` : key;
        if (isTemplated(path)) return [];
        return [path, ...paths(node[key], path)];
    });
};

// Both drivers are checked, each on its own, so a parameter added to the schema has to
// reach both.
const x32Io = { ...io('X32'), send: () => {} };

const x32 = {
    bus: x32Bus(x32Io),
    input: x32Input(x32Io),
    scene: x32Scene(x32Io),
    show: x32Show(x32Io),
    snippet: x32Snippet(x32Io),
    talkback: x32Talkback(x32Io),
    patchbay: x32Patchbay(x32Io),
    mg: x32Mg(x32Io),
    dca: x32Dca(x32Io),
    output: x32Output(x32Io),
    card: x32Card(x32Io),
    aes50: x32Aes50(x32Io),
    automix: x32Automix(x32Io),
    configuration: x32Configuration(x32Io),
    fx: x32Fx(x32Io),
};

// The whole tree, built the way the device builds it: a driver answers only what it was
// written to answer.
const xAirIo = io('X18');

const xAir = {
    automix: xAirAutomix(xAirIo),
    bus: xAirBus(xAirIo),
    configuration: xAirConfiguration(xAirIo),
    dca: xAirDca(xAirIo),
    fx: xAirFx(xAirIo),
    input: xAirInput(xAirIo),
    mg: xAirMg(xAirIo),
    output: xAirOutput(xAirIo),
    scene: xAirScene(xAirIo),
    ...xAirAbsentFeatures(),
};

const features = x32;

const everyConcept = Object.keys(definition.features).filter(c => !c.startsWith('cache'));

describe.each([
    ['x32', x32, ['bus', 'input', 'talkback', 'scene', 'show', 'snippet', 'patchbay', 'mg', 'dca', 'output', 'card', 'aes50', 'configuration']],
    ['xair', xAir, everyConcept],
])('%s answers the published schema', (unused, driver, concepts) => {
    it('has every branch the schema declares', () => {
        const declared = concepts.flatMap(c => paths(definition.features[c], c));
        const present = new Set(concepts.flatMap(c => paths(driver[c], c)));
        expect(declared.filter(p => !present.has(p))).toEqual([]);
    });

    it('answers each leaf with the kind the schema declares', () => {
        const wrong = [];
        const walk = (declared, actual, path) => {
            Object.entries(declared).forEach(([key, type]) => {
                const value = actual?.[key];
                const where = path ? `${path}.${key}` : key;
                if (isTemplated(where)) return;
                if (type && typeof type === 'object') {
                    walk(type, value, where);
                    return;
                }
                const text = String(type).trim();
                if (text.startsWith('[') && !Array.isArray(value)) wrong.push(`${where}: expected array`);
                if (text.startsWith('(') && typeof value !== 'function') wrong.push(`${where}: expected function`);
                if (text === 'number' && typeof value !== 'number') wrong.push(`${where}: expected number`);
            });
        };
        concepts.forEach(c => walk(definition.features[c], driver[c], c));
        expect(wrong).toEqual([]);
    });

    // The other direction. A branch the schema does not declare is one the app will never
    // ask for, so it is either a concept that belongs in the contract or a driver talking
    // to itself. Either way it should not pass quietly.
    it('answers nothing the schema does not declare', () => {
        const declared = new Set(concepts.flatMap(c => paths(definition.features[c], c)));
        const present = concepts.flatMap(c => paths(driver[c], c));
        expect(present.filter(p => !declared.has(p) && !isCategoryInstance(p))).toEqual([]);
    });
});


describe('x32 feature shape', () => {
    it('answers every branch the published schema declares', () => {
        const declared = paths(definition.features).filter(p => !p.startsWith('cache'));
        const present = new Set(paths(features));
        expect(declared.filter(p => !present.has(p))).toEqual([]);
    });

    // Having the branch is not enough: the schema also says what each leaf is, and the app
    // maps over a list where it is told there is a list.
    it('answers each leaf with the kind the schema declares', () => {
        const wrong = [];
        const walk = (declared, actual, path) => {
            Object.entries(declared).forEach(([key, type]) => {
                const value = actual?.[key];
                const where = path ? `${path}.${key}` : key;
                // Cache control is wired at the device, not by a concept
                if (where.startsWith('cache')) return;
                if (isTemplated(where)) return;
                if (type && typeof type === 'object') {
                    walk(type, value, where);
                    return;
                }
                const text = String(type).trim();
                if (text.startsWith('[') && !Array.isArray(value)) wrong.push(`${where}: expected array`);
                if (text.startsWith('(') && typeof value !== 'function') wrong.push(`${where}: expected function`);
                if (text === 'number' && typeof value !== 'number') wrong.push(`${where}: expected number`);
            });
        };
        walk(definition.features, features, '');
        expect(wrong).toEqual([]);
    });

    it('reports has:false on what the desk does not have', () => {
        const seen = [];
        features.bus.equalizer.post.has(0, v => seen.push(v));
        features.mg.name.has(0, v => seen.push(v));
        features.bus.gate.key.has(0, v => seen.push(v));
        expect(seen).toEqual([false, false, false]);
    });
});
