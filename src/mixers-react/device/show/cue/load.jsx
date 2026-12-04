// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '../..';


// Exported
// A cue fires a scene, a snippet or both. Only a scene clears what is on screen; a cue not
// read yet counts as firing one.
export const useShowCueLoad = (cueId) => {
    const {
        features: { show: { cue }, cacheRefetch }, loadingFullArm,
    } = useContext(DeviceContext);

    const load = useCallback(() => {
        const firesScene = cue.scene.read(cueId) !== null;
        cue.load(cueId);
        if (!firesScene) {
            cacheRefetch({ keepValues: true });
            return;
        }
        cacheRefetch();
        loadingFullArm();
    }, [cue, cueId, cacheRefetch, loadingFullArm]);

    return { load };
};
