// Requirements
import { useContext } from 'react';
import { DeviceContext } from '../..';
import { useHasGet } from '../../../helpers/hasGet';


// Exported
export const useShowCueActive = (cueId) => {
    const { features: { show: { cue: { active } } } } = useContext(DeviceContext);

    const [has, value] = useHasGet(active, cueId);

    return { has, value };
};
