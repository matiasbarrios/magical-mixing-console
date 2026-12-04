# @magical-mixing/mixers

Platform-agnostic JavaScript library for discovering and controlling digital mixers over OSC/UDP.

No React, no UI, no native I/O — the host app injects UDP and LAN helpers via `mixersInitialize()`. In MMC this package sits under `mixers-react` and the console; see [Architecture](../../docs/reference/ARCHITECTURE.md) for the full stack.

## What it owns

| Area | Path | Role |
|------|------|------|
| Search & device lifecycle | `devices/` | Find desks, connect, online/halt, dispose |
| UDP OSC controller | `controllers/udpOSC/` | Cache, paced send queue, subscriptions |
| Drivers | `drivers/xair/` | X-Air family: buses, inputs, FX, scenes, … |
| Helpers | `helpers/` | OSC, scales, pan/level math, sanitization |
| API schema | `definition.json` | Shape of the `features` tree (reference) |

## Public entry point

```js
import { mixersInitialize, searchNew, oscFromBuffer, oscToBuffer } from '@magical-mixing/mixers';
```

1. Call **`mixersInitialize(platform)`** once at startup with UDP + LAN callbacks.
2. Use **`searchNew()`** to discover devices and **`device.initialize()` / `device.connect()`** to open a session.
3. Read and write parameters through **`device.features`**.

### Platform contract

`mixersInitialize` expects:

- `getLANBroadcastAddress`, `getLocalAddressForIP`
- `udpSocketOpen`, `udpSocketClose`, `udpMessageSend`, `onUDPMessageReceived`
- optionally `cacheLoad(key)` / `cacheSave(key, values)`, to keep a desk's cache between connections (see [Cache](#cache-controllersudposccachejs))

tinyjs and Capacitor adapters live in `src/console/`; for Node scripts see `examples/manual-connect-test-cli.js`.

## Feature API

Each driver exposes a **`features`** object. Parameters follow the same pattern everywhere:

| Method | Purpose |
|--------|---------|
| `has(…ids, callback)` | Whether the parameter exists for this desk/model/context. Calls `callback(boolean)`. |
| `read(…ids)` | Synchronous read from cache (may be `undefined` until fetched). |
| `get(…ids, callback)` | Subscribe to updates; returns an unlisten function. |
| `set(…ids, value)` | Write to the desk (paced through the send queue). |
| `options(…ids)` | Valid choices (buses, enums, FX types, …). |

Domain values use human units (dB, Hz, 0–100, booleans). Drivers translate to/from wire format (OSC decimals, binary flags) internally.

### Stubs vs desk-backed features

Some features are **stubs** — they report `has: false` because the desk has no OSC path (e.g. `bus.icon`, `input.name`). MMC stores those in the app **fallback/vault** layer instead. Do not implement stubs unless the protocol actually supports them.

Real examples: `bus.name`, `bus.level`, `input.gain`, `scene.load`.

## Layout (driver work)

New desk parameter — **mixers → mixers-react → gui** (in that order):

1. Add OSC read/write in `drivers/xair/device/…` using `read`, `get`, `set` from the controller.
2. If the logical parameter maps to **several OSC paths** and `read` composes them, use **`setBatch`** from the controller (see [Composite reads](#composite-reads-setbatch--post-set-stale-grace)).
3. Use `helpers/scale.js` for linear/log mappings (not d3).
4. Expose `minimum` / `maximum` / `options` on the feature object when the UI needs them.
5. Add a hook in `mixers-react`, then wire the GUI.

Supported models are filtered in driver `options` (e.g. `optionsForModel(model)` on buses and inputs).

## Internal pieces worth knowing

### Send pacing (`controllers/udpOSC/sendQueue.js`, `fetchQueue.js`, `fetchPacer.js` + `index.js`)

Outbound OSC is paced so bursts do not choke the desk. Writes go out at a fixed gap; reads go out at one the desk is measured into. There are **three lanes**:

| Path | Used for | Behaviour |
|------|----------|-----------|
| **`send()`** | `set()`, `setBatch()`, subscriptions, unsubscribe, bulk writes | Strict **FIFO queue** — one message at a time, 5 ms apart. Prevents write bursts during reset, scene apply, etc. |
| **`sendFetch()`** | Cache **reads** triggered by `get()` / `valueFetch` / `keepFresh` | Its own **FIFO queue** (`fetchQueue.js`), paced from the turn that just ran and never won back, at a gap the **pacer** decides (see below) rather than a fixed one. At most **one pending GET per OSC address** — remount/keepFresh duplicates for the same path ride on the read already queued. A read is **dropped at the front of the queue** when its cache entry has gone unwatched, i.e. the screen that asked for it is gone, and a dropped read **does not spend its slot**: leaving a screen collapses its backlog instead of making the next screen wait it out. |
| **`sendImmediate()`** | Session keepalive (`/xremotenfb`, `/status`), etc. | Bypasses both lanes. Drivers choose when to use it. |

`set()` and `setBatch()` differ in **when listeners fire** (see [Composite reads](#composite-reads-setbatch--post-set-stale-grace) below). Both still pace outbound OSC through `send()`.

`features.sendQueueDrained()` waits only for the **`send()` queue** — used after bulk reset before `cacheRefetch()`. `features.sendQueueOutstanding()` returns queued plus in-flight paced sends (for unified bulk-apply progress). On `close()`, the controller waits for that queue to drain so unsubscribe messages are not dropped.

#### Finding the gap (`fetchPacer.js`)

The gap between reads is not a constant. Nobody publishes a rate these desks can take, and the 5 ms that was hard coded here was a guess, so the pacer finds it by watching how the desk answers.

**The signal is round trip time, not loss.** Every read is timed from when it goes out to when a value for that address comes off the network. While recent answers stay near the best the desk has managed, the gap eases down by 0.25 ms; when they rise past it, the gap is multiplied by 1.6. A queue inside the desk fills before it overflows, so answers slowing down is the early sign — loss is the late one, by which point the operator is already watching a screen that stopped filling.

**Loss is only a brake, and only when it is broad.** A path the desk does not implement never answers, and on its own looks exactly like a desk that is drowning. Those are scattered through a screen; drowning is systemic. So only a round where half the reads go unanswered counts as loss, and nothing less. Getting this wrong drives a healthy desk down to the floor, and the symptom is "some screens are slow" with nothing visible to blame.

**A multiple is not a threshold on its own.** Across a switch a desk answers in a fraction of a millisecond, so the best it has managed is near zero, and twice near zero is met by the first answer that takes 1 ms. A rise has to clear the multiple *and* a plain 3 ms margin. The first version of this shipped without the margin, read ordinary jitter as the desk drowning, and pinned the gap at the ceiling — slower than the constant it replaced. For the same reason the clock is `performance.now()` where there is one: a whole LAN round trip fits inside a single tick of `Date.now()`.

The ceiling (15 ms) is deliberately low. A desk that genuinely needs a bigger gap is unusable anyway at thousands of reads a screen, so past that point the loop has stopped being the answer — and a loop gone wrong must not be able to make things worse than the constant it replaced.

The constants are still guesses. The difference is that a wrong guess now corrects itself. `features.fetchPacerState()` returns the current gap, the best and last round trip, and how the round is going; the loop does its deciding at a venue, so there has to be a way to ask it what it decided.

Writes keep the fixed 5 ms. A write has no answer, so there is nothing to measure.

### Composite reads (`setBatch` + post-set stale grace)

Some desk parameters are **one logical value** spread across several OSC paths. The driver exposes a single `read`/`get`/`set` that composes them. Example: X18 bus source id — `rtnsw` decides whether `insrc` or `rtnsrc` is active (`drivers/xair/device/bus/source.js`).

#### The race

1. **`set()` called twice in a row** (e.g. `rtnsw` then `insrc`): each call updates cache and notifies listeners immediately. After the first call, a composite `read()` sees only half the new state → UI flicker or wrong value.
2. **Stale background GET after `set()`**: `get()` uses stale-while-revalidate — on remount it shows cache, then fires one background GET. If that GET returns the desk’s *previous* value (desk still applying, or request sent before the write landed), listeners overwrite the optimistic cache → assigned row disappears until tab remount.

#### `setBatch(entries)`

Controller API (same entry shape as `set`: `{ address, value, translateValue?, omitCache?, cacheKey? }`):

1. Write **all** wire values to cache (`fromSet: true` on each).
2. Queue **all** OSC messages through the paced `send()` queue.
3. Notify listeners **once per address**, after every cache entry is coherent.

Use in drivers when a composite `read` depends on multiple paths updated together. Current call sites:

| Driver | Composite value | OSC paths |
|--------|-----------------|-----------|
| `bus/source.js` `id.set` | Bus source id | `preamp/rtnsw` + `config/insrc` or `config/rtnsrc` (X18) |
| `configuration/networkLan.js`, `networkWifiClient.js` `setIP` | IP string | four octet addresses `…/0` … `…/3` |
| `fx/insert.js` `assignmentSet` | FX insert bus | unassign previous `insert/sel` + assign new (when moving) |

Single-path writes keep using `set()` only. `setBatch` is opt-in — passed from `xAirDeviceNew` into the feature factories that need it.

#### Post-set stale grace (`SET_STALE_GRACE_MS`)

After any local `set()` / `setBatch()` entry, the cache records `setAt` and `setWireValue`. For **`SET_STALE_GRACE_MS`** (300 ms, tunable in `cache.js`), inbound GET responses on that address that **disagree** with the last local wire value are ignored for `get()` listeners. Local echo (`origin: 'local'`) is never filtered.

This covers the background-fetch race without blocking multi-operator sync for seconds: another console moving the same fader can update this client once the grace window passes. **`setBatch` fixes composite coherence; stale grace fixes single-path optimistic cache vs late GET.**

Subscriptions and non-listener paths are unaffected.

### Cache (`controllers/udpOSC/cache.js`)

`get()` populates cache on first fetch; on remount with a cached value it calls back immediately then sends one background GET without clearing cache (`valueFetch` `background: true`); The cache holds **wire** values (native OSC) only, whether they came from the desk or from `set()`, which notifies subscribers optimistically via the same path as an inbound message (with post-set stale grace above). `get(address, onGotten, translate)` applies `translate` for that caller alone, so two screens can read one address in different units. `read(address, translate)` translates the same way, and a value not yet received stays `undefined`; a feature passes its `read` the translation its `get` uses, which `tests/mixers/drivers/readMatchesGet.js` checks for every feature of both drivers. For shared bitmask addresses (e.g. `/grp/dca`), the cache holds the full mask and per-bit features project in their `read`/`get`. Writing one bit goes through `readFresh()`, which answers only with a value the desk sent this session or the app set, so a restored or missing mask is never written back. Entries are **unwatched** when no React hook listens any more. An unwatched entry keeps its value — it is what the operator comes back to — and **going unwatched never evicts**. The cap is enforced only when a new entry is created, because at the cap the entry just left is the only unwatched one there is, so it would always be the one chosen and leaving a screen would destroy it row by row. The cap (`CACHE_MAX_ENTRIES_DEFAULT`, 20000) is a guard against a leak, not a limit on a working set: one screen on a large desk is worth a couple of thousand entries and an operator walks through several.

**`keepFresh`** is the backstop for a desk update lost on the way here. It asks only for entries that are **on a screen** (watched), that **already have a value** (it keeps a value fresh, it does not chase one that never arrived), and whose **own** `refreshIn` has run out (30–180 s, drawn at random per entry so a screenful does not all come due on the same tick). `CACHE_KEEP_FRESH_READS_PER_TICK` (35) is a flat traffic budget, not a rotation target: the same handful of reads a tick whether a screen shows fifty values or two thousand. It used to be worked out from the cache size — touch every entry within five minutes — which is why raising the cache size was what made the app crawl, and why capping the cache was what appeared to cure it. Paused while the app is `halt()`ed.

**`drawnWaitingKeys()`** lists what on a screen is still waiting for its *first* value: watched, no value yet, and a read actually in flight. `devices/device.js` samples it and publishes the `loading` feature beside `online` and `halted`, which is what the app icon animates on, and `loadingProgress` (0–100): of every key seen waiting since the indicator last went quiet, how many have arrived. That third flag is what makes it go quiet on its own when the desk is unreachable — nothing queues, so nothing is trying — and when an address has spent its retries. `loadingFull` says whether a loading is full, everything on screen cleared at once, or one screen filling in: `loadingFullArm()` is called on connect and right after a clearing `cacheRefetch()` (a scene, or a cue that fires one), and a loading that starts within two seconds of it is full. It is decided as the loading starts and kept until the next one.

Tunables (private constants at the top of `cache.js`): `CACHE_KEEP_FRESH_TICK_MS`, `CACHE_KEEP_FRESH_READS_PER_TICK`, `SET_STALE_GRACE_MS`, `CACHE_MAX_ENTRIES_DEFAULT`. `cacheRefetch()` runs after a scene, a cue that fires one, or a bulk apply: entries on screen are cleared and read again with retries, and **unwatched entries keep their value and are marked `restored`** (see Persistence below), so the screens left behind come back drawn and are read in full when they are shown again. On reconnect, on resume and after a snippet or a cue without a scene, `cacheRefetch({ keepValues: true })` is called instead: entries on screen keep their value too and are marked `restored`, so they stay drawn while the full read runs and the loading indicator stays quiet. Nothing in the cache throws values away on purpose; on a large desk every screen thrown away is thousands of reads the next time it is opened. `cacheClear()` on disconnect.

**Persistence** (`helpers/cacheStore.js`, optional). When the host passes `cacheLoad` / `cacheSave`, `devices/device.js` restores the cache on `initialize()`, before anything subscribes, and writes it every 30 s while something changed, on `halt()` (on a phone the app may never come back from the background) and on `disconnect()` before `cacheClear()`. The key is `deviceId` plus firmware, since an update may change what an address means; two desks with the same name and model share one file. Only the wire value and its `when` are kept, and only values JSON returns unchanged. Restored entries come back **unwatched** and marked `restored`: a screen shows them like any cached value, but `get()` gives them the full first-load read with retries instead of the single background check, because the desk may have moved while the app was closed. `drawnWaitingKeys()` does not count them, so the loading indicator stays quiet while they are verified. A restored value is shown as if it were current until the desk answers, but `readFresh()` does not return it. The key carries a format version, so a file saved before the cache held only wire values is not read. `cacheRefetch()` marks every unwatched entry restored the same way (and, with `keepValues`, every entry on screen), so a value kept through a reconnect or a resume is verified exactly like one loaded from disk.

### Scales (`helpers/scale.js`)

Small `scaleLinear` / `scaleLog` helpers (d3-compatible API: `.domain()`, `.range()`, `.clamp()`, `.invert()`). Used only for wire ↔ domain conversion in drivers.

## Testing without the full app

**Connectivity probe** (Node + virtual UDP helpers):

```bash
cd src/mixers
npm run connectivity-test
# or with target:
node ./examples/manual-connect-test-cli.js 192.168.1.21 10024
```

**Simulated desk** (from the repo root, with the app or virtual-devices):

- Run X18 or XR12 demo from the connect screen, or `npm run x18` / `npm run xr12` under `src/virtual-devices/`.

## Regenerating `definition.json`

The committed file is a **reference schema** for the `features` tree. To refresh it from a live device object:

1. In `devices/device.js`, uncomment `definitionDownload(n)` inside `initialize`.
2. Connect a desk in the app (or a test script that builds a full device).
3. Save the downloaded JSON over `definition.json`.
4. Re-comment the call.

Or import `definitionDownload` from `helpers/definition.js` in a one-off script.

## Dependencies

This package has **no runtime npm dependencies**. The MMC app root still depends on d3 for GUI charts and knobs; that stays in `console/gui`.

---

## License

Apache License 2.0 © 2025-2026 Matías Barrios — Piriápolis, Uruguay — matias@magicalmixingconsole.com
