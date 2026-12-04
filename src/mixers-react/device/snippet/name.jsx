// Requirements
import { useContext } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';


// Exported
export const useSnippetName = (snippetId) => {
    const { features: { snippet: { name } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(name, snippetId);

    return { has, value, set };
};
