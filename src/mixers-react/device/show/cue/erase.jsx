// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '../..';


// Exported
export const useShowCueErase = (cueId) => {
    const { features: { show: { cue } } } = useContext(DeviceContext);

    const erase = useCallback(() => { cue.erase(cueId); }, [cue, cueId]);

    return { erase };
};
