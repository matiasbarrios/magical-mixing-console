// Requirements
import { useContext } from 'react';
import { useHas } from '../../../helpers/has';
import { DeviceContext } from '../..';


// Exported
export const useShowCueHas = () => {
    const { features: { show: { cue } } } = useContext(DeviceContext);

    const has = useHas(cue);

    return { has };
};
