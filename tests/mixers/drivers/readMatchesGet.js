import { describe, it, expect } from 'vitest';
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

// A screen draws read() first and then whatever get() answers. If the two translate the
// same wire value differently, the value jumps, or shows wrong until the desk replies.

const IDS = [0, 1, 7, 100, 106, 200, 201, 300, 400];

// A different wire value per address, so a read and a get pointed at different addresses
// do not agree by accident
const wireFor = (address) => {
    let h = 0;
    [...String(address)].forEach((ch) => { h = (h * 31 + ch.charCodeAt(0)) % 9973; });
    return (h % 97) / 100;
};

const translated = (address, translate, cacheKey) => {
    const wire = wireFor(cacheKey || address);
    return translate ? translate(wire) : wire;
};

const io = model => ({
    read: (address, translate, cacheKey) => (address ? translated(address, translate, cacheKey) : undefined),
    readFresh: (address, translate, cacheKey) => (address ? translated(address, translate, cacheKey) : undefined),
    get: (address, onGotten, translate, cacheKey) => {
        if (address) onGotten(translated(address, translate, cacheKey));
        return () => {};
    },
    set: () => {},
    setBatch: () => {},
    send: () => {},
    subscribe: () => () => {},
    model,
    firmware: '4.06',
});

const same = (a, b) => Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);

const combos = (arity) => {
    if (arity === 0) return [[]];
    return combos(arity - 1).flatMap(c => IDS.map(id => [...c, id]));
};

const compare = (feature, ids) => {
    let readValue;
    let gotten;
    let called = false;
    try {
        readValue = feature.read(...ids);
        const off = feature.get(...ids, (v) => { gotten = v; called = true; });
        if (typeof off === 'function') off();
    } catch {
        return null;
    }
    if (!called || gotten === undefined) return null;
    return same(readValue, gotten) ? true : { read: readValue, get: gotten };
};

const walk = (node, path, found) => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return;
    if (typeof node.read === 'function' && typeof node.get === 'function') {
        found.push({ path, feature: node });
    }
    Object.keys(node).forEach((key) => {
        if (key === 'read' || key === 'get') return;
        walk(node[key], `${path}.${key}`, found);
    });
};

const check = (tree) => {
    const features = [];
    Object.keys(tree).forEach(k => walk(tree[k], k, features));
    const mismatches = [];
    let compared = 0;
    features.forEach(({ path, feature }) => {
        combos(Math.min(feature.read.length, 3)).forEach((ids) => {
            const result = compare(feature, ids);
            if (result === null) return;
            compared += 1;
            if (result !== true) mismatches.push({ path, ids, ...result });
        });
    });
    return { compared, mismatches };
};

const x32Io = io('X32');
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
};

describe.each([
    ['x32', x32],
    ['xair', xAir],
])('%s read matches get', (unused, tree) => {
    it('gives the same value from read and from get, for the same wire value', () => {
        const { compared, mismatches } = check(tree);
        expect(compared).toBeGreaterThan(200);
        expect(mismatches).toEqual([]);
    });
});
