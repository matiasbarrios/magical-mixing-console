// Requirements
import { useContext } from 'react';
import { useHas } from '../../helpers/has';
import { DeviceContext } from '..';


// Exported
export const useShowHas = () => {
    const { features: { show } } = useContext(DeviceContext);

    const has = useHas(show);

    return { has };
};
