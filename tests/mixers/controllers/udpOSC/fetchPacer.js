import { describe, it, expect } from 'vitest';
import { fetchPacerNew } from '../../../../src/mixers/controllers/udpOSC/fetchPacer.js';

const READS_PER_DECISION = 24;
const ANSWER_TIMEOUT_MS = 600;

const pacerSetup = () => {
    let now = 1000;
    const pacer = fetchPacerNew({ clock: () => now });
    return {
        pacer,
        advance: (ms) => { now += ms; },
        at: () => now,
    };
};

// A round of reads the desk answered, each taking rtt to come back.
const roundAnswered = ({ pacer, advance }, rtt, count = READS_PER_DECISION) => {
    Array.from({ length: count }).forEach((unused, i) => {
        pacer.sent(`/read/${i}`);
        advance(rtt);
        pacer.answered(`/read/${i}`);
    });
};

describe('fetchPacer', () => {
    it('starts at the gap that was hard coded before it', () => {
        const { pacer } = pacerSetup();

        expect(pacer.paceMs()).toBe(5);
    });

    it('eases the gap down while the desk keeps up', () => {
        const setup = pacerSetup();

        roundAnswered(setup, 1);

        expect(setup.pacer.paceMs()).toBeLessThan(5);
    });

    it('backs off when answers start taking longer than the desk has managed', () => {
        const setup = pacerSetup();

        roundAnswered(setup, 1);
        const eased = setup.pacer.paceMs();

        // Same desk, answers now ten times slower: a queue is forming inside it.
        roundAnswered(setup, 10);

        expect(setup.pacer.paceMs()).toBeGreaterThan(eased);
    });

    it('does not read ordinary jitter on a fast network as the desk slowing down', () => {
        const setup = pacerSetup();

        // A desk on the other end of a switch answers in under a millisecond, so the best
        // it has managed is zero. Against a baseline that close to nothing, any multiple
        // is met by the first answer that takes a single millisecond — which is noise, not
        // a queue forming.
        roundAnswered(setup, 0);
        const eased = setup.pacer.paceMs();

        roundAnswered(setup, 1);

        expect(setup.pacer.paceMs()).toBeLessThanOrEqual(eased);
    });

    it('backs off when a round goes mostly unanswered', () => {
        const { pacer, advance } = pacerSetup();

        Array.from({ length: READS_PER_DECISION }).forEach((unused, i) => {
            pacer.sent(`/gone/${i}`);
        });

        advance(ANSWER_TIMEOUT_MS + 1);
        pacer.sent('/anything');

        expect(pacer.paceMs()).toBeGreaterThan(5);
    });

    it('does not back off when only a few paths never answer', () => {
        const setup = pacerSetup();
        const { pacer, advance } = setup;

        // A screen with four paths this desk does not implement, scattered among twenty
        // that answer well. Reading that as a flood is what would drive a perfectly
        // healthy desk down to the floor for no reason.
        Array.from({ length: 4 }).forEach((unused, i) => pacer.sent(`/missing/${i}`));
        roundAnswered(setup, 1, 20);

        advance(ANSWER_TIMEOUT_MS + 1);
        pacer.sent('/anything');

        expect(pacer.paceMs()).toBeLessThan(5);
    });

    it('never goes below the floor however well the desk answers', () => {
        const setup = pacerSetup();

        Array.from({ length: 40 }).forEach(() => roundAnswered(setup, 1));

        expect(setup.pacer.paceMs()).toBe(2);
    });

    it('ignores a message that answers no read of ours', () => {
        const { pacer } = pacerSetup();

        // The desk pushes changes on the same addresses it answers reads on.
        pacer.answered('/never/asked');

        expect(pacer.state().samplesThisRound).toBe(0);
        expect(pacer.state().lastRtt).toBe(null);
    });

    it('forgets what it learned when the socket is replaced', () => {
        const setup = pacerSetup();

        roundAnswered(setup, 1);
        expect(setup.pacer.paceMs()).toBeLessThan(5);

        setup.pacer.reset();

        expect(setup.pacer.paceMs()).toBe(5);
        expect(setup.pacer.state().bestRtt).toBe(null);
    });
});
