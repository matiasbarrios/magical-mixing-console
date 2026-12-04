// Requirements
import { useCallback, useContext, useMemo } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useOptions } from '../../helpers/options';
import { useHas } from '../../helpers/has';
import { useHasGet } from '../../helpers/hasGet';
import { inputReset } from '../input/reset';
import { hasCall } from '../../helpers/feature';
import { useChanges, defaultOption } from '../../helpers/changes';
import { usePatchbayPatchInOutInput } from '../patchbay/patchInOut';


// Exported
export const useBusSource = (busId) => {
    const { features: { bus: { source } } } = useContext(DeviceContext);

    const has = useHas(source, busId);

    return { has };
};


export const useBusSourceId = (busId) => {
    const { features: { bus: { source: { id } } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(id, busId);

    const options = useOptions(id, busId);

    const get = useCallback(inputId => options.find(o => o.id === inputId), [options]);

    const defaultOption = useMemo(() => id.defaultOption(busId), [id, busId]);

    return {
        has, value, set, options, get, defaultOption,
    };
};


// The Input that ends up feeding the bus, put together from its Source and, where the
// Source is a PatchInOut, from what the Patchbay has there. null where the bus is fed by
// something that is not an Input (off, an FX, another bus); undefined while unknown.
export const useBusSourceInput = (busId) => {
    const { has, value, get } = useBusSourceId(busId);

    const option = useMemo(() => (value === undefined ? undefined : get(value)), [get, value]);
    const patchInOutId = option?.type === 'patchInOut' ? option.patchInOutId : null;
    const { value: patchInOutInput } = usePatchbayPatchInOutInput(patchInOutId);

    const inputId = useMemo(() => {
        if (value === undefined) return undefined;
        if (!option) return null;
        if (option.type === 'input') return option.inputId;
        if (option.type === 'patchInOut') return patchInOutInput;
        return null;
    }, [value, option, patchInOutInput]);

    return { has, value: inputId };
};


export const useBusSourceTrim = (busId, inputId) => {
    const { features: { bus: { source: { trim } } } } = useContext(DeviceContext);

    const ids = useMemo(() => [busId, inputId], [busId, inputId]);
    const [has, value, set] = useHasGetSet(trim, ids);

    const minimum = useMemo(() => trim.minimum, [trim]);
    const maximum = useMemo(() => trim.maximum, [trim]);

    return {
        has, value, set, minimum, maximum,
    };
};


export const useBusSourceTrimPre = (busId, inputId) => {
    const { features: { bus: { source: { trim: { pre } } } } } = useContext(DeviceContext);

    const ids = useMemo(() => [busId, inputId], [busId, inputId]);
    const [has, value] = useHasGet(pre, ids);

    return { has, value };
};


export const useBusSourceTrimPost = (busId, inputId) => {
    const { features: { bus: { source: { trim: { post } } } } } = useContext(DeviceContext);

    const ids = useMemo(() => [busId, inputId], [busId, inputId]);
    const [has, value] = useHasGet(post, ids);

    return { has, value };
};


export const useBusSourceVolume = (busId) => {
    const { features: { bus: { source: { volume } } } } = useContext(DeviceContext);

    const [has, value] = useHasGet(volume, busId);

    return { has, value };
};


export const busSourceReset = (changeSchedule, input, busId) => {
    hasCall(input.id, [busId], () => {
        const defaultInput = input.id.defaultOption(busId);
        changeSchedule(input, [`id(${busId})`, defaultInput ? defaultOption : null]);
        if (defaultInput.id !== null) {
            changeSchedule(input, [`trim(${busId},${defaultInput.id})`, input.trim.defaultValue]);
        }
    });
};


// The Input behind the default Source is reset with the bus only where the bus picks it
// itself. Through a Patchbay it belongs to the Patchbay, and other buses may hear it too.
export const busSourceResetDeep = (changeSchedule, bus, input, busId) => {
    busSourceReset(changeSchedule, bus.source, busId);
    hasCall(bus.source.id, [busId], () => {
        const option = bus.source.id.defaultOption(busId);
        if (option?.type === 'input') {
            inputReset(changeSchedule, input, option.inputId);
        }
    });
};


export const useBusSourceReset = (busId) => {
    const { features: { bus } } = useContext(DeviceContext);
    const { runScheduled } = useChanges();

    const reset = useCallback(async () => {
        await runScheduled((sched) => {
            busSourceReset(sched, bus.source, busId);
        });
    }, [bus.source, busId, runScheduled]);

    return { reset };
};


export const useBusSourceResetDeep = (busId) => {
    const { features: { bus, input } } = useContext(DeviceContext);
    const { runScheduled } = useChanges();

    const reset = useCallback(async () => {
        await runScheduled((sched) => {
            busSourceResetDeep(sched, bus, input, busId);
        });
    }, [busId, bus, input, runScheduled]);

    return { reset };
};
