// Requirements
import { useCallback, useContext, useMemo } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useOptions } from '../../helpers/options';


// Exported
export const usePatchbaySourceDefault = (pointId) => {
    const { features: { patchbay: { source } } } = useContext(DeviceContext);

    return useMemo(() => source.defaultOption(pointId), [source, pointId]);
};


export const usePatchbaySource = (pointId) => {
    const { features: { patchbay: { source } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(source, pointId);

    const options = useOptions(source, pointId);

    const get = useCallback(sourceId => options.find(o => o.id === sourceId), [options]);

    return {
        has, value, set, options, get,
    };
};
