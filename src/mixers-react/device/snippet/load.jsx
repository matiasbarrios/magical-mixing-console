// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';


// Exported
export const useSnippetLoad = (snippetId) => {
    const { features: { snippet, cacheRefetch } } = useContext(DeviceContext);

    const load = useCallback(() => {
        snippet.load(snippetId);
        cacheRefetch({ keepValues: true });
    }, [snippet, snippetId, cacheRefetch]);

    return { load };
};
