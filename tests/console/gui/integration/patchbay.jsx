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
import { HeaderTrail, HeaderTrailCenter, HeaderTrailProvider } from '@magical-mixing/console/gui/components/layout/headerTrail/index.jsx';
import { ScreenProvider } from '@magical-mixing/console/gui/components/base/screen.jsx';
import Patchbay from '@magical-mixing/console/gui/pages/patchbay/index.jsx';
import { featureGet, wait, OSC_SETTLE_MS } from '../../../helpers/integration.js';
import { connectToVirtualX32, useVirtualX32 } from '../../../helpers/virtualX32.js';

// The header gives its centre the room left between its two sides, and nothing has a
// size here
const HEADER_CENTER_WIDTH = 720;

// A hundred and ten rows of two shapes can look right in the driver and draw nothing, so
// this asks the screen: the names, the source each row shows, and what reaches the desk on
// a change.

// Every tab label is in the header twice over, measured off screen and again in the menu,
// so what the page says is asked for inside the page.
const page = () => within(document.querySelector('main'));


const rowOf = (label) => {
    let node = page().getByText(label);
    while (node && node.tagName !== 'TR') node = node.parentElement;
    return node;
};


// A run that feeds the Buses also has the chevron that opens its chain, so the source is
// the row's one button that opens a menu
const sourceButtonOn = label => within(rowOf(label)).getAllByRole('button')
    .find(b => b.getAttribute('aria-haspopup') === 'menu');


const sourceShownOn = label => sourceButtonOn(label).textContent;


// The tab bar measures itself, and nothing has a width here, so it collapses into a menu
// showing only the tab it is on. Either way of reaching one is the user's.
const openTab = async (name) => {
    const shown = screen.queryByRole('tab', { name });
    if (shown) {
        fireEvent.click(shown);
        return;
    }
    fireEvent.click(document.querySelector('[aria-haspopup="menu"]'));
    fireEvent.click(await screen.findByRole('menuitem', { name }, { timeout: 8000 }));
};


// A chain's Output opens its own screen, so the page needs a router to navigate from
const renderPage = device => render(
    <MemoryRouter>
        <ThemeProvider>
            <LanguageProvider>
                <ScreenProvider>
                    <DeviceProvider device={device}>
                        <HeaderTrailProvider>
                            { /* The header is where this screen puts its name and tabs */ }
                            <HeaderTrail />
                            <HeaderTrailCenter width={HEADER_CENTER_WIDTH} />
                            <main>
                                <Patchbay />
                            </main>
                        </HeaderTrailProvider>
                    </DeviceProvider>
                </ScreenProvider>
            </LanguageProvider>
        </ThemeProvider>
    </MemoryRouter>,
);


describe('the patchbay screen against the virtual X32', () => {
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

    // A tab with more than one section keeps its headings; one with a single section does
    // not repeat the tab's name. The In tab shows one input patch, the one in use until
    // another is picked.
    it('draws every point, grouped the way the signal runs', async () => {
        renderPage(device);

        await waitFor(() => {
            expect(page().getByText('In 1-8')).toBeInTheDocument();
        }, { timeout: 8000 });

        expect(page().getByRole('button', { name: 'Rec' })).toBeInTheDocument();
        expect(page().queryByText('Playback in 1-8')).not.toBeInTheDocument();
        // Runs named after the PatchInOut they carry, as a bus's Source names them
        expect(page().getByText('In 25-32')).toBeInTheDocument();
        expect(page().getByText('Aux 1-6')).toBeInTheDocument();
        expect(page().queryByText('AES out B 41-48')).not.toBeInTheDocument();

        await openTab('Out');
        ['AES A', 'AES B', 'Card', 'XLR'].forEach((heading) => {
            expect(page().getByText(heading)).toBeInTheDocument();
        });
        // A port says what is plugged into it. Port A has a stage box and is open; port B
        // has nothing and starts closed, until somebody opens it. Each port is a read of its
        // own, so B can answer well after A.
        await waitFor(() => {
            expect(page().getByText('S16')).toBeInTheDocument();
            expect(page().getByText('AES out A 41-48')).toBeInTheDocument();
            expect(page().getByText('Not connected')).toBeInTheDocument();
        }, { timeout: 8000 });
        expect(page().queryByText('AES out B 41-48')).not.toBeInTheDocument();
        fireEvent.click(within(page().getByText('AES B').parentElement).getByRole('button'));
        expect(page().getByText('AES out B 41-48')).toBeInTheDocument();
        expect(page().getByText('XLR out 13-16')).toBeInTheDocument();

        // Eighty of the points are single signals, and none has a tab: they show under the
        // runs that use them
        expect(screen.queryByRole('tab', { name: 'Custom in' })).not.toBeInTheDocument();
        expect(screen.queryByRole('tab', { name: 'Custom out' })).not.toBeInTheDocument();
    });

    // The desk ships wired to itself, and the second patch is standing by on the card
    it('shows what each point is wired to', async () => {
        renderPage(device);

        await waitFor(() => {
            expect(page().getByText('In 1-8')).toBeInTheDocument();
        }, { timeout: 8000 });

        // Every point is a read of its own and they go out paced, so the rows down the
        // page fill well after the first one. A point still waiting reads empty, never
        // 'Off'.
        await waitFor(() => {
            expect(sourceShownOn('In 1-8')).toBe('Preamp 1-8');
            expect(sourceShownOn('In 17-24')).toBe('Preamp 17-24');
        }, { timeout: 8000 });

        await openTab('Out');
        await waitFor(() => {
            // An Out is the Patchbay's, and says so in front, with a separator that has no text
            expect(sourceShownOn('XLR out 1-4')).toBe('PatchbayOut 1-4');
            expect(sourceShownOn('XLR out 5-8')).toBe('PatchbayOut 5-8');
        }, { timeout: 8000 });
    });

    it('writes a new source through to the desk', async () => {
        renderPage(device);

        await waitFor(() => {
            expect(sourceShownOn('In 9-16')).toBe('Preamp 9-16');
        }, { timeout: 8000 });

        // The choices come grouped by family, and the card's are a submenu of their own
        fireEvent.click(sourceButtonOn('In 9-16'));
        const family = await screen.findByRole('menuitem', { name: 'Card' }, { timeout: 8000 });
        fireEvent.keyDown(family, { key: 'ArrowRight' });
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Card 9-16' }, { timeout: 8000 }));

        await wait(OSC_SETTLE_MS);
        const { patchbay } = device.features;
        const point = patchbay.options.find(o => o.type === 'input' && o.number === '9-16' && !o.playback);
        const wanted = patchbay.source.options(point.id).find(o => o.name === 'Card 9-16');
        expect(await featureGet(patchbay.source, point.id)).toBe(wanted.id);

        await waitFor(() => {
            expect(sourceShownOn('In 9-16')).toBe('Card 9-16');
        }, { timeout: 8000 });

        const shipped = patchbay.source.defaultOption(point.id);
        patchbay.source.set(point.id, shipped.id);
        await wait(OSC_SETTLE_MS);
    });

    // Looking at the second patch does not put it in use, so it can be got ready first
    it('shows the second input patch when it is picked, and offers to use it', async () => {
        renderPage(device);

        await waitFor(() => {
            expect(page().getByRole('button', { name: 'Playback' })).toBeInTheDocument();
        }, { timeout: 8000 });

        fireEvent.click(page().getByRole('button', { name: 'Playback' }));

        await waitFor(() => {
            expect(page().getByText('Playback in 1-8')).toBeInTheDocument();
        }, { timeout: 8000 });
        expect(page().queryByText('In 1-8')).not.toBeInTheDocument();
        expect(page().getByRole('button', { name: 'Select this' })).toBeInTheDocument();
        // The second patch is standing by on the card, which is what it is for
        await waitFor(() => {
            expect(sourceShownOn('Playback in 9-16')).toBe('Card 9-16');
            expect(sourceShownOn('Playback aux 1-6')).toBe('Card 1-4');
        }, { timeout: 8000 });
    });

    it('opens a run leaving the desk onto its Outputs', async () => {
        renderPage(device);

        await waitFor(() => {
            expect(page().getByText('In 1-8')).toBeInTheDocument();
        }, { timeout: 8000 });
        await openTab('Out');
        await waitFor(() => {
            expect(page().getByText('XLR out 1-4')).toBeInTheDocument();
        }, { timeout: 8000 });

        const run = rowOf('XLR out 1-4');
        const toggle = within(run).getAllByRole('button')
            .find(b => b.getAttribute('aria-expanded') !== null);
        const rows = () => run.parentElement.querySelectorAll('tr').length;
        const closed = rows();
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        fireEvent.click(toggle);
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(rows()).toBe(closed + 4);
    });

    it('lists each Out, P16 and Aux with its polarity and tap, in the Out tab\'s configuration', async () => {
        renderPage(device);

        await waitFor(() => {
            expect(page().getByText('In 1-8')).toBeInTheDocument();
        }, { timeout: 8000 });
        await openTab('Out');

        // The tab opens on where each run is wired; how each Out carries its signal is apart
        await waitFor(() => {
            expect(page().getByRole('button', { name: 'Assignments' })).toBeInTheDocument();
        }, { timeout: 8000 });
        expect(page().queryByText('Out 16')).not.toBeInTheDocument();
        fireEvent.click(page().getByRole('button', { name: 'Configuration' }));
        expect(page().queryByText('XLR out 1-4')).not.toBeInTheDocument();

        await waitFor(() => {
            expect(page().getByText('Out 16')).toBeInTheDocument();
            expect(page().getByText('P16 16')).toBeInTheDocument();
            expect(page().getByText('Aux 6')).toBeInTheDocument();
        }, { timeout: 8000 });
        // Polarity, tap and, on an Out, the delay; nothing about where it goes. The meter's
        // peak marker is a button too, a nameless one that comes and goes with the signal.
        const controls = label => within(rowOf(label)).getAllByRole('button', { name: /\S/ });
        await waitFor(() => {
            expect(controls('Out 1').length).toBe(3);
            expect(controls('P16 1').length).toBe(2);
        }, { timeout: 8000 });
        expect(within(rowOf('Out 1')).getByRole('button', { name: 'Delay' })).toBeInTheDocument();
    });

    // A Custom in only matters once a run is set to it, so that is where it is offered
    it('offers the Custom in points a run on screen is set to', async () => {
        const { patchbay } = device.features;
        const point = patchbay.options.find(o => o.type === 'input' && o.number === '1-8' && !o.playback);
        const custom = patchbay.source.options(point.id).find(o => o.name === 'Custom in 1-8');
        patchbay.source.set(point.id, custom.id);
        await wait(OSC_SETTLE_MS);

        renderPage(device);

        await waitFor(() => {
            expect(page().getByText('Custom in')).toBeInTheDocument();
        }, { timeout: 8000 });
        expect(page().queryByText('Custom in 1')).not.toBeInTheDocument();

        const heading = page().getByText('Custom in').parentElement;
        fireEvent.click(within(heading).getByRole('button'));

        await waitFor(() => {
            expect(sourceShownOn('Custom in 1')).toBe('Card 1');
        }, { timeout: 8000 });
        expect(page().getByText('Custom in 8')).toBeInTheDocument();
        expect(page().queryByText('Custom in 9')).not.toBeInTheDocument();

        patchbay.source.set(point.id, patchbay.source.defaultOption(point.id).id);
        await wait(OSC_SETTLE_MS);
    });
});
