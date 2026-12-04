// Requirements
import { useContext } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { DeviceContext } from '..';


// Exported
export const useTalkbackOn = (talkbackId) => {
    const { features: { talkback: { on } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(on, talkbackId);

    return {
        has, value, set, toggle,
    };
};
