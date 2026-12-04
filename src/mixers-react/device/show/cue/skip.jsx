// Requirements
import { useContext } from 'react';
import { DeviceContext } from '../..';
import { useHasGetSet } from '../../../helpers/hasGetSet';


// Exported
export const useShowCueSkip = (cueId) => {
    const { features: { show: { cue: { skip } } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(skip, cueId);

    return {
        has, value, set, toggle,
    };
};
