// Requirements
import { useCallback, useMemo } from 'react';
import { useBusIcon, useBusIconResetAll } from '@magical-mixing/mixers-react';
import {
    useFallbackIcons, useFallbackIcon, FallbackIcon, iconOptions,
} from '../shared/icon';


// Exported
export const useFallbackBusIcons = () => {
    const { iconsReset } = useFallbackIcons('bus');
    const { resetAll } = useBusIconResetAll();

    const iconsResetFinal = useCallback(async () => {
        iconsReset();
        await resetAll();
    }, [iconsReset, resetAll]);

    return { iconsReset: iconsResetFinal };
};


export const useFallbackBusIcon = (busId) => {
    const {
        has, value: deviceValue, set: deviceSet, options: deviceOptions,
    } = useBusIcon(busId);
    const fallback = useFallbackIcon('bus', busId);

    const noneId = useMemo(() => deviceOptions.find(o => o.name === 'none')?.id,
        [deviceOptions]);

    // A picture the console has replaces the local one. While the console is on
    // the empty picture, the local one shows, including pictures the console
    // does not have.
    const value = useMemo(() => {
        if (!has || noneId === undefined || deviceValue === undefined || deviceValue === noneId) {
            return fallback.value;
        }
        return deviceOptions[deviceValue]?.name || fallback.value;
    }, [has, deviceValue, deviceOptions, noneId, fallback.value]);

    const set = useCallback((id) => {
        fallback.set(id);
        if (!has || noneId === undefined) return;
        const found = deviceOptions.find(o => o.name === id);
        deviceSet(found ? found.id : noneId);
    }, [has, noneId, deviceOptions, deviceSet, fallback]);

    if (!has) return fallback;

    return {
        has: true, value, set, options: iconOptions,
    };
};


export const FallbackBusIcon = ({
    busId, width, height, color, onClick, to, monochrome = false,
}) => {
    const { has, value } = useFallbackBusIcon(busId);
    return (
        <FallbackIcon
            has={has}
            value={value}
            width={width}
            height={height}
            color={color}
            monochrome={monochrome}
            onClick={onClick}
            to={to}
        />
    );
};
