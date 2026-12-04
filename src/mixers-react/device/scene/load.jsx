// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';


// Exported
export const useSceneLoad = (sceneId) => {
    const { features: { scene, cacheRefetch }, loadingFullArm } = useContext(DeviceContext);

    const load = useCallback(() => {
        scene.load(sceneId);
        cacheRefetch();
        loadingFullArm();
    }, [scene, sceneId, cacheRefetch, loadingFullArm]);

    return { load };
};
