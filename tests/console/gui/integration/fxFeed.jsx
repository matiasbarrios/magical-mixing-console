// @vitest-environment happy-dom
import {
    cleanup, fireEvent, render, screen, waitFor,
} from '@testing-library/react';
import {
    afterAll, afterEach, beforeAll, describe, expect, it,
} from 'vitest';
import { MemoryRouter } from 'react-router';
import { DeviceProvider, useBusFeedsFx, useFxInsertLeft } from '@magical-mixing/mixers-react';
import { useEffect } from 'react';
import { translationInitialize } from '@magical-mixing/console/gui/components/language/translations/index.js';
import { LanguageProvider } from '@magical-mixing/console/gui/components/language/index.jsx';
import { ThemeProvider } from '@magical-mixing/console/gui/components/theme.jsx';
import { ScreenProvider } from '@magical-mixing/console/gui/components/base/screen.jsx';
import { FallbackProvider } from '@magical-mixing/console/gui/components/fallback/context.jsx';
import { FxFeed } from '@magical-mixing/console/gui/pages/fx/view/feed.jsx';
import { ModeSelect } from '@magical-mixing/console/gui/pages/fx/view/mode.jsx';
import { connectToVirtualX32, useVirtualX32 } from '../../../helpers/virtualX32.js';
import { featureGet, wait, OSC_SETTLE_MS } from '../../../helpers/integration.js';

// An X32 FX says where its signal comes from: its source, or the bus holding it when that
// is the insert. The demo has each way on its own FX.

const FX_1 = 0;
const FX_3 = 2;
const FX_4 = 3;
const FX_5 = 4;
const FX_6 = 5;
const CHANNEL_6 = 5;
const MIX_1 = 100;
const MIX_2 = 101;
const MIX_9 = 108;


const renderIn = (device, children) => render(
    <MemoryRouter>
        <ThemeProvider>
            <LanguageProvider>
                <ScreenProvider>
                    <DeviceProvider device={device}>
                        { /* A bus is drawn with the name and colour the app keeps for it */ }
                        <FallbackProvider>
                            <main>{ children }</main>
                        </FallbackProvider>
                    </DeviceProvider>
                </ScreenProvider>
            </LanguageProvider>
        </ThemeProvider>
    </MemoryRouter>,
);


const renderFeed = (device, fxId, linkToFx = false) => renderIn(device, (
    <FxFeed fxId={fxId} linkToFx={linkToFx} />
));


// Picks a bus for the left side of an FX, the way the FX page does
const AssignLeft = ({ fxId, busId }) => {
    const { has, set } = useFxInsertLeft(fxId);
    useEffect(() => { if (has) set(busId); }, [has, set, busId]);
    return null;
};


// Writes which FX a bus feeds, for the test to read
const FedFx = ({ busId }) => {
    const { fxIds } = useBusFeedsFx(busId);
    return <span>{ `fed:${fxIds.join(',')}` }</span>;
};


describe('where an FX gets its signal, against the virtual X32', () => {
    useVirtualX32();

    let device;

    beforeAll(async () => {
        window.matchMedia = () => ({
            matches: false,
            media: '',
            addEventListener: () => {},
            removeEventListener: () => {},
            addListener: () => {},
            removeListener: () => {},
            dispatchEvent: () => false,
        });
        await translationInitialize('en');
        device = await connectToVirtualX32();
    });

    afterEach(() => {
        cleanup();
    });

    afterAll(async () => {
        if (device) await device.dispose();
    });

    it('names what feeds an FX fed by a bus, and where it returns', async () => {
        renderFeed(device, FX_1);
        // Mix 9 on both sides, named once, then the Effect buses 1L and 1R, each a button
        // that opens the bus
        await waitFor(() => {
            expect(screen.getAllByRole('button')).toHaveLength(3);
        }, { timeout: 8000 });
        expect(screen.getByText('→')).toBeInTheDocument();
    });

    it('names the bus an FX sits on', async () => {
        renderFeed(device, FX_5);
        // Mix 1 alone: the mode is said next to it, not again here
        await waitFor(() => {
            expect(screen.getAllByRole('button')).toHaveLength(1);
        }, { timeout: 8000 });
        expect(screen.queryByText('Inserted')).not.toBeInTheDocument();
    });

    // Set to its insert with no bus holding it, as the capture left every FX. The warning says
    // what is missing, and the buses it returns into still open.
    it('says what is missing, and still opens where it returns', async () => {
        renderFeed(device, FX_3);
        await waitFor(() => {
            expect(screen.getByText('No bus assigned')).toBeInTheDocument();
        }, { timeout: 8000 });
        expect(screen.getAllByRole('button')).toHaveLength(2);
    });

    it('opens the FX from the warning where it is shown elsewhere', async () => {
        renderFeed(device, FX_3, true);
        await waitFor(() => {
            expect(screen.getByRole('button', { name: /No bus assigned/ }))
                .toBeInTheDocument();
        }, { timeout: 8000 });
    });

    it('says an insert only FX waits for a bus, without warning', async () => {
        renderFeed(device, FX_6);
        await waitFor(() => {
            expect(screen.getByText('No bus assigned')).toBeInTheDocument();
        }, { timeout: 8000 });
    });

    it('offers the same two modes', async () => {
        renderIn(device, (
            <>
                <ModeSelect fxId={FX_1} />
                <ModeSelect fxId={FX_3} />
            </>
        ));
        await waitFor(() => {
            expect(screen.getByText('Receives from mix bus')).toBeInTheDocument();
            expect(screen.getByText('Inserted in bus')).toBeInTheDocument();
        }, { timeout: 8000 });
    });

    // It still shows its mode, so the screen says why there is nothing else to pick
    it('shows an insert only FX in its one mode, with nothing else to pick', async () => {
        renderIn(device, <ModeSelect fxId={FX_5} />);
        const trigger = await screen.findByRole('button', { name: 'Inserted in bus' }, { timeout: 8000 });
        fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
        fireEvent.click(trigger);
        await waitFor(() => {
            expect(screen.getAllByRole('menuitem').map(item => item.textContent))
                .toEqual(['Inserted in bus']);
        }, { timeout: 8000 });
    });

    // An insert does nothing until the bus switches it on, and nobody assigns one to leave
    // it off, so assigning it switches it on
    it('switches the bus insert on when the FX is assigned to it', async () => {
        const { bus, fx } = device.features;
        bus.insert.on.set(CHANNEL_6, false);
        await wait(OSC_SETTLE_MS);
        renderIn(device, <AssignLeft fxId={FX_4} busId={CHANNEL_6} />);
        await waitFor(async () => {
            expect(await featureGet(bus.insert.on, CHANNEL_6)).toBe(true);
        }, { timeout: 8000 });
        fx.insert.left.set(FX_4, null);
        bus.insert.on.set(CHANNEL_6, false);
        await wait(OSC_SETTLE_MS);
    });

    // A bus does not send to an FX, so its sends never say it feeds one; the FX's source does
    it('knows which FX a bus feeds as their source', async () => {
        renderIn(device, (
            <>
                <FedFx busId={MIX_9} />
                <FedFx busId={MIX_2} />
            </>
        ));
        await waitFor(() => {
            expect(screen.getByText('fed:0')).toBeInTheDocument();
        }, { timeout: 8000 });
        expect(screen.getByText('fed:')).toBeInTheDocument();
    });

    it('marks a bus that holds the FX with its insert off', async () => {
        const { bus } = device.features;
        renderFeed(device, FX_5);
        await waitFor(() => {
            expect(screen.getAllByRole('button')).toHaveLength(1);
        }, { timeout: 8000 });
        expect(document.querySelector('main svg')).toBeNull();
        bus.insert.on.set(MIX_1, false);
        await waitFor(() => {
            expect(document.querySelector('main svg')).not.toBeNull();
        }, { timeout: 8000 });
        bus.insert.on.set(MIX_1, true);
        await wait(OSC_SETTLE_MS);
    });
});
