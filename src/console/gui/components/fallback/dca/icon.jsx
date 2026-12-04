// Requirements
import { useCallback, useContext, useMemo } from 'react';
import { useDcaIcon, useDcaIconResetAll } from '@magical-mixing/mixers-react';
import {
    useFallbackIcons, useFallbackIcon, FallbackIcon, iconOptions,
} from '../shared/icon';
import { FallbackContext } from '../context';


// Exported
export const useFallbackDcaIcon = (dcaId) => {
    const { dcaOptions } = useContext(FallbackContext);
    const {
        has, value: deviceValue, set: deviceSet, options: deviceOptions,
    } = useDcaIcon(dcaId);
    const fallback = useFallbackIcon('dca', dcaId);

    const noneId = useMemo(() => deviceOptions.find(o => o.name === 'none')?.id,
        [deviceOptions]);
    const isVirtual = !!dcaOptions?.find(o => o.id === dcaId);

    // A picture the console has replaces the local one. While the console is on the
    // empty picture, the local one shows, including pictures the console does not have.
    // A DCA the console does not have keeps its picture entirely in the app.
    const value = useMemo(() => {
        if (isVirtual || !has || noneId === undefined
            || deviceValue === undefined || deviceValue === noneId) {
            return fallback.value;
        }
        return deviceOptions[deviceValue]?.name || fallback.value;
    }, [isVirtual, has, deviceValue, deviceOptions, noneId, fallback.value]);

    const set = useCallback((id) => {
        fallback.set(id);
        if (isVirtual || !has || noneId === undefined) return;
        const found = deviceOptions.find(o => o.name === id);
        deviceSet(found ? found.id : noneId);
    }, [isVirtual, has, noneId, deviceOptions, deviceSet, fallback]);

    if (isVirtual || !has) return fallback;

    return {
        has: true, value, set, options: iconOptions,
    };
};


// Exported
export const useFallbackDcaIcons = () => {
    const { iconsReset } = useFallbackIcons('dca');
    const { resetAll } = useDcaIconResetAll();

    const iconsResetFinal = useCallback(async () => {
        iconsReset();
        await resetAll();
    }, [iconsReset, resetAll]);

    return { iconsReset: iconsResetFinal };
};


export const FallbackDcaIconUse = ({ dcaId, children }) => {
    const bridged = useFallbackDcaIcon(dcaId);
    return children(bridged);
};


export const FallbackDcaIcon = ({
    dcaId, width, height, color, onClick, to,
}) => (
    <FallbackDcaIconUse dcaId={dcaId}>
        {({ has, value }) => (
            <FallbackIcon
                has={has}
                value={value}
                width={width}
                height={height}
                color={color}
                onClick={onClick}
                to={to}
            />
        )}
    </FallbackDcaIconUse>
);
