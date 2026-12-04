// Requirements
import {
    useCallback, useContext, useEffect, useState,
} from 'react';
import { DeviceContext } from '..';
import { hasGet } from '../../helpers/feature';
import { useHas } from '../../helpers/has';
import { useHasGet } from '../../helpers/hasGet';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useOptions } from '../../helpers/options';


// Exported
export const usePatchbayPatchOutIn = () => {
    const { features: { patchbay: { patchOutIn } } } = useContext(DeviceContext);

    const has = useHas(patchOutIn);

    const { options } = patchOutIn;
    const get = useCallback(patchOutInId => options.find(o => o.id === patchOutInId), [options]);

    return { has, options, get };
};


export const usePatchbayPatchOutInSource = (patchOutInId) => {
    const { features: { patchbay: { patchOutIn: { source } } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(source, patchOutInId);
    const options = useOptions(source, patchOutInId);
    const get = useCallback(id => options.find(o => o.id === id), [options]);

    return {
        has, value, set, options, get,
    };
};


export const usePatchbayPatchOutInTap = (patchOutInId) => {
    const { features: { patchbay: { patchOutIn: { tap } } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(tap, patchOutInId);
    const options = useOptions(tap, patchOutInId);
    const get = useCallback(id => options.find(o => o.id === id), [options]);

    return {
        has, value, set, options, get,
    };
};


export const usePatchbayPatchOutInOutputs = (patchOutInId) => {
    const { features: { patchbay: { patchOutIn: { outputs } } } } = useContext(DeviceContext);

    const [has, value] = useHasGet(outputs, patchOutInId);

    return { has, value };
};


export const usePatchbayPatchOutInCarrying = (busId) => {
    const { features: { patchbay: { patchOutIn } } } = useContext(DeviceContext);
    const [carrying, setCarrying] = useState(undefined);

    useEffect(() => {
        if (busId === null || busId === undefined) return () => {};
        const values = {};
        const answer = () => {
            if (patchOutIn.options.some(o => !(o.id in values))) return;
            setCarrying(patchOutIn.options
                .filter((o) => {
                    const option = patchOutIn.source.options(o.id).find(x => x.id === values[o.id]);
                    return option?.type === 'bus' && option.busId === busId;
                })
                .map(o => o.id));
        };
        const unlisteners = patchOutIn.options.map(o => hasGet(patchOutIn.source,
            [o.id],
            (has) => {
                if (!has) {
                    values[o.id] = null;
                    answer();
                }
            },
            (value) => {
                values[o.id] = value;
                answer();
            }));
        return () => unlisteners.forEach(u => u());
    }, [busId, patchOutIn]);

    return { value: carrying };
};


export const usePatchbayPatchOutInVolume = (patchOutInId) => {
    const { features: { patchbay: { patchOutIn: { volume } } } } = useContext(DeviceContext);

    const [has, value] = useHasGet(volume, patchOutInId);

    return { has, value };
};


export const usePatchbayPatchOutInVolumeHas = (patchOutInId) => {
    const { features: { patchbay: { patchOutIn: { volume } } } } = useContext(DeviceContext);

    const has = useHas(volume, patchOutInId);

    return { has };
};


export const usePatchbayPatchOutInPolarity = (patchOutInId) => {
    const { features: { patchbay: { patchOutIn: { polarity } } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(polarity, patchOutInId);

    return {
        has, value, set, toggle,
    };
};


export const usePatchbayPatchOutInDelayOn = (patchOutInId) => {
    const { features: { patchbay: { patchOutIn: { delay: { on } } } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(on, patchOutInId);

    return {
        has, value, set, toggle,
    };
};


export const usePatchbayPatchOutInDelayTime = (patchOutInId) => {
    const { features: { patchbay: { patchOutIn: { delay: { time } } } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(time, patchOutInId);

    return {
        has, value, set, minimum: time.minimum, maximum: time.maximum,
    };
};
