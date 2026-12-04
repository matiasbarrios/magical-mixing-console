// Requirements
import { useContext } from 'react';
import { DeviceContext } from '../..';
import { useHasGetSet } from '../../../helpers/hasGetSet';


// Exported
// The number that puts a cue in the show, as the three parts an operator reads. What the
// desk stores underneath is the driver's business.
export const useShowCueOrder = (cueId) => {
    const { features: { show: { cue: { order } } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(order, cueId);

    return { has, value, set };
};
