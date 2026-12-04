// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';


// Exported
export const useSnippetSave = (snippetId) => {
    const { features: { snippet } } = useContext(DeviceContext);

    const save = useCallback((snippetName) => { snippet.save(snippetId, snippetName); }, [snippet, snippetId]);

    return { save };
};
