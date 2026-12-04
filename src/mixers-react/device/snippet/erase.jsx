// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';


// Exported
export const useSnippetErase = (snippetId) => {
    const { features: { snippet } } = useContext(DeviceContext);

    const erase = useCallback(() => { snippet.erase(snippetId); }, [snippet, snippetId]);

    return { erase };
};
