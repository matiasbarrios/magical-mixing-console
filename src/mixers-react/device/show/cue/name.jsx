// Requirements
import { useContext } from 'react';
import { DeviceContext } from '../..';
import { useHasGetSet } from '../../../helpers/hasGetSet';


// Exported
export const useShowCueName = (cueId) => {
    const { features: { show: { cue: { name } } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(name, cueId);

    return { has, value, set };
};
