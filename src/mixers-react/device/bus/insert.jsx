// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useOptions } from '../../helpers/options';
import { useHas } from '../../helpers/has';
import { turnBusInsertOn } from '../fx/turnBusInsertOn';


// Exported
export const useBusInsert = (busId) => {
    const { features: { bus: { insert } } } = useContext(DeviceContext);

    const has = useHas(insert, busId);

    return { has };
};


export const useBusInsertOn = (busId) => {
    const { features: { bus: { insert: { on } } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(on, busId);

    return {
        has, value, set, toggle,
    };
};


export const useBusInsertFx = (busId) => {
    const { features: { bus } } = useContext(DeviceContext);
    const { insert: { fx } } = bus;

    const [has, value, setFx] = useHasGetSet(fx, busId);

    const options = useOptions(fx, busId);

    const get = useCallback(fxId => options.find(o => o.id === fxId), [options]);

    // Choosing an FX switches the insert on, as assigning the bus from the FX's side does
    const set = useCallback((optionId) => {
        setFx(optionId);
        const fxId = options.find(o => o.id === optionId)?.fxId;
        if (fxId !== null && fxId !== undefined) turnBusInsertOn(bus, busId);
    }, [setFx, options, bus, busId]);

    return {
        has, value, set, options, get,
    };
};
