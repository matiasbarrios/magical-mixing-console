// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';


// Exported
export const useSnippetOptions = () => {
    const { features: { snippet: { options } } } = useContext(DeviceContext);

    const get = useCallback(snippetId => options.find(o => o.id === snippetId), [options]);

    return { options, get };
};
