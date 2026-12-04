// Requirements
import { useContext } from 'react';
import { DeviceContext } from '..';
import { useHasGet } from '../../helpers/hasGet';


// Exported
export const useSnippetActive = (snippetId) => {
    const { features: { snippet: { active } } } = useContext(DeviceContext);

    const [has, value] = useHasGet(active, snippetId);

    return { has, value };
};
