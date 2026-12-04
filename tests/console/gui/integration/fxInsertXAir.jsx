// @vitest-environment happy-dom
import {
    cleanup, fireEvent, render, screen, waitFor, within,
} from '@testing-library/react';
import {
    afterAll, afterEach, beforeAll, describe, expect, it,
} from 'vitest';
import { MemoryRouter } from 'react-router';
import { DeviceProvider } from '@magical-mixing/mixers-react';
import { translationInitialize } from '@magical-mixing/console/gui/components/language/translations/index.js';
import { LanguageProvider } from '@magical-mixing/console/gui/components/language/index.jsx';
import { ThemeProvider } from '@magical-mixing/console/gui/components/theme.jsx';
import { ScreenProvider } from '@magical-mixing/console/gui/components/base/screen.jsx';
import { FallbackProvider } from '@magical-mixing/console/gui/components/fallback/context.jsx';
import { LabelControlTable } from '@magical-mixing/console/gui/components/base/labelControlTable.jsx';
import Insert from '@magical-mixing/console/gui/pages/fx/view/insert.jsx';
import {
    connectToVirtualX18, featureGet, wait, OSC_SETTLE_MS,
} from '../../../helpers/integration.js';
import { useVirtualX18 } from '../../../mixers/integration/bus/setup.js';

const FX_1 = 0;
const CHANNEL_1 = 0;


const renderInsert = device => render(
    <MemoryRouter>
        <ThemeProvider>
            <LanguageProvider>
                <ScreenProvider>
                    <DeviceProvider device={device}>
                        <FallbackProvider>
                            <LabelControlTable.List>
                                <Insert fxId={FX_1} />
                            </LabelControlTable.List>
                        </FallbackProvider>
                    </DeviceProvider>
                </ScreenProvider>
            </LanguageProvider>
        </ThemeProvider>
    </MemoryRouter>,
);


describe('taking an FX off a bus from the FX page, against the virtual X Air', () => {
    useVirtualX18();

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
        device = await connectToVirtualX18();
    });

    afterEach(() => {
        cleanup();
    });

    afterAll(async () => {
        if (device) await device.dispose();
    });

    it('leaves the side unassigned when Unassigned is picked', async () => {
        const { fx } = device.features;
        fx.insert.left.set(FX_1, CHANNEL_1);
        await wait(OSC_SETTLE_MS);
        expect(await featureGet(fx.insert.left, FX_1)).toBe(CHANNEL_1);

        renderInsert(device);
        const left = await screen.findByText('Left', {}, { timeout: 8000 });
        let row = left;
        while (row && row.tagName !== 'TR') row = row.parentElement;
        const trigger = await waitFor(() => {
            const button = within(row).getAllByRole('button')
                .find(b => b.getAttribute('aria-haspopup') === 'menu');
            expect(button).toBeTruthy();
            return button;
        }, { timeout: 8000 });
        fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
        fireEvent.click(trigger);
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Unassigned' }, { timeout: 8000 }));

        await waitFor(async () => {
            expect(await featureGet(fx.insert.left, FX_1)).toBeNull();
        }, { timeout: 8000 });
    });
});
