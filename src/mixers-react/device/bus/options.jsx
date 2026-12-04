// Requirements
import { useCallback, useContext, useMemo } from 'react';
import { DeviceContext } from '..';


// Constants
const noOptions = [];


// Exported
export const useBusOptions = () => {
    const options = useContext(DeviceContext).features?.bus?.options ?? noOptions;

    const types = useMemo(() => [...new Set(options.map(o => o.type))], [options]);

    const ofType = useCallback(type => options.filter(o => o.type === type), [options]);

    const get = useCallback(busId => options.find(o => o.id === busId), [options]);

    const mainOne = useMemo(() => {
        const mains = options.filter(o => o.type === 'main');
        return mains.find(o => o.isDefault) || mains[0] || null;
    }, [options]);

    const soloOne = useMemo(() => options.filter(o => o.type === 'monitor')[0] || null, [options]);

    return {
        options, types, ofType, get, mainOne, soloOne,
    };
};
