import { describe, expect, it } from 'vitest';
import {
    buildBusPath,
    busTabUpgrade,
    rememberBusTab,
    resolveBusViewTab,
} from '@magical-mixing/console/gui/pages/bus/view/useBusViewTab.js';


const channelTabs = [
    { id: 'source' },
    { id: 'to' },
    { id: 'eq' },
    { id: 'outputs' },
];

const mainTabs = [
    { id: 'from' },
    { id: 'to' },
    { id: 'outputs' },
];


describe('resolveBusViewTab', () => {
    it('uses the tab remembered for that bus type', () => {
        const memory = { channel: 'eq', main: 'outputs' };

        expect(resolveBusViewTab({
            tabs: channelTabs,
            memory,
            busType: 'channel',
            defaultTab: 'source',
        })).toBe('eq');

        expect(resolveBusViewTab({
            tabs: mainTabs,
            memory,
            busType: 'main',
            defaultTab: 'from',
        })).toBe('outputs');
    });

    it('remembers reception for the type that used it', () => {
        expect(resolveBusViewTab({
            tabs: mainTabs,
            memory: { main: 'from' },
            busType: 'main',
            defaultTab: 'from',
        })).toBe('from');
    });

    it('ignores a legacy string and falls back to the default', () => {
        expect(resolveBusViewTab({
            tabs: channelTabs,
            memory: 'outputs',
            busType: 'channel',
            defaultTab: 'source',
        })).toBe('source');
    });

    it('keeps a url tab this bus has', () => {
        expect(resolveBusViewTab({
            urlTab: 'to',
            tabs: channelTabs,
            memory: { channel: 'eq' },
            busType: 'channel',
            defaultTab: 'source',
        })).toBe('to');
    });

    it('opens the tab a link asks for over the remembered one', () => {
        expect(buildBusPath(0, 'insert')).toBe('/bus/0?openTab=insert');
        expect(resolveBusViewTab({
            openTab: 'eq',
            urlTab: 'to',
            tabs: channelTabs,
            memory: { channel: 'outputs' },
            busType: 'channel',
            defaultTab: 'source',
        })).toBe('eq');
    });

    // The bus's tabs appear as the desk answers: until the asked one does, the page shows
    // another, and the hook keeps the request in the address to switch when it appears
    it('shows another tab while the one a link asks for has not appeared', () => {
        expect(resolveBusViewTab({
            openTab: 'fx',
            tabs: channelTabs,
            memory: { channel: 'eq' },
            busType: 'channel',
            defaultTab: 'source',
        })).toBe('eq');
    });

    it('falls back to the type memory when the url tab is not on this bus', () => {
        expect(resolveBusViewTab({
            urlTab: 'source',
            tabs: mainTabs,
            memory: { main: 'outputs' },
            busType: 'main',
            defaultTab: 'from',
        })).toBe('outputs');
    });

    it('uses the default when that type has no memory', () => {
        expect(resolveBusViewTab({
            tabs: channelTabs,
            memory: { main: 'outputs' },
            busType: 'channel',
            defaultTab: 'source',
        })).toBe('source');

        expect(resolveBusViewTab({
            tabs: channelTabs,
            memory: null,
            busType: 'channel',
            defaultTab: 'source',
        })).toBe('source');
    });

    it('does not pick a default before settings have been read', () => {
        expect(resolveBusViewTab({
            tabs: channelTabs,
            memory: undefined,
            busType: 'channel',
            defaultTab: 'source',
        })).toBeUndefined();
    });
});


describe('rememberBusTab', () => {
    it('stores the tab on its type, including reception', () => {
        expect(rememberBusTab({}, 'main', 'from')).toEqual({ main: 'from' });
    });

    it('replaces a legacy string with a map for the type being saved', () => {
        expect(rememberBusTab('outputs', 'channel', 'source')).toEqual({ channel: 'source' });
    });

    it('keeps other types when one type changes', () => {
        expect(rememberBusTab(
            { channel: 'eq', main: 'from' },
            'channel',
            'source',
        )).toEqual({ channel: 'source', main: 'from' });
    });

    it('does not write when the type already has that tab', () => {
        expect(rememberBusTab({ channel: 'eq' }, 'channel', 'eq')).toBeNull();
        expect(rememberBusTab({ channel: 'eq' }, 'channel', '')).toBeNull();
    });
});


// The tab was called input before it became source. Links and remembered tabs from then
// still have to open it.
describe('busTabUpgrade', () => {
    it('opens the source tab for the old input id', () => {
        expect(busTabUpgrade('input')).toBe('source');
    });

    it('leaves every other tab alone', () => {
        expect(busTabUpgrade('eq')).toBe('eq');
    });

    it('honours a remembered input tab', () => {
        expect(resolveBusViewTab({
            tabs: channelTabs,
            memory: { channel: 'input' },
            busType: 'channel',
            defaultTab: 'to',
        })).toBe('source');
    });
});
