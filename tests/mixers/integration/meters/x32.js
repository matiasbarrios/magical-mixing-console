import { describe, it, expect } from 'vitest';
import { featureGet } from '../../../helpers/integration.js';
import { connectToVirtualX32, useVirtualX32 } from '../../../helpers/virtualX32.js';

const CHANNEL_ONE = 0;
const CHANNEL_TWO = 1;
const MIX_ONE = 100;
const MAIN_LR = 200;
const MONITOR = 500;
const EFFECT_ONE_LEFT = 600;
const DCA_ONE = 0;
const OUT_ONE = 0;
const AES_EBU_ONE = 600;
const INPUT_ONE = 0;

// Every reading is a level in dB, never above what the desk's headroom allows
const isLevel = v => typeof v === 'number' && v >= -128 && v <= 18;

const isStereo = v => Array.isArray(v) && v.length === 2 && v.every(isLevel);

// The virtual desk simulates the values; this proves each one travels the whole way: the
// subscription, the alias it answers on, the blob and the bank it is read from.
describe('x32 meters against the virtual desk', () => {
    useVirtualX32();

    it('reads the strip of a bus, before and after the fader', async () => {
        const device = await connectToVirtualX32();
        const { bus } = device.features;

        try {
            expect(isLevel(await featureGet(bus.level.pre, CHANNEL_ONE))).toBe(true);
            expect(isLevel(await featureGet(bus.level.post, CHANNEL_TWO))).toBe(true);
            expect(isLevel(await featureGet(bus.gate.gainReduction, CHANNEL_ONE))).toBe(true);
            expect(isLevel(await featureGet(bus.compressor.gainReduction, MIX_ONE))).toBe(true);
            expect(isLevel(await featureGet(bus.equalizer.pre, CHANNEL_ONE))).toBe(true);
        } finally {
            await device.dispose();
        }
    }, 60000);

    it('reads both halves of the stereo main and of the monitor', async () => {
        const device = await connectToVirtualX32();
        const { bus } = device.features;

        try {
            expect(isStereo(await featureGet(bus.level.post, MAIN_LR))).toBe(true);
            expect(isStereo(await featureGet(bus.level.post, MONITOR))).toBe(true);
        } finally {
            await device.dispose();
        }
    }, 60000);

    it('reads what an Effect bus hears, the automix and the analyser', async () => {
        const device = await connectToVirtualX32();
        const { bus } = device.features;

        try {
            expect(isLevel(await featureGet(bus.source.volume, EFFECT_ONE_LEFT))).toBe(true);
            expect(isLevel(await featureGet(bus.automix.gainReduction, CHANNEL_ONE))).toBe(true);
            const rta = await featureGet(bus.rta, MAIN_LR);
            expect(rta).toHaveLength(100);
            expect(rta[0][0]).toBe(20);
        } finally {
            await device.dispose();
        }
    }, 60000);

    it('reads a send, a DCA, an Input, a PatchOutIn and an Output', async () => {
        const device = await connectToVirtualX32();
        const {
            bus, dca, input, patchbay, output,
        } = device.features;

        try {
            expect(isLevel(await featureGet(bus.to.meter.source, CHANNEL_ONE, MIX_ONE))).toBe(true);
            expect(isLevel(await featureGet(dca.level.pre, DCA_ONE))).toBe(true);
            expect(isLevel(await featureGet(input.gain.post, INPUT_ONE))).toBe(true);
            expect(isLevel(await featureGet(patchbay.patchOutIn.volume, OUT_ONE))).toBe(true);
            expect(isLevel(await featureGet(output.volume, AES_EBU_ONE))).toBe(true);
        } finally {
            await device.dispose();
        }
    }, 60000);
});
