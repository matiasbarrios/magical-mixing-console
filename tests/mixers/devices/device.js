import {
    describe, it, expect, vi,
} from 'vitest';
import { deviceNew } from '../../../src/mixers/devices/device.js';

// Past the loading show delay with a few samples to spare.
const LOADING_SHOWN_MS = 1000;

const deviceWithScreen = async () => {
    let waiting = [];
    const driver = {
        initialize: async () => {},
        connect: async () => {},
        disconnect: async () => {},
        dispose: async () => {},
        keepAlive: () => {},
        keepAliveDelay: 2000,
        features: { drawnWaitingKeys: () => waiting, cacheClear: () => {} },
    };
    const device = deviceNew({ deviceId: 'd' }, driver);
    await device.initialize();

    const full = [];
    device.loadingFull.get(v => full.push(v));

    return {
        device,
        full,
        screenWaits: (keys) => { waiting = keys; },
    };
};

describe('device loading', () => {
    it('calls the first loading after connecting full and the next one not', async () => {
        vi.useFakeTimers();
        const { device, screenWaits } = await deviceWithScreen();

        await device.connect();
        screenWaits(['/a']);
        await vi.advanceTimersByTimeAsync(LOADING_SHOWN_MS);
        expect(device.loading.read()).toBe(true);
        expect(device.loadingFull.read()).toBe(true);

        screenWaits([]);
        await vi.advanceTimersByTimeAsync(LOADING_SHOWN_MS);
        expect(device.loading.read()).toBe(false);

        screenWaits(['/b']);
        await vi.advanceTimersByTimeAsync(LOADING_SHOWN_MS);
        expect(device.loading.read()).toBe(true);
        expect(device.loadingFull.read()).toBe(false);

        await device.dispose();
        vi.useRealTimers();
    });

    it('calls a loading full only when it starts soon after the arm', async () => {
        vi.useFakeTimers();
        const { device, screenWaits } = await deviceWithScreen();
        // Connecting arms it too, and nothing on screen waits for long after.
        await device.connect();
        await vi.advanceTimersByTimeAsync(5000);
        screenWaits(['/a']);
        await vi.advanceTimersByTimeAsync(LOADING_SHOWN_MS);
        expect(device.loading.read()).toBe(true);
        expect(device.loadingFull.read()).toBe(false);

        screenWaits([]);
        await vi.advanceTimersByTimeAsync(LOADING_SHOWN_MS);

        screenWaits(['/b']);
        device.loadingFullArm();
        await vi.advanceTimersByTimeAsync(LOADING_SHOWN_MS);
        expect(device.loadingFull.read()).toBe(true);

        await device.dispose();
        vi.useRealTimers();
    });
});
