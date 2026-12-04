import { beforeAll, afterAll } from 'vitest';
import { mixersInitialize, searchNew } from '@magical-mixing/mixers';
import { x32Run, x32Stop } from '@magical-mixing/virtual-devices/x32/run/index.js';
import { createNodePlatform } from './nodePlatform.js';
import { TEST_IP, wait } from './integration.js';

// A port of its own, so a suite that brings up both virtual desks does not have them
// answering on the same socket.
export const X32_TEST_PORT = 50125;

const CONNECT_SETTLE_MS = 500;

export const useVirtualX32 = () => {
    let platform;

    beforeAll(async () => {
        platform = createNodePlatform();
        mixersInitialize(platform);
        await x32Run({ ip: TEST_IP, port: X32_TEST_PORT, platform });
    });

    afterAll(async () => {
        await x32Stop();
    });
};

export const connectToVirtualX32 = async (ip = TEST_IP, port = X32_TEST_PORT) => {
    const search = searchNew();
    let device = null;

    await search.inIPPort(
        ip,
        port,
        async (data) => {
            device = await search.getFound(data.ip, data.port);
            await device.connect();
        },
        async () => {
            throw new Error('Virtual X32 not found within search timeout');
        },
    );

    if (!device) {
        throw new Error('Virtual X32 connect failed — device handle missing');
    }

    await wait(CONNECT_SETTLE_MS);
    return device;
};
