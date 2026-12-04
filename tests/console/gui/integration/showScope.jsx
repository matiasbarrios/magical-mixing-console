// @vitest-environment happy-dom
import {
    cleanup, fireEvent, render, screen, waitFor, within,
} from '@testing-library/react';
import {
    afterAll, afterEach, beforeAll, describe, expect, it,
} from 'vitest';
import { DeviceProvider } from '@magical-mixing/mixers-react';
import { translationInitialize } from '@magical-mixing/console/gui/components/language/translations/index.js';
import { LanguageProvider } from '@magical-mixing/console/gui/components/language/index.jsx';
import { ThemeProvider } from '@magical-mixing/console/gui/components/theme.jsx';
import { HeaderTrail, HeaderTrailCenter, HeaderTrailProvider } from '@magical-mixing/console/gui/components/layout/headerTrail/index.jsx';
import { ActiveDeviceSceneProvider } from '@magical-mixing/console/gui/components/activeScene.jsx';
import { ScreenProvider } from '@magical-mixing/console/gui/components/base/screen.jsx';
import Show from '@magical-mixing/console/gui/pages/show/index.jsx';
import { featureGet, wait } from '../../../helpers/integration.js';
import { connectToVirtualX32, useVirtualX32 } from '../../../helpers/virtualX32.js';

// The header gives its centre the room left between its two sides, and nothing has a
// size here
const HEADER_CENTER_WIDTH = 720;

// The desk stores what a recall must not touch and the app asks what it does, so the screen
// is one more place to get the inversion wrong. The virtual desk starts with the head amps
// safe.
const PREAMP = 'Preamp';
const CONFIGURATION = 'Configuration';


const rowOf = (label) => {
    let node = screen.getByText(label);
    while (node && !within(node).queryByRole('button')) node = node.parentElement;
    return node;
};


const indentOf = label => screen.getByText(label).parentElement.style.paddingLeft;


const cueRowOf = (label) => {
    let node = screen.getByText(label);
    while (node && node.style?.order === '') node = node.parentElement;
    return node;
};


// The tab bar measures itself, and nothing has a width here, so it collapses into a menu
// showing only the tab it is on. Either way of reaching one is the user's.
const openTab = async (name) => {
    const shown = screen.queryByRole('button', { name });
    if (shown) {
        fireEvent.click(shown);
        return;
    }
    fireEvent.click(document.querySelector('[aria-haspopup="menu"]'));
    fireEvent.click(await screen.findByRole('menuitem', { name }, { timeout: 8000 }));
};


const renderPage = device => render(
    <ThemeProvider>
        <LanguageProvider>
            <ScreenProvider>
                <DeviceProvider device={device}>
                    <ActiveDeviceSceneProvider>
                        <HeaderTrailProvider>
                            { /* The header is where this screen puts its name and tabs */ }
                            <HeaderTrail />
                            <HeaderTrailCenter width={HEADER_CENTER_WIDTH} />
                            <Show />
                        </HeaderTrailProvider>
                    </ActiveDeviceSceneProvider>
                </DeviceProvider>
            </ScreenProvider>
        </LanguageProvider>
    </ThemeProvider>,
);


describe('the show screen against the virtual X32', () => {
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
        if (!window.ResizeObserver) {
            window.ResizeObserver = class {
                observe() {}

                unobserve() {}

                disconnect() {}
            };
        }
        await translationInitialize('en');
        device = await connectToVirtualX32();
    });

    afterEach(() => {
        cleanup();
    });

    afterAll(async () => {
        if (device) await device.dispose();
    });

    // The slots the desk stores these in are not in running order, on purpose: what puts
    // a cue in its place is the number it carries, and nothing else can tell them apart.
    it('runs the cues in the order their numbers give, not the order they are stored in', async () => {
        renderPage(device);

        await waitFor(() => {
            expect(screen.getByText('Preshow')).toBeInTheDocument();
            expect(screen.getByText('Act one')).toBeInTheDocument();
        }, { timeout: 8000 });

        const order = label => Number(cueRowOf(label).style.order);

        expect(order('Preshow')).toBe(100);
        expect(order('Act one')).toBe(200);
        expect(order('Second song')).toBe(210);
        expect(order('Band intro')).toBe(211);
        expect(order('Encore')).toBe(300);

        expect(indentOf('Act one')).toBe('0rem');
        expect(indentOf('Second song')).not.toBe('0rem');

        // Nothing is drawn for the ninety five slots that hold no cue
        expect(screen.queryByText('1.0.1')).not.toBeInTheDocument();
    });

    it('says what each cue fires, and shows nothing where it fires nothing', async () => {
        renderPage(device);

        // Scene 0 is named Init on this desk, and snippet 0 is Solo up
        await waitFor(() => {
            expect(within(cueRowOf('Preshow')).getByText('Init')).toBeInTheDocument();
            expect(within(cueRowOf('Act one')).getByText('Opening')).toBeInTheDocument();
            expect(within(cueRowOf('Act one')).getByText('Solo up')).toBeInTheDocument();
        }, { timeout: 8000 });

        expect(within(cueRowOf('Preshow')).queryByText('Solo up')).not.toBeInTheDocument();
    });

    it('opens the showfile name from the header', async () => {
        renderPage(device);

        fireEvent.click(await screen.findByRole('button', { name: 'Autumn Tour' }, { timeout: 8000 }));

        expect(await screen.findByRole('dialog', {}, { timeout: 8000 })).toHaveTextContent('Show');
    });

    // Nothing to accept: the form writes as it is touched. On a slot that holds nothing
    // the number goes first, because it is what makes the row exist at all.
    it('writes a new cue as it is filled in, number first', async () => {
        const { show } = device.features;

        renderPage(device);
        await waitFor(() => {
            expect(screen.getByText('Preshow')).toBeInTheDocument();
        }, { timeout: 8000 });

        fireEvent.click(screen.getByRole('button', { name: 'Add' }));

        const field = await screen.findByPlaceholderText('Name', {}, { timeout: 8000 });
        fireEvent.change(field, { target: { value: 'Walk out' } });

        // The five slots that hold a cue run up to three, so the next one is four
        await waitFor(() => {
            expect(screen.getAllByText('Walk out').length).toBeGreaterThan(0);
        }, { timeout: 8000 });

        await wait(1200);
        expect(await featureGet(show.cue.order, 5)).toBe('4.0.0');
        expect(await featureGet(show.cue.name, 5)).toBe('Walk out');

        show.cue.erase(5);
        await wait(900);
    });

    it('draws a safe as out of scope, and takes it back', async () => {
        const { show } = device.features;

        renderPage(device);

        await openTab('Scenes');
        fireEvent.click(await screen.findByRole('button', { name: 'Scope' }, { timeout: 8000 }));

        await waitFor(() => {
            expect(rowOf(PREAMP)).toHaveTextContent('No');
            expect(rowOf(CONFIGURATION)).toHaveTextContent('Yes');
        }, { timeout: 8000 });

        fireEvent.click(within(rowOf(PREAMP)).getByRole('button'));

        await waitFor(() => {
            expect(rowOf(PREAMP)).toHaveTextContent('Yes');
        }, { timeout: 8000 });

        await wait(1200);
        const preampId = show.scope.options.find(o => o.category === 'preamp').id;
        expect(await featureGet(show.scope.on, preampId)).toBe(true);
    });
});
