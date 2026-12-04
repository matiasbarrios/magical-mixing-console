// Requirements
import { useContext } from 'react';
import { useHas } from '../../helpers/has';
import { DeviceContext } from '..';


// Exported
export const useSnippetHas = () => {
    const { features: { snippet } } = useContext(DeviceContext);

    const has = useHas(snippet);

    return { has };
};
