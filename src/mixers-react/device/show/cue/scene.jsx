// Requirements
import { useContext } from 'react';
import { DeviceContext } from '../..';
import { useHasGetSet } from '../../../helpers/hasGetSet';


// Exported
// Which scene the cue fires, or null for none. Null is not the same as undefined here:
// undefined is "not read yet" and null is the desk saying this cue fires no scene.
export const useShowCueScene = (cueId) => {
    const { features: { show: { cue: { scene } } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(scene, cueId);

    return { has, value, set };
};


export const useShowCueSnippet = (cueId) => {
    const { features: { show: { cue: { snippet } } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(snippet, cueId);

    return { has, value, set };
};
