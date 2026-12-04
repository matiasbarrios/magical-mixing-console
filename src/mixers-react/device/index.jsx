// Requirements
import { createContext, useContext, useMemo } from 'react';
import { useHasGet } from '../helpers/hasGet';
import { ChangesProvider } from '../helpers/changes';


// Exported
export const DeviceContext = createContext({});


export const DeviceProvider = ({ device, children }) => {
    const state = useMemo(() => ({ ...device }), [device]);

    return (
        <DeviceContext.Provider value={state}>
            <ChangesProvider features={device?.features}>
                {children}
            </ChangesProvider>
        </DeviceContext.Provider>
    );
};


// Straight from the context, not through useDevice: the connection page renders outside
// the provider, where useDevice logs a failed has() for online and halted.
export const useDeviceFamily = () => useContext(DeviceContext).family ?? null;


// Apart from useDevice: it changes every percent while a screen fills, and everything that
// reads useDevice would redraw with it.
export const useDeviceLoadingPercent = () => {
    const { loadingProgress } = useContext(DeviceContext);
    const [, percent] = useHasGet(loadingProgress);
    return percent ?? 0;
};


export const useDevice = () => {
    const {
        deviceId, ip, port, name, model, brand, family, firmware,
        online, halted, loading, loadingFull, connect, halt, resume, disconnect, dispose,
    } = useContext(DeviceContext);

    const [, isOnline] = useHasGet(online);
    const [, isHalted] = useHasGet(halted);
    // Something on screen waits for its first value from the desk. Not the background check
    // of a remount, which has a value to show meanwhile.
    const [, isLoading] = useHasGet(loading);
    // Everything on screen was cleared at once (connecting, a scene), not one screen filling in.
    const [, isLoadingFull] = useHasGet(loadingFull);

    return {
        deviceId,
        ip,
        port,
        name,
        model,
        brand,
        family,
        firmware,
        isOnline,
        isHalted,
        isLoading: !!isLoading && isOnline && !isHalted,
        isLoadingFull: !!isLoadingFull,
        disabled: !isOnline || isHalted, // For ease of use

        connect,
        halt,
        resume,
        disconnect,
        dispose,
    };
};
