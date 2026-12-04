// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';


// Exported
export const usePatchbayOptions = () => {
    const { features: { patchbay: { options } } } = useContext(DeviceContext);

    const get = useCallback(pointId => options.find(o => o.id === pointId), [options]);

    return { options, get };
};
