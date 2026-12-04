// Requirements
import { Buffer } from 'buffer';
import {
    udpSocketOpen,
    udpSocketClose,
    udpMessageSend,
    onUDPMessageReceived,
    onUDPSocketError,
} from './helpers/udp.js';
import { cacheLoad, cacheSave } from './helpers/cache.js';
import { dataDirSet } from './helpers/files.js';
import { electronDataMigrate } from './helpers/migration.js';
import { settingsLoad, settingsSet } from './helpers/settings.js';
import {
    vaultsLoad, vaultLoad, vaultSave, vaultErase, vaultEdit, vaultReplace,
} from './helpers/vault.js';
import {
    virtualDeviceRun, virtualDeviceStop, virtualDeviceIsRunning,
    virtualDevicePause, virtualDeviceResume,
} from './helpers/virtual.js';


// Constants
// Page box at iPhone width. Default matches tinyjs.json "size".
const SHORTS_SIZE = [393, 699];
const SQUARE_SIZE = [393, 393];
const DEFAULT_SIZE = [1050, 680];
const scale = (factor, [width, height]) => [Math.round(width * factor), Math.round(height * factor)];


// Variables
let appHandle = null;

let dataReady = null;


// Internal
const appSet = (app) => {
    if (appHandle) return;
    appHandle = app;
    dataDirSet(app.paths.data);
    dataReady = electronDataMigrate(app.paths.data);
};


// Page calls are tiny.api.call(name, { args: [...] }), spread into the helper
const handler = fn => ({ args = [] } = {}, app) => {
    appSet(app);
    return fn(...args);
};


// Settings and vaults wait for the Electron migration, or they'd create defaults first
const dataHandler = fn => async ({ args = [] } = {}, app) => {
    appSet(app);
    await dataReady;
    return fn(...args);
};


const onUDPError = (error, socketId) => {
    appHandle?.push('mmc.udpError', { error: String(error?.message ?? error), socketId });
};


const udpMessageReceived = socketId => (buffer, address, port) => {
    appHandle?.push('mmc.udp', {
        socketId,
        data: buffer.toString('base64'),
        address,
        port,
    });
};


// Dev runs under the tinyjs runtime (tjs). A packaged app does not.
const isDevBackend = () => {
    const base = tjs.exePath.split(/[/\\]/).pop().toLowerCase();
    return base === 'tjs' || base === 'tjs.exe';
};


const windowResize = (app, [width, height]) => {
    app.setSize(width, height);
    app.window('main').center();
};


// The save panel fades out after it returns; capturing at once catches it.
const SAVE_PANEL_FADE_MS = 300;

// macOS only. Window x/y is the frame's top-left; the page sits below the title bar.
const screenshotSave = async (app) => {
    const path = await app.dialog.saveFile({ types: ['png'], name: 'mmc' });
    if (!path) return;
    const { x, y, width, height, outer } = await app.window('main').getState();
    const top = y + outer.height - height;
    await new Promise(resolve => setTimeout(resolve, SAVE_PANEL_FADE_MS));
    const capture = tjs.spawn(['screencapture', '-x', '-R', `${x},${top},${width},${height}`, path]);
    const { exit_status: status } = await capture.wait();
    if (status !== 0) console.log(`screencapture exited with ${status}`);
};


// Exported
export const api = {
    'mmc.devLog': handler((level, text) => {
        if (!isDevBackend()) return;
        console.log(`[webview ${level}] ${text}`);
    }),

    'mmc.networkInterfaces': handler(() => tjs.system.networkInterfaces),

    'mmc.udpSocketOpen': handler(async (bindAddress, port, enableBroadcast) => {
        const socketId = await udpSocketOpen(bindAddress, port, enableBroadcast);
        onUDPMessageReceived(udpMessageReceived(socketId), socketId);
        onUDPSocketError(onUDPError, socketId);
        return socketId;
    }),
    'mmc.udpMessageSend': handler((socketId, address, port, base64) => {
        udpMessageSend(
            socketId, address, port, Buffer.from(base64, 'base64'), onUDPError
        );
    }),
    'mmc.udpSocketClose': handler(udpSocketClose),

    'mmc.settingsLoad': dataHandler(settingsLoad),
    'mmc.settingsSet': dataHandler(settingsSet),

    'mmc.vaultsLoad': dataHandler(vaultsLoad),
    'mmc.vaultLoad': dataHandler(vaultLoad),
    'mmc.vaultSave': dataHandler(vaultSave),
    'mmc.vaultErase': dataHandler(vaultErase),
    'mmc.vaultEdit': dataHandler(vaultEdit),
    'mmc.vaultReplace': dataHandler(vaultReplace),

    'mmc.cacheLoad': dataHandler(cacheLoad),
    'mmc.cacheSave': dataHandler(cacheSave),

    'mmc.virtualDeviceRun': handler(virtualDeviceRun),
    'mmc.virtualDeviceStop': handler(virtualDeviceStop),
    'mmc.virtualDeviceIsRunning': handler(virtualDeviceIsRunning),
    'mmc.virtualDevicePause': handler(virtualDevicePause),
    'mmc.virtualDeviceResume': handler(virtualDeviceResume),
};


export const init = (app) => {
    appSet(app);
    if (!isDevBackend()) return;
    app.menu.set([{
        title: 'Developer',
        items: [
            { id: 'window-shorts', label: 'Shorts (9:16)' },
            { id: 'window-square-x1-5', label: 'Post ×1.5 (1:1)' },
            { id: 'window-default', label: 'Default size' },
            { id: 'window-screenshot', label: 'Screenshot…' },
        ],
    }]);
};


export const onMenu = async (id, app) => {
    if (id === 'window-shorts') windowResize(app, SHORTS_SIZE);
    if (id === 'window-square-x1-5') windowResize(app, scale(1.5, SQUARE_SIZE));
    if (id === 'window-default') windowResize(app, DEFAULT_SIZE);
    if (id === 'window-screenshot') await screenshotSave(app);
};
