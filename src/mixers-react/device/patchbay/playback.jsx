// Requirements
import { useContext } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { DeviceContext } from '..';


// Exported
export const usePatchbayPlayback = () => {
    const { features: { patchbay: { playback } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(playback);

    return {
        has, value, set, toggle,
    };
};
