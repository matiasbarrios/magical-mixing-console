// Requirements
import { useContext } from 'react';
import { useHas } from '../../helpers/has';
import { DeviceContext } from '..';


// Exported
export const usePatchbayHas = () => {
    const { features: { patchbay } } = useContext(DeviceContext);

    const has = useHas(patchbay);

    return { has };
};
