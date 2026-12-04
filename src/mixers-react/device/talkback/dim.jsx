// Requirements
import { useContext } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { DeviceContext } from '..';


// Exported
export const useTalkbackDim = (talkbackId) => {
    const { features: { talkback: { dim } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(dim, talkbackId);

    return {
        has, value, set, toggle,
    };
};
