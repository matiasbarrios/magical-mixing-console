// Standalone capture tool for X32 / M32 desks.
//
// It does NOT go through a driver: when a new desk family is added there is no driver
// yet, so the tool speaks raw OSC over UDP and walks the desk's own `/node` tree.
//
// It only reads. Every message goes through readOnly.js before it leaves, and anything
// that could change the desk is refused there.
//
// Modes, which can be combined:
//
//   probe (default)  a handful of messages to learn how the desk answers. Quick, prints
//                    everything verbatim. Run this first.
//   --dump           every node the desk publishes, plus the leaves read by address.
//   --show           the show: /showdump and every cue, scene and snippet slot.
//   --meters         every meter bank for a few seconds, as the raw blobs.
//   --all            dump, show and meters.
//
// /node is not a tree walk: it takes one path from a published list, without a leading
// slash, and answers on `node` with a single line of text that names the node and gives
// its values. The list lives in nodePaths.js.
//
// Usage:
//   node ./x32/capture/index.js                        search the LAN, then probe
//   node ./x32/capture/index.js 192.168.1.50           probe one desk
//   node ./x32/capture/index.js 192.168.1.50 --all     everything
//   node ./x32/capture/index.js --help


// Requirements
import dgram from 'dgram';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { oscFromBuffer, oscToBuffer } from '@magical-mixing/mixers';
import { getLANInterfaces } from '../../helpers/lan.js';
import { doAsync } from '../../helpers/iterator.js';
import { nodePaths, directPaths } from './nodePaths.js';
import { isRead } from './readOnly.js';


// Constants
const DEFAULT_PORT = 10023;
const SEND_INTERVAL_MS = 15;
const RETRY_INTERVAL_MS = 40;
const RETRY_PASSES = 2;
const REPLY_TIMEOUT_MS = 600;
const DISCOVERY_TIMEOUT_MS = 2500;
const LAST_REPLIES_MS = 3000;

// /showdump answers with as many lines as the show holds, so it is over when the desk
// goes quiet rather than after a count.
const SHOWDUMP_QUIET_MS = 2000;
const SHOWDUMP_LIMIT_MS = 30000;
const SHOW_SLOTS = 100;

const METER_BANKS = Array.from({ length: 17 }, (unused, i) => i);
const METER_SECONDS = 10;
// The desk forgets a subscription it has not heard about for ten seconds
const METER_RENEWAL_MS = 3000;
const METER_TIME_FACTOR = 1;
// Bank 6 is one channel's strip; the argument picks the channel, from zero
const METER_ARGUMENTS = { '6': [0, 0] };
const METER_SAMPLES_KEPT = 20;

const PROBES = [
    { address: '/info', args: [], note: 'Discovery, same message the X Air family answers' },
    { address: '/xinfo', args: [], note: 'X32 specific discovery' },
    { address: '/status', args: [], note: 'Immediate answer, used as a ping' },
    { address: '/node', args: [{ type: 'string', value: '' }], note: 'Tree root' },
    { address: '/node', args: [{ type: 'string', value: 'ch/01' }], note: 'One channel node' },
    { address: '/node', args: [{ type: 'string', value: 'ch/01/mix' }], note: 'One nested node' },
    { address: '/ch/01/mix/fader', args: [], note: 'One leaf parameter, direct read' },
    { address: '/-stat/solosw/01', args: [], note: 'Flat solo list' },
    { address: '/-ha/00/index', args: [], note: 'Which headamp feeds channel 1' },
    { address: '/-show/prepos/current', args: [], note: 'Where the operator is parked in the show' },
];


// Internal
const sleep = ms => new Promise((resolve) => { setTimeout(resolve, ms); });


const argValue = a => (a && typeof a === 'object' && 'value' in a ? a.value : a);

const argValues = args => (args ?? []).map(argValue);


const describeArgs = (args) => {
    if (!args?.length) return '(no arguments)';
    return args
        .map((a) => {
            const type = a?.type ?? typeof a;
            const value = argValue(a);
            if (Buffer.isBuffer(value)) return `${type}:<${value.length} bytes>`;
            if (typeof value === 'string') return `${type}:${JSON.stringify(value)}`;
            return `${type}:${value}`;
        })
        .join(' ');
};


const serializable = value => (Buffer.isBuffer(value) ? { hex: value.toString('hex') } : value);


const sessionNew = async (localAddress) => {
    const n = {};

    const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    const inbox = [];
    let onReply = null;

    socket.on('message', (buffer, info) => {
        const from = `${info.address}:${info.port}`;
        let reply;
        try {
            const decoded = oscFromBuffer(buffer);
            reply = {
                address: decoded?.address ?? null,
                args: decoded?.args ?? [],
                from,
            };
        } catch (error) {
            // Keep undecodable traffic: it is evidence too
            reply = {
                address: null,
                args: [],
                raw: buffer.toString('hex'),
                decodeError: error?.message ?? String(error),
                from,
            };
        }
        if (onReply) onReply(reply);
        else inbox.push(reply);
    });

    const bindOptions = { port: 0, address: localAddress, exclusive: true };

    await new Promise((resolve, reject) => {
        socket.once('error', reject);
        socket.bind(bindOptions, () => {
            try {
                socket.setBroadcast(true);
                resolve();
            } catch (error) {
                reject(error);
            }
        });
    });


    n.send = (ip, port, address, args = []) => {
        if (!isRead(address, args)) {
            throw new Error(`Refused, it would change the desk: ${address} ${JSON.stringify(argValues(args))}`);
        }
        socket.send(oscToBuffer({ address, args }), port, ip);
    };


    n.request = async (
        ip, port, address, args = [], timeout = REPLY_TIMEOUT_MS
    ) => {
        inbox.length = 0;
        n.send(ip, port, address, args);
        await sleep(timeout);
        return [...inbox];
    };


    n.onReply = (handler) => { onReply = handler; };


    n.close = () => new Promise((resolve) => { socket.close(resolve); });

    return n;
};


// Sends one message per item, paced, and collects whatever comes back under the key the
// reply names. What has no answer is sent again, slower, so a lost packet is not taken for
// an address the desk lacks.
const collect = async (session, ip, port, {
    items, messageOf, keyOf, keysOfReply, label,
}) => {
    const answers = {};
    const lines = [];
    session.onReply((reply) => {
        lines.push({ address: reply.address, args: argValues(reply.args).map(serializable) });
        keysOfReply(reply).forEach(([key, value]) => { answers[key] = value; });
    });

    const pass = async (list, interval) => {
        let sent = 0;
        await doAsync(list, async (item) => {
            const { address, args } = messageOf(item);
            session.send(ip, port, address, args);
            sent += 1;
            if (sent % 250 === 0) {
                console.log(`  ${label}: ${sent}/${list.length} sent, ${Object.keys(answers).length} answered`);
            }
            await sleep(interval);
        });
        await sleep(LAST_REPLIES_MS);
    };

    await pass(items, SEND_INTERVAL_MS);
    const missingNow = () => items.filter(item => !(keyOf(item) in answers));
    const retry = async (missing, passesLeft) => {
        if (!passesLeft || !missing.length) return missing;
        console.log(`  ${label}: asking again for ${missing.length} without an answer`);
        await pass(missing, RETRY_INTERVAL_MS);
        return retry(missingNow(), passesLeft - 1);
    };

    const firstMissing = missingNow();
    const silent = firstMissing.length === items.length;
    if (silent) {
        console.log(`  ${label}: nothing answered, so this desk does not take these; not asking again`);
    }
    const missing = silent ? firstMissing : await retry(firstMissing, RETRY_PASSES);
    session.onReply(null);

    return { answers, lines, unanswered: missing.map(keyOf) };
};


// Each line looks like: /ch/01/mix ON -10.5 OFF ...
const nodeLine = (text) => {
    const trimmed = text.replace(/\n$/, '');
    const space = trimmed.indexOf(' ');
    return space === -1 ? [trimmed, ''] : [trimmed.slice(0, space), trimmed.slice(space + 1)];
};

const nodeLinesOf = reply => argValues(reply.args)
    .filter(v => typeof v === 'string')
    .map(nodeLine);


const identify = async (session, ip, port) => {
    const ask = async (address) => {
        const replies = await session.request(ip, port, address);
        const reply = replies.find(r => r.address === address);
        return reply ? argValues(reply.args) : null;
    };
    const info = await ask('/info');
    const xinfo = await ask('/xinfo');
    return {
        info,
        xinfo,
        name: xinfo?.[1] ?? null,
        model: xinfo?.[2] ?? info?.[2] ?? null,
        firmware: xinfo?.[3] ?? info?.[3] ?? null,
    };
};


const discover = async (port) => {
    console.log('Searching for desks over broadcast…\n');
    const found = [];

    await doAsync(getLANInterfaces(), async (iface) => {
        const session = await sessionNew(iface.localAddress);
        const replies = await session.request(
            iface.broadcastAddress, port, '/info', [], DISCOVERY_TIMEOUT_MS
        );
        await session.close();

        replies.forEach((reply) => {
            const [ip] = reply.from.split(':');
            if (found.some(f => f.ip === ip)) return;
            found.push({ ip, values: argValues(reply.args), via: iface.interfaceName });
        });
    });

    if (!found.length) {
        console.log(`No replies on port ${port}.`);
        console.log('Try the address directly, or confirm the port: node ./x32/capture/index.js <ip> --port <n>');
        return null;
    }

    console.log('Found:');
    found.forEach((f) => { console.log(`  ${f.ip}  ${JSON.stringify(f.values)}  (via ${f.via})`); });
    console.log('');
    return found[0].ip;
};


const probe = async (session, ip, port) => {
    console.log(`Probing ${ip}:${port}\n`);

    const results = [];
    await doAsync(PROBES, async (p) => {
        const label = p.args.length ? `${p.address} ${JSON.stringify(argValues(p.args))}` : p.address;
        const replies = await session.request(ip, port, p.address, p.args);

        console.log(`→ ${label}`);
        console.log(`  ${p.note}`);
        if (!replies.length) {
            console.log('  ← no reply\n');
        } else {
            replies.forEach((r) => {
                if (r.decodeError) {
                    console.log(`  ← [undecodable] ${r.raw.slice(0, 120)}`);
                    return;
                }
                console.log(`  ← ${r.address}  ${describeArgs(r.args)}`);
            });
            console.log('');
        }
        results.push({
            sent: label,
            note: p.note,
            replies: replies.map(r => ({ ...r, args: argValues(r.args).map(serializable) })),
        });
        await sleep(SEND_INTERVAL_MS);
    });

    return results;
};


const dump = async (session, ip, port) => {
    console.log(`Dumping ${nodePaths.length} nodes and ${directPaths.length} leaves from ${ip}:${port}\n`);

    const tree = await collect(session, ip, port, {
        items: nodePaths,
        label: 'nodes',
        messageOf: path => ({ address: '/node', args: [{ type: 'string', value: path }] }),
        keyOf: path => `/${path}`,
        keysOfReply: nodeLinesOf,
    });

    const leaves = await collect(session, ip, port, {
        items: directPaths,
        label: 'leaves',
        messageOf: address => ({ address, args: [] }),
        keyOf: address => address,
        keysOfReply: reply => (reply.address
            ? [[reply.address, argValues(reply.args).map(serializable)]]
            : []),
    });

    console.log(`  ${Object.keys(tree.answers).length}/${nodePaths.length} nodes, `
        + `${Object.keys(leaves.answers).length}/${directPaths.length} leaves`);

    return {
        requested: nodePaths.length,
        answered: Object.keys(tree.answers).length,
        nodes: tree.answers,
        unanswered: tree.unanswered,
        leaves: leaves.answers,
        leavesUnanswered: leaves.unanswered,
        rawLines: [...tree.lines, ...leaves.lines],
    };
};


const show = async (session, ip, port) => {
    console.log(`\nAsking ${ip}:${port} for its show`);

    const showdump = [];
    let lastAt = Date.now();
    session.onReply((reply) => {
        lastAt = Date.now();
        showdump.push({ address: reply.address, args: argValues(reply.args).map(serializable) });
    });
    session.send(ip, port, '/showdump');
    const started = Date.now();
    const untilQuiet = async () => {
        if (Date.now() - lastAt >= SHOWDUMP_QUIET_MS || Date.now() - started >= SHOWDUMP_LIMIT_MS) return;
        await sleep(200);
        await untilQuiet();
    };
    await untilQuiet();
    session.onReply(null);
    console.log(`  /showdump: ${showdump.length} lines`);

    // /showdump only lists the slots that hold something
    const slots = ['cue', 'scene', 'snippet'].flatMap(kind => Array.from({ length: SHOW_SLOTS },
        (unused, i) => `-show/showfile/${kind}/${String(i).padStart(3, '0')}`));
    const walked = await collect(session, ip, port, {
        items: slots,
        label: 'show slots',
        messageOf: path => ({ address: '/node', args: [{ type: 'string', value: path }] }),
        keyOf: path => `/${path}`,
        keysOfReply: nodeLinesOf,
    });
    console.log(`  ${Object.keys(walked.answers).length}/${slots.length} slots`);

    return {
        showdump,
        slots: walked.answers,
        slotsUnanswered: walked.unanswered,
        rawLines: walked.lines,
    };
};


const meters = async (session, ip, port, seconds) => {
    console.log(`\nListening to ${METER_BANKS.length} meter banks for ${seconds}s`);

    const aliasOf = bank => `/mmc_meters_${bank}`;
    const banks = {};
    METER_BANKS.forEach((bank) => {
        banks[bank] = {
            alias: aliasOf(bank),
            arguments: METER_ARGUMENTS[bank] ?? [0, 0],
            updates: 0,
            sizes: {},
            samples: [],
        };
    });
    const byAlias = Object.fromEntries(METER_BANKS.map(bank => [aliasOf(bank), banks[bank]]));
    const other = [];

    session.onReply((reply) => {
        const bank = byAlias[reply.address];
        const blob = argValues(reply.args).find(v => Buffer.isBuffer(v));
        if (!bank || !blob) {
            if (other.length < 50) other.push({ address: reply.address, args: argValues(reply.args).map(serializable) });
            return;
        }
        bank.updates += 1;
        bank.sizes[blob.length] = (bank.sizes[blob.length] ?? 0) + 1;
        if (bank.samples.length < METER_SAMPLES_KEPT) bank.samples.push(blob.toString('hex'));
    });

    const subscribe = () => METER_BANKS.forEach((bank) => {
        const [argOne, argTwo] = banks[bank].arguments;
        session.send(ip, port, '/batchsubscribe', [
            { type: 'string', value: aliasOf(bank) },
            { type: 'string', value: `/meters/${bank}` },
            { type: 'integer', value: argOne },
            { type: 'integer', value: argTwo },
            { type: 'integer', value: METER_TIME_FACTOR },
        ]);
    });
    const renew = () => METER_BANKS.forEach((bank) => {
        session.send(ip, port, '/renew', [{ type: 'string', value: aliasOf(bank) }]);
    });

    subscribe();
    const renewal = setInterval(renew, METER_RENEWAL_MS);
    await sleep(seconds * 1000);
    clearInterval(renewal);
    METER_BANKS.forEach((bank) => {
        session.send(ip, port, '/unsubscribe', [{ type: 'string', value: aliasOf(bank) }]);
    });
    await sleep(500);
    session.onReply(null);

    METER_BANKS.forEach((bank) => {
        const b = banks[bank];
        console.log(`  /meters/${bank}: ${b.updates} updates, sizes ${JSON.stringify(b.sizes)}`);
    });

    return {
        seconds, timeFactor: METER_TIME_FACTOR, banks, other,
    };
};


const parseArguments = (argv) => {
    const out = {
        ip: null,
        port: DEFAULT_PORT,
        dump: false,
        show: false,
        meters: false,
        seconds: METER_SECONDS,
        out: null,
        help: false,
    };
    for (let i = 0; i < argv.length; i += 1) {
        const a = argv[i];
        if (a === '--help' || a === '-h') out.help = true;
        else if (a === '--dump') out.dump = true;
        else if (a === '--show') out.show = true;
        else if (a === '--meters') out.meters = true;
        else if (a === '--all') { out.dump = true; out.show = true; out.meters = true; }
        else if (a === '--port') { i += 1; out.port = Number(argv[i]); }
        else if (a === '--seconds') { i += 1; out.seconds = Number(argv[i]); }
        else if (a === '--out') { i += 1; out.out = argv[i]; }
        else if (!a.startsWith('-') && !out.ip) out.ip = a;
    }
    return out;
};


const help = () => {
    console.log(`
X32 / M32 desk capture. Read only: nothing it sends can change the desk.

  node ./x32/capture/index.js                      search the LAN, then probe
  node ./x32/capture/index.js <ip>                 probe that desk
  node ./x32/capture/index.js <ip> --dump          the whole tree
  node ./x32/capture/index.js <ip> --show          the show: cues, scenes, snippets
  node ./x32/capture/index.js <ip> --meters        every meter bank, raw
  node ./x32/capture/index.js <ip> --all           dump, show and meters

Options
  --port <n>      OSC port (default ${DEFAULT_PORT})
  --seconds <n>   how long to listen to the meters (default ${METER_SECONDS})
  --out <path>    where to write the capture (default: a new file in x32/captures)
  --help

Every run, the probe included, writes a new file and never overwrites one.
`);
};


const fileNameOf = (kinds, identity) => {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const model = (identity.model ?? 'unknown').replace(/[^\w-]+/g, '');
    const firmware = (identity.firmware ?? '').replace(/[^\w.-]+/g, '');
    return `${kinds.join('+')}-${model}${firmware ? `-${firmware}` : ''}-${stamp}.json`;
};


const main = async () => {
    const options = parseArguments(process.argv.slice(2));

    if (options.help) {
        help();
        return;
    }

    if (options.out && existsSync(options.out)) {
        console.log(`${options.out} already exists. Pick another name: a capture is never overwritten.`);
        process.exit(1);
    }

    const ip = options.ip ?? await discover(options.port);
    if (!ip) process.exit(1);

    const started = Date.now();
    const session = await sessionNew();
    const identity = await identify(session, ip, options.port);
    console.log(`${identity.model ?? 'Unknown model'}, firmware ${identity.firmware ?? 'unknown'}, `
        + `named ${JSON.stringify(identity.name)}\n`);

    const capture = {
        capturedAt: new Date().toISOString(),
        ip,
        port: options.port,
        ...identity,
    };
    const kinds = [];

    const any = options.dump || options.show || options.meters;
    if (!any) {
        capture.probe = await probe(session, ip, options.port);
        kinds.push('probe');
    }
    if (options.dump) {
        Object.assign(capture, await dump(session, ip, options.port));
        kinds.push('dump');
    }
    if (options.show) {
        capture.show = await show(session, ip, options.port);
        kinds.push('show');
    }
    if (options.meters) {
        capture.meters = await meters(session, ip, options.port, options.seconds);
        kinds.push('meters');
    }
    await session.close();

    capture.elapsedMs = Date.now() - started;

    const here = dirname(fileURLToPath(import.meta.url));
    const target = options.out ?? join(here, '..', 'captures', fileNameOf(kinds, identity));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, JSON.stringify(capture, null, 4), { flag: 'wx' });

    console.log(`\nDone in ${Math.round(capture.elapsedMs / 1000)}s`);
    console.log(`Saved to ${target}`);
    if (!any) console.log('If the replies look sane, run again with --all.');
};


main().catch((error) => {
    console.error(error);
    process.exit(1);
});
