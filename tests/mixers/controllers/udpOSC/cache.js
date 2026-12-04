import {
    describe, it, expect, vi,
} from 'vitest';
import { cacheNew } from '../../../../src/mixers/controllers/udpOSC/cache.js';

const KEEP_FRESH_TICK_MS = 10 * 1000;

// Longer than the widest refreshIn an entry can draw, so a tick after this is always due.
const PAST_EVERY_TTL_MS = 181 * 1000;

const cacheWithValue = (key, { maxEntries } = {}) => {
    const cache = cacheNew(maxEntries ? { maxEntries } : {});
    const fetched = [];
    const howToFetch = () => { fetched.push(key); return 5; };

    cache.valueFetch(key, howToFetch);
    cache.valueSet(key, 1);

    return { cache, fetched, howToFetch };
};

describe('cache', () => {
    it('keeps an unwatched entry rather than dropping it to stay under the cap', () => {
        const cache = cacheNew({ maxEntries: 2 });

        cache.valueSet('/one', 1);
        cache.valueSet('/two', 2);
        cache.valueSet('/three', 3);

        // Leaving the screen is what leaves them unwatched, and leaving must not cost the values:
        // they are what the operator comes back to.
        cache.entryUnwatch('/one');
        cache.entryUnwatch('/two');
        cache.entryUnwatch('/three');

        expect(cache.valueGet('/one')).toBe(1);
        expect(cache.valueGet('/two')).toBe(2);
        expect(cache.valueGet('/three')).toBe(3);

        cache.dispose();
    });

    it('at the cap, makes room by dropping the oldest unwatched entry and only that one', () => {
        const evicted = [];
        const cache = cacheNew({ maxEntries: 3, onEvict: key => evicted.push(key) });

        cache.valueSet('/one', 1);
        cache.valueSet('/two', 2);
        cache.valueSet('/three', 3);
        cache.entryUnwatch('/one');
        cache.entryUnwatch('/two');

        cache.valueSet('/four', 4);
        expect(evicted).toEqual(['/one']);

        // Room was made for exactly one, so the next new entry needs room again.
        cache.valueSet('/five', 5);
        expect(evicted).toEqual(['/one', '/two']);

        // Writing to entries that already exist never counts as a new one.
        cache.valueSet('/three', 30);
        cache.valueSet('/four', 40);
        expect(evicted).toEqual(['/one', '/two']);

        cache.dispose();
    });

    it('reads a live entry again once its own time is up', async () => {
        vi.useFakeTimers();

        const { cache, fetched } = cacheWithValue('/one');
        cache.keepFresh();

        await vi.advanceTimersByTimeAsync(KEEP_FRESH_TICK_MS);
        expect(fetched).toHaveLength(1);

        await vi.advanceTimersByTimeAsync(PAST_EVERY_TTL_MS);
        expect(fetched.length).toBeGreaterThan(1);

        cache.dispose();
        vi.useRealTimers();
    });

    it('leaves an unwatched entry alone however long it sits there', async () => {
        vi.useFakeTimers();

        const { cache, fetched } = cacheWithValue('/one');
        cache.entryUnwatch('/one');
        cache.keepFresh();

        await vi.advanceTimersByTimeAsync(PAST_EVERY_TTL_MS);

        // Nothing is showing it. It will be verified by get() when something does.
        expect(fetched).toHaveLength(1);
        expect(cache.valueGet('/one')).toBe(1);

        cache.dispose();
        vi.useRealTimers();
    });

    it('does not read a value that is still within its own time', async () => {
        vi.useFakeTimers();

        const { cache, fetched } = cacheWithValue('/one');
        cache.keepFresh();

        // Under the shortest refreshIn an entry can draw, so no tick in here is due.
        await vi.advanceTimersByTimeAsync(29 * 1000);

        expect(fetched).toHaveLength(1);

        cache.dispose();
        vi.useRealTimers();
    });

    it('does not chase a value that never arrived', async () => {
        vi.useFakeTimers();

        const cache = cacheNew({});
        const fetched = [];
        // The desk never answers, so the entry stays without a value.
        cache.valueFetch('/one', () => { fetched.push('/one'); return 5; });

        // Let the initial fetch spend its own retries first; those are not keepFresh.
        await vi.advanceTimersByTimeAsync(5000);
        const afterInitialTries = fetched.length;
        expect(afterInitialTries).toBeGreaterThan(0);

        cache.keepFresh();
        await vi.advanceTimersByTimeAsync(PAST_EVERY_TTL_MS);

        expect(fetched).toHaveLength(afterInitialTries);

        cache.dispose();
        vi.useRealTimers();
    });

    it('keeps an unwatched value through a refetch and reads it in full when its screen returns', async () => {
        vi.useFakeTimers();

        const { cache, fetched, howToFetch } = cacheWithValue('/one');
        cache.entryUnwatch('/one');
        fetched.length = 0;

        // Resume and reconnect refetch: nothing is on screen, so nothing is read yet.
        cache.refetch();
        expect(cache.valueGet('/one')).toBe(1);
        expect(fetched).toHaveLength(0);

        // Coming back is what get() does on a remount: the background check. A plain cached
        // value would get one read; this one gets the retries, because the desk never
        // answers here.
        cache.entryWatch('/one');
        cache.valueFetch('/one', howToFetch, { background: true });
        await vi.advanceTimersByTimeAsync(5000);

        expect(cache.valueGet('/one')).toBe(1);
        expect(fetched.length).toBeGreaterThan(1);

        cache.dispose();
        vi.useRealTimers();
    });

    it('keeps what is on screen through a refetch with keepValues and reads it in full without loading', async () => {
        vi.useFakeTimers();

        const { cache, fetched } = cacheWithValue('/one');
        fetched.length = 0;

        cache.refetch({ keepValues: true });
        expect(cache.valueGet('/one')).toBe(1);
        expect(cache.drawnWaitingKeys()).toEqual([]);

        // The desk never answers here, so the retries show it is the full read.
        await vi.advanceTimersByTimeAsync(5000);
        expect(fetched.length).toBeGreaterThan(1);
        expect(cache.valueGet('/one')).toBe(1);

        cache.dispose();
        vi.useRealTimers();
    });

    it('clears what is on screen through a plain refetch and counts it as loading', () => {
        const { cache } = cacheWithValue('/one');

        cache.refetch();
        expect(cache.valueGet('/one')).toBeUndefined();
        expect(cache.drawnWaitingKeys()).toEqual(['/one']);

        cache.dispose();
    });
});
