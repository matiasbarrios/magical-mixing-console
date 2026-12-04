// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '../..';


// Exported
export const useShowCueOptions = () => {
    const { features: { show: { cue: { options } } } } = useContext(DeviceContext);

    const get = useCallback(cueId => options.find(o => o.id === cueId), [options]);

    return { options, get };
};
