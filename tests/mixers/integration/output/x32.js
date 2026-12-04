import { describe, it, expect } from 'vitest';
import { featureGet, setAndReadBack } from '../../../helpers/integration.js';
import { connectToVirtualX32, useVirtualX32 } from '../../../helpers/virtualX32.js';

// PatchOutIn ids: Out 1 is 0, P16 1 is 100, Aux 1 is 200
const OUT_TEN = 9;
const P16_ONE = 100;

const AES_EBU_ONE = 600;

const PRE_LEVEL = 8;

// A choice has to survive the cache being dropped: what comes back is then what the
// mixer holds, not what was just written.
describe('x32 outputs against the virtual desk', () => {
    useVirtualX32();

    it('keeps the signal and the tap a PatchOutIn is given', async () => {
        const device = await connectToVirtualX32();
        const { patchbay: { patchOutIn } } = device.features;
        const mixTwo = patchOutIn.source.options(OUT_TEN)
            .find(o => o.type === 'bus' && o.busId === 101).id;

        try {
            await setAndReadBack(device, patchOutIn.source, [OUT_TEN], mixTwo);
            await setAndReadBack(device, patchOutIn.tap, [P16_ONE], PRE_LEVEL);
        } finally {
            await device.dispose();
        }
    }, 60000);

    // The time travels as a fraction of its range, so this is what proves the scale
    it('keeps the polarity and the delay of an Out', async () => {
        const device = await connectToVirtualX32();
        const { patchbay: { patchOutIn } } = device.features;

        try {
            await setAndReadBack(device, patchOutIn.polarity, [OUT_TEN], true);
            await setAndReadBack(device, patchOutIn.delay.on, [OUT_TEN], true);
            await setAndReadBack(device, patchOutIn.delay.time, [OUT_TEN], 120, { approx: true, tolerance: 0 });
        } finally {
            await device.dispose();
        }
    }, 60000);

    it('keeps the signal an Output that picks its own is given', async () => {
        const device = await connectToVirtualX32();
        const { output } = device.features;
        const off = output.source.options(AES_EBU_ONE).find(o => o.type === 'off').id;

        try {
            expect(await featureGet(output.source, AES_EBU_ONE)).not.toBe(off);
            await setAndReadBack(device, output.source, [AES_EBU_ONE], off);
        } finally {
            await device.dispose();
        }
    }, 60000);
});
