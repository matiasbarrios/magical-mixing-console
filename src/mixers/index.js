// Requirements
import { cacheStoreSetProvider } from './helpers/cacheStore.js';
import { lanSetProvider } from './helpers/lan.js';
import { fromBuffer, toBuffer } from './helpers/osc.js';
import {
    udpOSCSetProvider, udpOSCSetCacheConfig, udpOSCSetMetersTimeFactor,
} from './controllers/udpOSC/index.js';


// Exported
export const oscFromBuffer = fromBuffer;


export const oscToBuffer = toBuffer;


export { searchNew } from './devices/search.js';


export const mixersMetersTimeFactorSet = udpOSCSetMetersTimeFactor;


export const mixersInitialize = ({
    getLANBroadcastAddress,
    getLocalAddressForIP,
    udpSocketOpen,
    udpSocketClose,
    udpMessageSend,
    onUDPMessageReceived,
    onUDPError,
    cacheMaxEntries,
    cacheLoad,
    cacheSave,
}) => {
    cacheStoreSetProvider({ cacheLoad, cacheSave });

    lanSetProvider({
        getLANBroadcastAddress,
        getLocalAddressForIP,
    });
    udpOSCSetProvider({
        udpSocketOpen,
        udpSocketClose,
        udpMessageSend,
        onUDPMessageReceived,
        onUDPError,
    });
    if (cacheMaxEntries != null) {
        udpOSCSetCacheConfig({ maxEntries: cacheMaxEntries });
    }
};
