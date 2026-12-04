// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useOptions } from '../../helpers/options';


// Exported
// value is the list of Effect buses the FX returns into: one, or a left and a right half,
// and none for an FX that can only be inserted
export const useFxBus = (fxId) => {
    const { features: { fx: { bus } } } = useContext(DeviceContext);

    const [has, value] = useHasGetSet(bus, fxId);

    const options = useOptions(bus, fxId);

    const get = useCallback(busId => options.find(o => o.id === busId), [options]);

    return {
        has, value, options, get,
    };
};
