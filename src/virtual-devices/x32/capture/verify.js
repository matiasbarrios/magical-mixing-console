// Checks the X32 driver against a desk that we did not write.
//
// The virtual desk cannot validate the driver: both were built from the same assumptions,
// so they agree even when both are wrong. Pointing this at the emulator, or at real
// hardware, is the first check that can actually fail.
//
// Read only unless --write is given. Without it, every message the driver or this file
// sends goes through readOnly.js, and the checks that need a write are skipped.
// --write saves and loads scenes, switches phantom and leaves channel 1 changed: only for
// the emulator, the virtual desk, or a desk that is yours to reset.
//
// Usage:
//   node ./x32/capture/verify.js                    search the LAN
//   node ./x32/capture/verify.js 127.0.0.1          a desk at that address
//   node ./x32/capture/verify.js 127.0.0.1 --write  and write to it


// Requirements
import dgram from 'dgram';
import {
    oscFromBuffer, oscToBuffer, mixersInitialize, searchNew,
} from '@magical-mixing/mixers';
import { getLANInterfaces, getLocalAddressForIP } from '../../helpers/lan.js';
import {
    udpSocketOpen, udpSocketClose, udpMessageSend, onUDPMessageReceived,
} from '../../helpers/udp.js';
import { doAsync } from '../../helpers/iterator.js';
import { isRead, isReadBuffer, describeBuffer } from './readOnly.js';


// Constants
const PORT = 10023;

const SETTLE_MS = 1500;

const argv = process.argv.slice(2);

const writes = argv.includes('--write');


// Internal
const results = [];

const refused = [];

const skippedWrites = [];


const skipWrite = (what) => {
    skippedWrites.push(what);
    console.log(`  --    ${what}  — needs --write`);
};


const guardedSend = (
    socketId, address, port, message, onError
) => {
    if (!writes && !isReadBuffer(message)) {
        refused.push(describeBuffer(message));
        return;
    }
    udpMessageSend(
        socketId, address, port, message, onError
    );
};

const sleep = ms => new Promise((resolve) => { setTimeout(resolve, ms); });


const check = (name, ok, detail) => {
    results.push({ name, ok, detail });
    console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};


// Some targets answer every address, whatever it is. Checks that rest on silence cannot run
// against those, so say so and move on.
let answersAnything = false;

const checkAbsence = (name, ok, detail) => {
    if (answersAnything) {
        results.push({ name, ok: true, skipped: true, detail });
        console.log(`  --    ${name}  — this desk answers every address, nothing to prove`);
        return;
    }
    check(name, ok, detail);
};


const note = (text) => {
    console.log(`  ..    ${text}`);
};


const near = (a, b, tolerance = 0.2) => typeof a === 'number' && Math.abs(a - b) <= tolerance;


// A raw socket alongside the driver, so an address can be read as the desk actually holds
// it. This is what catches a wrong address: the driver would happily agree with itself.
const rawNew = async () => {
    const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    const inbox = [];
    socket.on('message', (buffer) => {
        try {
            const m = oscFromBuffer(buffer);
            inbox.push({ address: m?.address, args: (m?.args ?? []).map(a => a?.value ?? a) });
        } catch { /* not ours */ }
    });
    await new Promise((resolve) => { socket.bind({ port: 0 }, resolve); });

    const send = (ip, address, args) => {
        if (!writes && !isRead(address, args)) {
            refused.push(`${address} ${JSON.stringify(args.map(a => a.value))}`);
            return false;
        }
        socket.send(oscToBuffer({ address, args }), PORT, ip);
        return true;
    };

    return {
        ask: async (ip, address) => {
            inbox.length = 0;
            send(ip, address, []);
            await sleep(400);
            return inbox.find(m => m.address === address) ?? null;
        },
        // The reply to /node comes back on `node`, without the leading slash.
        askWith: async (ip, address, arg) => {
            inbox.length = 0;
            send(ip, address, [{ type: 'string', value: arg }]);
            await sleep(400);
            return inbox.find(m => m.address === 'node' || m.address === address) ?? null;
        },
        // Commands take several arguments, unlike the rest of the tree where an address
        // holds one value.
        command: async (ip, address, args) => {
            inbox.length = 0;
            const sent = send(ip, address, args.map(a => (typeof a === 'string'
                ? { type: 'string', value: a }
                : { type: 'integer', value: a })));
            if (!sent) return null;
            await sleep(400);
            return inbox.find(m => m.address === address) ?? null;
        },
        close: () => new Promise((resolve) => { socket.close(resolve); }),
    };
};


const readFeature = (feature, id) => new Promise((resolve) => {
    const unlisten = feature.get(id, (v) => {
        resolve(v);
        setTimeout(() => unlisten?.(), 0);
    });
});


// Keeps the subscription open and hands back the latest value, the way a mounted screen
// holds one. Translation happens on the inbound path, so an unsubscribed read sees wire.
const subscribeFeature2 = (feature, id, second) => {
    const held = { value: undefined };
    held.unlisten = feature.get(id, second, (v) => { held.value = v; });
    return held;
};


const subscribeFeature = (feature, id) => {
    const held = { value: undefined };
    held.unlisten = feature.get(id, (v) => { held.value = v; });
    return held;
};


const hasFeature = (feature, id) => new Promise((resolve) => { feature.has(id, resolve); });


const main = async () => {
    const target = argv.find(a => !a.startsWith('-')) ?? null;

    mixersInitialize({
        getLANBroadcastAddress: getLANInterfaces,
        getLocalAddressForIP,
        udpSocketOpen,
        udpSocketClose,
        udpMessageSend: guardedSend,
        onUDPMessageReceived,
    });

    console.log(writes
        ? '\nWriting to the desk: it will not be left as it was'
        : '\nRead only: nothing is sent that could change the desk');

    console.log('\nDiscovery');
    const search = searchNew();
    const found = [];
    search.onUpdate(ds => ds.forEach(d => found.push(d)));

    // With an address, take the manual connect path: it is what the app uses when a desk
    // cannot be reached by broadcast, which is the case on iOS and with the emulator.
    if (target) {
        await search.inIPPort(target, PORT, async () => {}, async () => {});
    } else {
        await search.start();
        await sleep(3000);
        await search.stop();
    }

    let device = null;
    let data = null;
    try {
        data = found.filter(d => (!target || d.ip === target) && d.port === PORT).pop() ?? null;
        device = await search.getFound(target ?? data?.ip, PORT);
    } catch {
        console.log(`\nNo desk answered on port ${PORT}. Is it running?\n`);
        process.exit(1);
    }

    check(`the desk is found ${target ? 'by address' : 'over broadcast'}`, !!data,
        data && `${data.brand} ${data.model}`);
    check('the model resolves', !!data?.model, data?.model);
    check('the name is not the OSC server name', !!data?.name && data.name !== 'osc-server', data?.name);

    await device.connect();
    await sleep(SETTLE_MS);
    const f = device.features;
    const raw = await rawNew();
    const ip = data?.ip ?? target;

    // Ask for something no desk has. A reply means this target answers anything, and the
    // checks that rest on silence cannot be run here.
    answersAnything = (await raw.ask(ip, '/mmc/no/such/parameter')) !== null;
    if (answersAnything) {
        console.log('\nThis desk replies to any address, so absence cannot be shown on it');
    }

    console.log('\nTransport');
    const xinfo = await raw.ask(ip, '/xinfo');
    const info = await raw.ask(ip, '/info');
    check('/xinfo answers with four values', xinfo?.args?.length === 4, JSON.stringify(xinfo?.args));
    check('/info answers with four values', info?.args?.length === 4, JSON.stringify(info?.args));
    const looksLikeIp = v => typeof v === 'string' && /^(\d{1,3}\.){3}\d{1,3}$/.test(v);
    check('/xinfo leads with the address and /info does not',
        looksLikeIp(xinfo?.args?.[0]) && !looksLikeIp(info?.args?.[0]),
        `info[0]=${info?.args?.[0]} xinfo[0]=${xinfo?.args?.[0]}`);
    const node = await raw.askWith(ip, '/node', 'ch/01/mix');
    check('/node answers for a documented node path', node !== null,
        node ? JSON.stringify(node.args[0]).slice(0, 70) : 'no reply');

    console.log('\nBus inventory');
    const byType = t => f.bus.options.filter(o => o.type === t).length;
    check('32 channels', byType('channel') === 32, `${byType('channel')}`);
    check('8 aux inputs', byType('auxin') === 8, `${byType('auxin')}`);
    check('8 Effect buses', byType('effect') === 8, `${byType('effect')}`);
    check('16 secondary buses', byType('secondary') === 16, `${byType('secondary')}`);
    check('6 matrices', byType('matrix') === 6, `${byType('matrix')}`);
    check('2 mains', byType('main') === 2, `${byType('main')}`);

    console.log('\nNames and levels');
    const idOf = (type, number) => f.bus.options.find(o => o.type === type && o.number === number)?.id;
    const chOne = idOf('channel', '1');
    const mtxOne = idOf('matrix', '1');
    const mainSt = f.bus.options.find(o => o.type === 'main' && o.stereo)?.id;
    const mainMono = f.bus.options.find(o => o.type === 'main' && !o.stereo)?.id;
    const monitor = f.bus.options.find(o => o.type === 'monitor')?.id;
    const busOne = idOf('secondary', '1');
    const busTwo = idOf('secondary', '2');
    const fxLast = idOf('effect', '4R');

    await doAsync([
        ['channel 1', chOne, '/ch/01'],
        ['secondary bus 1', idOf('secondary', '1'), '/bus/01'],
        ['matrix 1', mtxOne, '/mtx/01'],
        ['main stereo', mainSt, '/main/st'],
        ['main mono', mainMono, '/main/m'],
        ['Effect bus 4R', fxLast, '/fxrtn/08'],
    ], async ([label, id, root]) => {
        const viaDriver = await readFeature(f.bus.name, id);
        const viaRaw = await raw.ask(ip, `${root}/config/name`);
        check(`${label} name matches the desk`, viaRaw !== null && viaDriver === viaRaw.args[0],
            `driver="${viaDriver}" desk="${viaRaw?.args?.[0]}"`);
    });

    if (writes) {
        const originalLevel = await readFeature(f.bus.level, chOne);
        f.bus.level.set(chOne, -12.5);
        await sleep(800);
        const wire = await raw.ask(ip, '/ch/01/mix/fader');
        check('a level written in dB lands on the desk as the right float',
            near(wire?.args?.[0], 0.46875, 0.01), `-12.5dB -> ${wire?.args?.[0]}`);
        const levelBack = await readFeature(f.bus.level, chOne);
        check('and reads back in dB', near(levelBack, -12.5), `${levelBack}`);
        f.bus.level.set(chOne, originalLevel);
    } else {
        skipWrite('a level, written and read back');
    }

    console.log('\nMute');
    if (writes) {
        const wasMuted = await readFeature(f.bus.mute, chOne);
        f.bus.mute.set(chOne, true);
        await sleep(800);
        const on = await raw.ask(ip, '/ch/01/mix/on');
        check('muted means the desk holds mix/on at 0', on?.args?.[0] === 0, `mix/on=${on?.args?.[0]}`);
        f.bus.mute.set(chOne, wasMuted);
    } else {
        skipWrite('mute, written and read back');
    }

    console.log('\nSolo numbering');
    // The bug this file exists for: the totals add up whatever the group order is, so only
    // the desk can say which switch a bus really owns.
    if (writes) {
        await doAsync([
            ['matrix 1', mtxOne, 65],
            ['main stereo', mainSt, 71],
            ['main mono', mainMono, 72],
            ['channel 1', chOne, 1],
            ['Effect bus 4R', fxLast, 48],
        ], async ([label, id, expected]) => {
            // Solo is reached the way the app reaches it: a send into the monitor bus
            f.bus.to.on.set(id, monitor, true);
            await sleep(700);
            const sw = await raw.ask(ip, `/-stat/solosw/${expected.toString().padStart(2, '0')}`);
            check(`${label} solos switch ${expected}`, sw?.args?.[0] === 1, `solosw/${expected}=${sw?.args?.[0]}`);
            f.bus.to.on.set(id, monitor, false);
            await sleep(300);
        });
    } else {
        skipWrite('solo numbering, which needs a send switched on');
    }

    console.log('\nHeadamps');
    const inOne = f.input.options.find(o => o.type === 'preamp')?.id;
    const auxOne = f.input.options.find(o => o.type === 'auxin')?.id;
    const gainMin = f.input.gain.minimum(inOne);
    const gainMax = f.input.gain.maximum(inOne);
    check('gain range is -12 to 60', gainMin === -12 && gainMax === 60, `${gainMin}..${gainMax}`);
    if (writes) {
        const heldGain = subscribeFeature(f.input.gain, inOne);
        await sleep(600);
        f.input.gain.set(inOne, 24);
        await sleep(800);
        const g = await raw.ask(ip, '/headamp/000/gain');
        check('headamp 000 is padded to three digits and takes the gain',
            near(g?.args?.[0], 0.5, 0.02), `24dB -> ${g?.args?.[0]}`);
        check('and a subscribed reader sees dB', near(heldGain.value, 24, 0.6), `${heldGain.value}`);
        heldGain.unlisten?.();
        f.input.phantom.set(inOne, true);
        await sleep(600);
        const ph = await raw.ask(ip, '/headamp/000/phantom');
        check('phantom lands on the desk', ph?.args?.[0] === 1, `phantom=${ph?.args?.[0]}`);
        f.input.phantom.set(inOne, false);
    } else {
        skipWrite('gain and phantom, written and read back');
    }
    const auxHasGain = await hasFeature(f.input.gain, auxOne);
    check('aux inputs report no headamp gain', auxHasGain === false, `has=${auxHasGain}`);

    console.log('\nGate');
    const gateOnChannel = await hasFeature(f.bus.gate, chOne);
    const gateOnBus = await hasFeature(f.bus.gate, idOf('secondary', '1'));
    check('only channels carry a gate', gateOnChannel === true && gateOnBus === false,
        `channel=${gateOnChannel} bus=${gateOnBus}`);
    if (writes) {
        const heldThreshold = subscribeFeature(f.bus.gate.threshold, chOne);
        await sleep(600);
        f.bus.gate.threshold.set(chOne, -40);
        f.bus.gate.on.set(chOne, true);
        await sleep(800);
        const thr = await raw.ask(ip, '/ch/01/gate/thr');
        const gateOn = await raw.ask(ip, '/ch/01/gate/on');
        check('a threshold in dB lands as the right float', near(thr?.args?.[0], 0.5, 0.01),
            `-40dB -> ${thr?.args?.[0]}`);
        check('and a subscribed reader sees dB', near(heldThreshold.value, -40, 0.5), `${heldThreshold.value}`);
        check('the gate switch is not inverted', gateOn?.args?.[0] === 1, `on=${gateOn?.args?.[0]}`);
        heldThreshold.unlisten?.();
    } else {
        skipWrite('the gate, written and read back');
    }

    console.log('\nCompressor');
    const compOnBus = await hasFeature(f.bus.compressor, idOf('secondary', '1'));
    const compOnAux = await hasFeature(f.bus.compressor, f.bus.options.find(o => o.type === 'auxin')?.id);
    check('secondary buses have a compressor and aux inputs do not', compOnBus === true && compOnAux === false,
        `bus=${compOnBus} aux=${compOnAux}`);
    if (writes) {
        const heldRatio = subscribeFeature(f.bus.compressor.ratio, chOne);
        await sleep(600);
        f.bus.compressor.ratio.set(chOne, 9);
        f.bus.compressor.gain.set(chOne, 12);
        await sleep(800);
        const ratio = await raw.ask(ip, '/ch/01/dyn/ratio');
        const mgain = await raw.ask(ip, '/ch/01/dyn/mgain');
        check('the ratio is an index, not a scaled float', ratio?.args?.[0] === 9, `ratio=${ratio?.args?.[0]}`);
        check('makeup gain scales over 0 to 24 dB', near(mgain?.args?.[0], 0.5, 0.01), `12dB -> ${mgain?.args?.[0]}`);
        check('and a subscribed reader sees the ratio index', heldRatio.value === 9, `${heldRatio.value}`);
        heldRatio.unlisten?.();
    } else {
        skipWrite('the compressor, written and read back');
    }

    console.log('\nEqualizer');
    const bandsOnChannel = f.bus.equalizer.parametric.options(chOne).length;
    const bandsOnBus = f.bus.equalizer.parametric.options(idOf('secondary', '1')).length;
    // The channel's four are joined by its low cut, which the screens show as a band
    check('four bands and the low cut on a channel, six on a secondary bus',
        bandsOnChannel === 5 && bandsOnBus === 6, `channel=${bandsOnChannel} bus=${bandsOnBus}`);
    // Ids are ours and start at zero; on a channel the low cut takes it
    const firstBand = f.bus.equalizer.parametric.options(chOne)[0];
    check('band ids start at zero, with the low cut', firstBand?.id === 0
        && f.bus.equalizer.parametric.isLowCut(chOne, 0), `first id=${firstBand?.id}`);
    const noFifth = await raw.ask(ip, '/ch/01/eq/5/g');
    const sixth = await raw.ask(ip, '/bus/01/eq/6/g');
    checkAbsence('the desk agrees: no fifth band on a channel, a sixth on a bus',
        noFifth === null && sixth !== null, `ch5=${noFifth ? 'answers' : 'silent'}`);
    // Band 1 is the desk's first; band 0 is the low cut and has no Q
    if (writes) {
        const heldQ = subscribeFeature2(f.bus.equalizer.parametric.q, chOne, 1);
        await sleep(600);
        f.bus.equalizer.parametric.q.set(chOne, 1, 10);
        f.bus.equalizer.parametric.gain.set(chOne, 1, 15);
        await sleep(800);
        const bandQ = await raw.ask(ip, '/ch/01/eq/1/q');
        const bandGain = await raw.ask(ip, '/ch/01/eq/1/g');
        check('the widest Q sits at the bottom of the wire range', near(bandQ?.args?.[0], 0, 0.01),
            `Q 10 -> ${bandQ?.args?.[0]}`);
        check('gain reaches the top of its range', near(bandGain?.args?.[0], 1, 0.01),
            `+15dB -> ${bandGain?.args?.[0]}`);
        check('and a subscribed reader sees Q the right way up', near(heldQ.value, 10, 0.1), `${heldQ.value}`);
        heldQ.unlisten?.();
    } else {
        skipWrite('an EQ band, written and read back');
    }

    console.log('\nInsert');
    const insertOnBus = await hasFeature(f.bus.insert, idOf('secondary', '1'));
    const insertOnAux = await hasFeature(f.bus.insert, f.bus.options.find(o => o.type === 'auxin')?.id);
    check('the insert reaches the same buses as the compressor',
        insertOnBus === true && insertOnAux === false, `bus=${insertOnBus} aux=${insertOnAux}`);
    if (writes) {
        const heldSelection = subscribeFeature(f.bus.insert.fx, chOne);
        await sleep(600);
        f.bus.insert.fx.set(chOne, 17);
        f.bus.insert.on.set(chOne, true);
        await sleep(800);
        const sel = await raw.ask(ip, '/ch/01/insert/sel');
        const insertOn = await raw.ask(ip, '/ch/01/insert/on');
        check('the selection is an index, not a scaled float', sel?.args?.[0] === 17, `sel=${sel?.args?.[0]}`);
        check('the insert switch is not inverted', insertOn?.args?.[0] === 1, `on=${insertOn?.args?.[0]}`);
        check('and a subscribed reader sees the selection', heldSelection.value === 17, `${heldSelection.value}`);
        heldSelection.unlisten?.();
        f.bus.compressor.position.set(chOne, 1);
        f.bus.insert.position.set(chOne, 1);
        await sleep(800);
        const dynPos = await raw.ask(ip, '/ch/01/dyn/pos');
        const insPos = await raw.ask(ip, '/ch/01/insert/pos');
        check('the desk takes an insertion point the X Air desks lack',
            dynPos?.args?.[0] === 1 && insPos?.args?.[0] === 1,
            `dyn=${dynPos?.args?.[0]} insert=${insPos?.args?.[0]}`);
    } else {
        skipWrite('the insert, written and read back');
    }

    console.log('\nScenes');
    check('a hundred scene slots, numbered from zero', f.scene.options.length === 100
        && f.scene.options[0].number === '0', `${f.scene.options.length}`);

    const sceneSeven = 7;
    const sceneName = await raw.ask(ip, '/-show/showfile/scene/000/name');
    check('the desk answers a scene slot by its three digit number', sceneName !== null,
        `scene 000 name=${JSON.stringify(sceneName?.args?.[0])}`);

    // The desk stores what a scene must not touch, and the app asks what it does. Reading
    // one as the other is the inversion worth checking against something we did not write.
    const safesWire = await raw.ask(ip, '/-show/showfile/scene/004/safes');
    const inScope = await new Promise((resolve) => {
        const unlisten = f.scene.scope.on.get(4, 0, (v) => {
            resolve(v);
            setTimeout(() => unlisten?.(), 0);
        });
    });
    const talkbackSafe = (Number(safesWire?.args?.[0]) & 2) === 2;
    check('a safe reads as out of scope', inScope === !talkbackSafe,
        `safes=${safesWire?.args?.[0]} talkback in scope=${inScope}`);

    if (writes) {
        // Saving is a whole command, not a write to an address
        f.scene.save(sceneSeven, 'Verify');
        await sleep(900);
        const savedName = await raw.ask(ip, '/-show/showfile/scene/007/name');
        check('saving a scene names the slot',
            savedName?.args?.[0] === 'Verify', `${JSON.stringify(savedName?.args?.[0])}`);

        f.scene.load(sceneSeven);
        await sleep(800);
        const went = await raw.ask(ip, '/-action/goscene');
        check('going to a scene uses the desk\'s own go', went !== null,
            `goscene=${went?.args?.[0]}`);
    } else {
        skipWrite('saving scene 7 and loading it');
    }

    console.log('\nSnippets');
    check('the show names itself', (await raw.ask(ip, '/-show/showfile/show/name')) !== null,
        `name=${JSON.stringify((await raw.ask(ip, '/-show/showfile/show/name'))?.args?.[0])}`);
    check('a hundred snippet slots', f.snippet.options.length === 100,
        `${f.snippet.options.length}`);

    // Four maps, and each switch has to reach the one that holds it. Getting the table
    // wrong would write a channel into the map that holds the buses.
    const snippetScopes = f.snippet.scope.options(3);
    check('a hundred and five switches over four maps', snippetScopes.length === 105,
        `${snippetScopes.length}`);

    if (writes) {
        const channelOne = snippetScopes.find(o => o.type === 'channel' && o.number === '1');
        const mixOne = snippetScopes.find(o => o.type === 'secondary' && o.number === '1');
        f.snippet.save(3, 'Verify');
        await sleep(600);
        f.snippet.scope.on.set(3, channelOne.id, true);
        f.snippet.scope.on.set(3, mixOne.id, true);
        await sleep(900);
        const channelsMap = await raw.ask(ip, '/-show/showfile/snippet/003/channels');
        const busesMap = await raw.ask(ip, '/-show/showfile/snippet/003/auxbuses');
        check('a channel lands in the channel map and a bus in the bus one',
            (Number(channelsMap?.args?.[0]) & 1) === 1
            && (Number(busesMap?.args?.[0]) & (1 << 16)) !== 0,
            `channels=${channelsMap?.args?.[0]} auxbuses=${busesMap?.args?.[0]}`);

        // A scene's safes invert and a snippet's maps do not. Same desk, opposite meaning.
        const snippetInScope = await new Promise((resolve) => {
            const unlisten = f.snippet.scope.on.get(3, channelOne.id, (v) => {
                resolve(v);
                setTimeout(() => unlisten?.(), 0);
            });
        });
        check('a set bit reads as in scope, the opposite of a scene safe',
            snippetInScope === true, `${snippetInScope}`);

        f.snippet.erase(3);
    } else {
        skipWrite('a snippet saved, scoped and erased');
    }

    console.log('\nRecall scope');
    // One set of safes for every recall, over ten bitmaps the desk reports under one node:
    // that is what says the table has the right number of maps.
    const showScopes = f.show.scope.options;
    check('a hundred and twenty four switches over ten maps',
        showScopes.length === 124
        && new Set(showScopes.map(o => o.field)).size === 10, `${showScopes.length}`);

    const safeMaps = [
        'inputs', 'mxsends', 'mxbuses', 'console',
        'chan16', 'chan32', 'return', 'buses', 'lrmtxdca', 'effects',
    ];
    const unanswered = [];
    await doAsync(safeMaps, async (field) => {
        const answer = await raw.ask(ip, `/-show/showfile/show/${field}`);
        if (answer === null) unanswered.push(field);
    });
    check('the desk answers every one of the ten safe bitmaps',
        unanswered.length === 0, unanswered.join(' ') || 'all ten');

    if (writes) {
        // Channel seventeen opens the second map. Read from the first, it would name channel
        // one, and the desk would protect the wrong bus.
        const firstMap = await raw.ask(ip, '/-show/showfile/show/chan16');
        const channelSeventeen = showScopes.find(o => o.type === 'channel' && o.number === '17');
        f.show.scope.on.set(channelSeventeen.id, false);
        await sleep(900);
        const secondMapAfter = await raw.ask(ip, '/-show/showfile/show/chan32');
        const firstMapAfter = await raw.ask(ip, '/-show/showfile/show/chan16');
        check('channel seventeen is the first bit of the second channel map',
            (Number(secondMapAfter?.args?.[0]) & 1) === 1
            && Number(firstMapAfter?.args?.[0]) === Number(firstMap?.args?.[0]),
            `chan32=${secondMapAfter?.args?.[0]} chan16=${firstMapAfter?.args?.[0]}`);

        // These are safes, so the desk holds the opposite of what the app asks for. The same
        // inversion as a scene's own safes, read here against a desk we did not write.
        const seventeenInScope = await readFeature(f.show.scope.on, channelSeventeen.id);
        check('a set show safe reads as out of scope',
            seventeenInScope === false, `${seventeenInScope}`);

        f.show.scope.on.set(channelSeventeen.id, true);
        await sleep(600);
    } else {
        skipWrite('a show safe, written and read back');
    }

    console.log('\nRunning order');
    const CUE = 50;
    const cueSlot = '/-show/showfile/cue/050';
    check('a hundred cue slots', f.show.cue.options.length === 100,
        `${f.show.cue.options.length}`);

    if (writes) {
        // The three parts go to the desk as one integer. A packing that is off puts the cue
        // somewhere else in the show, which is the one thing a running order cannot do.
        f.show.cue.order.set(CUE, '103.2.7');
        await sleep(900);
        const numbWire = await raw.ask(ip, `${cueSlot}/numb`);
        check('a cue number is packed into one integer',
            Number(numbWire?.args?.[0]) === 10327, `numb=${numbWire?.args?.[0]}`);

        const numberBack = await readFeature(f.show.cue.order, CUE);
        check('and comes back in three parts', numberBack === '103.2.7', `${numberBack}`);

        // No hasdata here the way a scene has one, so the number is what says the slot is
        // taken. What a desk's own screen makes of a slot we filled is a question for a desk.
        const takenAfter = await readFeature(f.show.cue.active, CUE);
        check('a slot with a number holds a cue', takenAfter === true, `${takenAfter}`);

        f.show.cue.scene.set(CUE, 2);
        f.show.cue.snippet.set(CUE, null);
        await sleep(900);
        const sceneWire = await raw.ask(ip, `${cueSlot}/scene`);
        const snippetWire = await raw.ask(ip, `${cueSlot}/bit`);
        check('a cue points at a scene by index and at no snippet with minus one',
            Number(sceneWire?.args?.[0]) === 2 && Number(snippetWire?.args?.[0]) === -1,
            `scene=${sceneWire?.args?.[0]} bit=${snippetWire?.args?.[0]}`);

        const sceneBack = await readFeature(f.show.cue.scene, CUE);
        const snippetBack = await readFeature(f.show.cue.snippet, CUE);
        check('and reads back as our id, with nothing as nothing',
            sceneBack === 2 && snippetBack === null, `scene=${sceneBack} snippet=${snippetBack}`);

        f.show.cue.erase(CUE);
        await sleep(900);
        const numbErased = await raw.ask(ip, `${cueSlot}/numb`);
        const takenErased = await readFeature(f.show.cue.active, CUE);
        check('blanking the number empties the slot',
            Number(numbErased?.args?.[0]) === 0 && takenErased === false,
            `numb=${numbErased?.args?.[0]} taken=${takenErased}`);

        // Only a real desk can settle these, so they are reported, not checked.
        const added = await raw.command(ip, '/add', ['cue', 9900, 'Verify']);
        const addedSlot = await raw.ask(ip, '/-show/showfile/cue/099/numb');
        note(`the desk's own /add answers ${JSON.stringify(added?.args)} and slot 099 reads `
            + `${addedSlot?.args?.[0]} — on a desk, see whether /add is needed at all`);
    } else {
        skipWrite('a cue written, read back and blanked, and /add');
    }
    const showControl = await raw.ask(ip, '/-prefs/show_control');
    const prepos = await raw.ask(ip, '/-show/prepos/current');
    note(answersAnything
        ? 'where the desk is parked: this desk answers every address, so what show_control '
          + 'and prepos/current say here means nothing'
        : `where the desk is parked: show_control=${showControl?.args?.[0] ?? 'no answer'} `
          + `current=${prepos?.args?.[0] ?? 'no answer'} — the document numbers current from one`);

    console.log('\nBus source');
    // A channel picks a Source: off, a PatchInOut, an FX output or a bus. Which Input sits
    // behind a PatchInOut is the Patchbay's business, checked further down.
    const sourceOptions = f.bus.source.id.options(chOne);
    check('a channel is fed by off, a PatchInOut, an FX output or a bus',
        sourceOptions.length === 65 && sourceOptions[0].type === 'off',
        `${sourceOptions.length}`);
    check('a secondary bus is fed by what is sent to it, so it has no source',
        f.bus.source.id.options(busOne).length === 0
        && (await hasFeature(f.bus.source, busOne)) === false,
        `${f.bus.source.id.options(busOne).length}`);

    // Aux 1, which the mixer indexes 33 in its source list
    const auxInput = sourceOptions.find(o => o.type === 'patchInOut' && o.patchInOutId === 32);
    const AUX_ONE_DESK = 33;
    const localInput = sourceOptions[1];
    const trimAsked = (busId, inputId) => new Promise((resolve) => {
        f.bus.source.trim.has(busId, inputId, resolve);
    });
    if (writes) {
        const heldSource = subscribeFeature(f.bus.source.id, chOne);
        await sleep(500);
        f.bus.source.id.set(chOne, auxInput.id);
        await sleep(900);
        const sourceWire = await raw.ask(ip, '/ch/01/config/source');
        check('the source is written as the desk indexes it, not as our id',
            sourceWire?.args?.[0] === AUX_ONE_DESK,
            `input ${auxInput.id} -> ${sourceWire?.args?.[0]}`);
        check('and a subscribed reader sees our id back',
            heldSource.value === auxInput.id, `${heldSource.value}`);
        heldSource.unlisten?.();

        f.bus.source.id.set(chOne, sourceOptions[1].id);
        await sleep(800);
        const backToOne = await raw.ask(ip, '/ch/01/config/source');
        check('and back to the first input', backToOne?.args?.[0] === 1,
            `${backToOne?.args?.[0]}`);

        // The trim depends on what feeds the bus, so it is asked twice, with the bus moved in
        // between: the desk reports the preamp itself.
        f.bus.source.id.set(chOne, localInput.id);
        await sleep(900);
        const trimOnLocal = await trimAsked(chOne, localInput.id);
        f.bus.source.id.set(chOne, auxInput.id);
        await sleep(900);
        const trimOnAux = await trimAsked(chOne, auxInput.id);
        check('a trim only where there is no headamp to turn',
            trimOnLocal === false && trimOnAux === true,
            `local=${trimOnLocal} aux=${trimOnAux}`);
        f.bus.source.id.set(chOne, localInput.id);
        await sleep(900);
    } else {
        skipWrite('the source, written and read back');
    }

    // Which preamp is in the path is the desk's own answer, one slot per channel and then
    // one per aux in. Forty of them, and the first address past the last is where the run
    // has to stop.
    const haAt = n => raw.ask(ip, `/-ha/${String(n).padStart(2, '0')}/index`);
    const haFirst = await haAt(0);
    const haLastChannel = await haAt(31);
    const haLastAux = await haAt(39);
    const haPastEnd = await haAt(40);
    check('the desk reports a preamp for each of the forty buses that can have one',
        haFirst !== null && haLastChannel !== null && haLastAux !== null,
        `0=${haFirst?.args?.[0]} 31=${haLastChannel?.args?.[0]} 39=${haLastAux?.args?.[0]}`);
    checkAbsence('and stops at forty', haPastEnd === null,
        `40=${haPastEnd?.args?.[0]}`);

    if (writes) {
        // And it follows the wiring: a run pointed at the card leaves no preamp in the path.
        // Only a desk can answer this; ours is told what to report.
        const runOfChannelOne = f.patchbay.options
            .find(o => o.type === 'input' && o.number === '1-8' && !o.playback)?.id;
        const cardRun = f.patchbay.source.options(runOfChannelOne)
            .find(o => o.name === 'Card 1-8')?.id;
        const haBefore = (await haAt(0))?.args?.[0];
        const heldCardRun = subscribeFeature(f.patchbay.source, runOfChannelOne);
        await sleep(500);
        const runBefore = heldCardRun.value;
        f.patchbay.source.set(runOfChannelOne, cardRun);
        await sleep(1200);
        const haOnCard = (await haAt(0))?.args?.[0];
        if (haOnCard === haBefore) {
            note('this desk reports the same preamp whichever way its runs are pointed,');
            note('so what it reports cannot be checked here');
        } else {
            check('a run pointed at the card leaves no preamp in the path',
                haOnCard === -1, `on the card -> ${haOnCard}`);
            const trimOnCard = await trimAsked(chOne, localInput.id);
            check('and the bus gets a trim in place of the gain it cannot reach',
                trimOnCard === true, `${trimOnCard}`);
        }
        // Whatever the mixer reports, the Patchbay itself says In 1 now carries Card 1
        const CARD_ONE = 400;
        const heldInOne = subscribeFeature(f.patchbay.patchInOut.input, 0);
        await sleep(800);
        check('the PatchInOut follows its run to the card', heldInOne.value === CARD_ONE,
            `In 1 -> ${heldInOne.value}`);
        heldInOne.unlisten?.();
        if (runBefore !== undefined) f.patchbay.source.set(runOfChannelOne, runBefore);
        await sleep(500);
        heldCardRun.unlisten?.();

        f.bus.source.trim.set(chOne, auxInput.id, 9);
        await sleep(800);
        const trimWire = await raw.ask(ip, '/ch/01/preamp/trim');
        check('the trim is kept under the bus and spans eighteen dB either way',
            near(trimWire?.args?.[0], 0.75, 0.02), `9dB -> ${trimWire?.args?.[0]}`);
        f.bus.source.trim.set(chOne, auxInput.id, 0);
    } else {
        skipWrite('the headamp following its run to the card, and the trim');
    }

    console.log('\nPatchbay');
    // One point per run, plus the layer patched one at a time. Each address is asked of the
    // desk, since a point it lacks would read as settled on anything that answers.
    const points = f.patchbay.options;
    check('every point the driver patches, at both grains', points.length === 110,
        `${points.length}`);

    const pointOf = (type, number, playback = false) => points
        .find(o => o.type === type && o.number === number && o.playback === playback)?.id;
    const sourceNamed = (pointId, name) => f.patchbay.source.options(pointId)
        .find(o => o.name === name)?.id;

    // The names the desk prints for its own values: reading the node back after a write
    // ties our label to the desk's.
    //
    // Not every desk speaks /node — ours does not — so those checks only run where it
    // answers.
    const nodeWords = async (path) => {
        const line = (await raw.askWith(ip, '/node', path))?.args?.[0];
        return typeof line === 'string' && line.includes('/') ? line.trim().split(/\s+/).slice(1) : null;
    };

    const firstRun = pointOf('input', '1-8');
    if (writes) {
        const heldRun = subscribeFeature(f.patchbay.source, firstRun);
        await sleep(500);
        const wasRun = heldRun.value;
        f.patchbay.source.set(firstRun, sourceNamed(firstRun, 'AES A 1-8'));
        await sleep(900);
        const runWire = await raw.ask(ip, '/config/routing/IN/1-8');
        check('a run is written as the desk indexes it, not as our id',
            runWire?.args?.[0] === 4, `-> ${runWire?.args?.[0]}`);
        check('and a subscribed reader sees our id back',
            heldRun.value === sourceNamed(firstRun, 'AES A 1-8'), `${heldRun.value}`);
        const inWords = await nodeWords('config/routing/IN');
        if (inWords) {
            check('the desk names that value the first eight of its own port A',
                inWords[0] === 'A1-8', `${inWords[0]}`);
            check('and the input node carries four runs and the aux one', inWords.length === 5,
                inWords.join(' '));
        } else {
            note('this desk does not speak /node, so it cannot name its own values');
        }
        if (wasRun !== undefined) f.patchbay.source.set(firstRun, wasRun);
        heldRun.unlisten?.();
    } else {
        skipWrite('a run, written and read back');
    }

    // The rear jacks alternate between two lists, so the same index means a different
    // quarter every other run. Both runs are written, to a family the desk is not already
    // carrying, so what comes back names what we wrote.
    const jackOne = pointOf('xlr', '1-4');
    const jackTwo = pointOf('xlr', '5-8');
    check('the two jack lists do not offer the same quarter',
        f.patchbay.source.options(jackOne)[0].name !== f.patchbay.source.options(jackTwo)[0].name,
        `${f.patchbay.source.options(jackOne)[0].name} / ${f.patchbay.source.options(jackTwo)[0].name}`);
    if (writes) {
        const heldJackOne = subscribeFeature(f.patchbay.source, jackOne);
        const heldJackTwo = subscribeFeature(f.patchbay.source, jackTwo);
        await sleep(500);
        const wasJackOne = heldJackOne.value;
        const wasJackTwo = heldJackTwo.value;
        f.patchbay.source.set(jackOne, sourceNamed(jackOne, 'P16 9-12'));
        f.patchbay.source.set(jackTwo, sourceNamed(jackTwo, 'P16 13-16'));
        await sleep(900);
        const outWords = await nodeWords('config/routing/OUT');
        if (outWords) {
            check('each jack run reaches the quarter its own list offers',
                outWords.includes('P169-12') && outWords.includes('P1613-16'),
                outWords.join(' '));
        }
        if (wasJackOne !== undefined) f.patchbay.source.set(jackOne, wasJackOne);
        if (wasJackTwo !== undefined) f.patchbay.source.set(jackTwo, wasJackTwo);
        heldJackOne.unlisten?.();
        heldJackTwo.unlisten?.();
    } else {
        skipWrite('the two jack runs, written and read back');
    }

    // The signal layer, where a point carries one connector and can carry none
    const signalIn = points.find(o => o.type === 'custom' && o.direction === 'in');
    const signalOut = points.filter(o => o.type === 'custom' && o.direction === 'out').pop();
    check('the outgoing half reaches further than the incoming one',
        f.patchbay.source.options(signalOut.id).length
        > f.patchbay.source.options(signalIn.id).length,
        `${f.patchbay.source.options(signalIn.id).length} in, `
        + `${f.patchbay.source.options(signalOut.id).length} out`);
    check('and only a point of that layer may carry nothing',
        f.patchbay.source.options(signalIn.id)[0].name === 'Off'
        && !f.patchbay.source.options(firstRun).some(o => o.name === 'Off'),
        `${f.patchbay.source.options(signalIn.id)[0].name}`);
    if (writes) {
        const heldSignal = subscribeFeature(f.patchbay.source, signalIn.id);
        await sleep(500);
        const wasSignal = heldSignal.value;
        f.patchbay.source.set(signalIn.id, sourceNamed(signalIn.id, 'AES A 1'));
        await sleep(900);
        const signalWire = await raw.ask(ip, '/config/userrout/in/01');
        check('a point of the signal layer counts single connectors',
            signalWire?.args?.[0] === 33, `-> ${signalWire?.args?.[0]}`);
        if (wasSignal !== undefined) f.patchbay.source.set(signalIn.id, wasSignal);
        heldSignal.unlisten?.();
    } else {
        skipWrite('a point of the signal layer, written and read back');
    }

    // An answer proves the desk has the point; a driver reaching for an address nobody
    // answers is what this catches on real hardware.
    // Every run, and both ends of each custom layer: the custom addresses follow one
    // pattern, so the first and the last prove it.
    const custom = direction => points.filter(o => o.type === 'custom' && o.direction === direction);
    const swept = [
        ...points.filter(o => o.type !== 'custom'),
        ...[custom('in'), custom('out')].flatMap(list => [list[0], list[list.length - 1]]),
    ];
    const silentPoints = [];
    await doAsync(swept, async (point) => {
        const pointAddress = {
            input: `/config/routing/${point.playback ? 'PLAY' : 'IN'}/${point.number}`,
            auxin: `/config/routing/${point.playback ? 'PLAY' : 'IN'}/AUX`,
            aes50: `/config/routing/AES50${point.port}/${point.number.slice(1).trim()}`,
            card: `/config/routing/CARD/${point.number}`,
            xlr: `/config/routing/OUT/${point.number}`,
            custom: `/config/userrout/${point.direction}/${point.number.padStart(2, '0')}`,
        }[point.type];
        if ((await raw.ask(ip, pointAddress)) === null) silentPoints.push(pointAddress);
    });
    check('the desk answers at every point the driver patches',
        silentPoints.length === 0,
        `${swept.length} asked, ${silentPoints.length} silent ${silentPoints.slice(0, 3).join(' ')}`);

    if (writes) {
        // This one takes no id, so it is subscribed by hand rather than through the helper
        let playbackSeen;
        const playbackUnlisten = f.patchbay.playback.get((v) => { playbackSeen = v; });
        await sleep(500);
        f.patchbay.playback.set(true);
        await sleep(900);
        const playbackWire = await raw.ask(ip, '/config/routing/routswitch');
        check('the second input patch is the desk switch set to one',
            playbackWire?.args?.[0] === 1, `-> ${playbackWire?.args?.[0]}`);
        check('and it reads back as a yes or a no, not as the number',
            f.patchbay.playback.read() === true, `${f.patchbay.playback.read()} seen=${playbackSeen}`);
        f.patchbay.playback.set(false);
        await sleep(500);
        playbackUnlisten?.();
    } else {
        skipWrite('the playback patch switch');
    }

    console.log('\nTalkback');
    const talkA = 0;
    const talkB = 1;
    check('the desk carries two talkback paths', f.talkback.options.length === 2,
        f.talkback.options.map(o => o.name).join(','));

    if (writes) {
        f.talkback.latch.set(talkA, true);
        f.talkback.dim.set(talkB, true);
        f.talkback.source.set(1);
        await sleep(900);
        const aLatch = await raw.ask(ip, '/config/talk/A/latch');
        const bDim = await raw.ask(ip, '/config/talk/B/dim');
        const talkSource = await raw.ask(ip, '/config/talk/source');
        check('each path is addressed on its own',
            aLatch?.args?.[0] === 1 && bDim?.args?.[0] === 1,
            `A/latch=${aLatch?.args?.[0]} B/dim=${bDim?.args?.[0]}`);
        check('the microphone choice is an index, not a scaled float',
            talkSource?.args?.[0] === 1, `source=${talkSource?.args?.[0]}`);
        f.talkback.source.set(0);

        // The talk switch is in the status tree. Pressed and released, so nothing is left open.
        f.talkback.on.set(talkA, true);
        await sleep(800);
        const talking = await raw.ask(ip, '/-stat/talk/A');
        check('talk is pressed on the status address', talking?.args?.[0] === 1,
            `/-stat/talk/A=${talking?.args?.[0]}`);
        f.talkback.on.set(talkA, false);

        // One id, so the single subscription helper. The two id one silently registers the
        // second id as the callback, which is how this read crashed the first time.
        const levelHeld = subscribeFeature(f.talkback.level, talkA);
        await sleep(500);
        f.talkback.level.set(talkA, -10);
        await sleep(800);
        const talkLevel = await raw.ask(ip, '/config/talk/A/level');
        check('the talkback level lands in dB like any other',
            near(talkLevel?.args?.[0], 0.5, 0.02), `-10dB -> ${talkLevel?.args?.[0]}`);
        check('and a subscribed reader sees it back in dB', near(levelHeld.value, -10, 0.6),
            `${levelHeld.value}`);
        levelHeld.unlisten?.();
    } else {
        skipWrite('talkback, written and read back');
    }

    // Eighteen destinations, and the bit order is the part only a desk can settle.
    const talkTo = f.talkback.to.options(talkA);
    check('talkback reaches the sixteen secondary buses and the two mains',
        talkTo.length === 18 && talkTo.filter(d => d.type === 'secondary').length === 16,
        `${talkTo.length}`);

    if (writes) {
        // One bit, alone, so the raw value names which bit the driver believes it is.
        await doAsync(talkTo.map(d => d.id), async (busId) => {
            f.talkback.to.on.set(talkB, busId, false);
        });
        await sleep(900);
        f.talkback.to.on.set(talkB, talkTo[0].id, true);
        await sleep(900);
        const destmap = await raw.ask(ip, '/config/talk/B/destmap');
        check('the first destination is the lowest bit of the map',
            destmap?.args?.[0] === 1,
            `bus 1 alone -> ${destmap?.args?.[0]} (confirm which wedge actually opens)`);
    } else {
        skipWrite('which bit of the talkback map is which bus');
    }

    console.log('\nRemote headamps');
    // A slot on an AES50 port is always addressable; whether anything is behind it is what
    // the desk reports for that port, so this is the one check that has to come from it.
    const chain = await raw.ask(ip, '/-stat/aes50/A');
    const chainB = await raw.ask(ip, '/-stat/aes50/B');
    const portA = typeof chain?.args?.[0] === 'string' ? chain.args[0] : '';
    const portB = typeof chainB?.args?.[0] === 'string' ? chainB.args[0] : '';
    check('the desk reports what is on each AES50 port',
        chain !== null && chainB !== null, `A="${portA}" B="${portB}"`);

    const remoteOf = (port, slot) => f.input.options
        .find(o => o.port === port && o.slot === slot)?.id;
    const localOne = f.input.options.find(o => o.type === 'preamp' && !o.port)?.id;
    check('the two ports add ninety six Inputs to the thirty two local ones',
        f.input.options.filter(o => o.type === 'preamp').length === 32
        && f.input.options.filter(o => o.type === 'aes50').length === 96,
        `${f.input.options.filter(o => o.headamp !== undefined).length}`);

    const headampReach = await raw.ask(ip, '/headamp/127/gain');
    check('the desk addresses headamps all the way to 127', headampReach !== null,
        `${headampReach?.args?.[0]}`);

    // A card character per group of eight. Which slots answer has:true is read off the
    // chain this desk reports, so the expectation is computed from it rather than fixed.
    const cardAt = (chainText, slot) => chainText.charAt(4 + Math.floor(slot / 8));
    const expectRemote = (chainText, slot) => {
        const card = cardAt(chainText, slot);
        return card !== '' && card !== '0';
    };
    await doAsync([
        ['port A slot 1', 'A', 0],
        ['port A slot 9', 'A', 8],
        ['port A slot 17', 'A', 16],
        ['port B slot 1', 'B', 0],
    ], async ([label, port, slot]) => {
        const id = remoteOf(port, slot);
        const has = await hasFeature(f.input.gain, id);
        const expected = expectRemote(port === 'A' ? portA : portB, slot);
        check(`${label} drives a headamp only if the port says so`, has === expected,
            `has=${has} expected=${expected}`);
    });

    const localHas = await hasFeature(f.input.gain, localOne);
    check('a local headamp needs no port to drive it', localHas === true, `${localHas}`);

    console.log('\nSends');
    // Who may feed what. A source with no route to a destination has no address for it, so
    // a destination list that is too long is a driver inventing a route.
    const destinations = id => f.bus.to.options(id).map(o => o.type);
    check('a channel reaches the secondary buses and both mains, never a matrix',
        destinations(chOne).filter(t => t === 'secondary').length === 16
        && destinations(chOne).filter(t => t === 'main').length === 2
        && !destinations(chOne).includes('matrix'),
        destinations(chOne).join(','));
    check('a secondary bus reaches the matrices, never another secondary bus',
        destinations(busOne).filter(t => t === 'matrix').length === 6
        && !destinations(busOne).includes('secondary'),
        destinations(busOne).join(','));
    check('a matrix reaches nothing but the monitor',
        destinations(mtxOne).join(',') === 'monitor', destinations(mtxOne).join(','));

    // The send to the stereo main is the source's own fader, and the desk says so by not
    // giving it a second one.
    const toMainIsFader = await new Promise((resolve) => {
        const unlisten = f.bus.to.level.isBusLevel.get(chOne, mainSt, (v) => {
            resolve(v);
            setTimeout(() => unlisten?.(), 0);
        });
    });
    check('the send to the stereo main is the source fader', toMainIsFader === true,
        `${toMainIsFader}`);

    if (writes) {
        f.bus.to.on.set(chOne, mainSt, true);
        f.bus.to.on.set(chOne, mainMono, true);
        f.bus.to.level.set(chOne, mainMono, -10);
        await sleep(900);
        const st = await raw.ask(ip, '/ch/01/mix/st');
        const mono = await raw.ask(ip, '/ch/01/mix/mono');
        const mlevel = await raw.ask(ip, '/ch/01/mix/mlevel');
        check('the two mains are switched separately',
            st?.args?.[0] === 1 && mono?.args?.[0] === 1,
            `st=${st?.args?.[0]} mono=${mono?.args?.[0]}`);
        check('the mono main carries a level of its own', near(mlevel?.args?.[0], 0.5, 0.02),
            `-10dB -> ${mlevel?.args?.[0]}`);
        f.bus.to.on.set(chOne, mainMono, false);

        f.bus.to.on.set(chOne, busTwo, true);
        f.bus.to.level.set(chOne, busTwo, -10);
        await sleep(900);
        const busSend = await raw.ask(ip, '/ch/01/mix/02/on');
        const busSendLevel = await raw.ask(ip, '/ch/01/mix/02/level');
        check('a secondary bus send is numbered by the destination',
            busSend?.args?.[0] === 1 && near(busSendLevel?.args?.[0], 0.5, 0.02),
            `on=${busSend?.args?.[0]} level=${busSendLevel?.args?.[0]}`);
        f.bus.to.on.set(chOne, busTwo, false);
    } else {
        skipWrite('the mains and a bus send, written and read back');
    }

    // The desk keeps one pan and one tap per destination pair, on the odd half
    const panHasOne = await new Promise((resolve) => {
        f.bus.to.pan.has(chOne, busOne, resolve);
    });
    const panHasTwo = await new Promise((resolve) => {
        f.bus.to.pan.has(chOne, busTwo, resolve);
    });
    check('the send pan sits on the odd half of the destination pair',
        panHasOne === true && panHasTwo === false, `bus1=${panHasOne} bus2=${panHasTwo}`);

    const matrixTaps = f.bus.to.tap.options(busOne, mtxOne).map(o => o.name);
    const busTaps = f.bus.to.tap.options(chOne, busOne).map(o => o.name);
    check('only a send into a secondary bus can be taken at the source level',
        busTaps.includes('Same level') && !matrixTaps.includes('Same level'),
        `${busTaps.length} into a secondary bus, ${matrixTaps.length} into a matrix`);

    if (writes) {
        f.bus.to.tap.set(chOne, busOne, 5);
        await sleep(800);
        const tapWire = await raw.ask(ip, '/ch/01/mix/01/type');
        check('the same level tap is the last of the six', tapWire?.args?.[0] === 5,
            `type=${tapWire?.args?.[0]}`);
        f.bus.to.tap.set(chOne, busOne, 3);
    } else {
        skipWrite('the same level tap, written and read back');
    }

    await raw.close();

    const failed = results.filter(r => !r.ok);
    const skipped = results.filter(r => r.skipped);
    console.log(`\n${results.length - failed.length - skipped.length}/${results.length - skipped.length} ok`
        + (skipped.length ? `, ${skipped.length} unanswerable on this desk` : ''));
    if (skippedWrites.length) {
        console.log(`${skippedWrites.length} groups of checks skipped, they need --write`);
    }
    if (refused.length) {
        console.log(`${refused.length} messages that would have changed the desk were not sent, `
            + `the first: ${refused[0]}`);
    }
    if (failed.length) {
        console.log('\nFailed:');
        failed.forEach(r => console.log(`  - ${r.name}  (${r.detail})`));
    }
    process.exit(failed.length ? 1 : 0);
};


main().catch((error) => {
    console.error(error);
    process.exit(1);
});
