// Requirements
import { useContext } from 'react';
import { useHas } from '../../helpers/has';
import { DeviceContext } from '..';


// Exported
export const useTalkbackHas = () => {
    const { features: { talkback } } = useContext(DeviceContext);

    const has = useHas(talkback);

    return { has };
};
