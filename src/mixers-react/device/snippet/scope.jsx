// Requirements
import { useContext, useMemo } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useOptions } from '../../helpers/options';
import { useHas } from '../../helpers/has';
import { useSetMany } from '../../helpers/setMany';


// Exported
export const useSnippetScope = (snippetId) => {
    const { features: { snippet: { scope } } } = useContext(DeviceContext);

    const has = useHas(scope, snippetId);

    const options = useOptions(scope, snippetId);

    return { has, options };
};


// `scopeIds` narrows it to a subset. A snippet's switches are shown a map at a time, and
// a button sitting under one of them has to mean that one.
export const useSnippetScopeOnAll = (snippetId, scopeIds) => {
    const { features: { snippet: { scope } } } = useContext(DeviceContext);

    const options = useOptions(scope, snippetId);
    const ids = useMemo(() => {
        const chosen = scopeIds || options.map(o => o.id);
        return chosen.map(scopeId => [snippetId, scopeId]);
    }, [options, snippetId, scopeIds]);
    const set = useSetMany(scope.on, ids);

    return { set };
};


export const useSnippetScopeOn = (snippetId, scopeId) => {
    const { features: { snippet: { scope: { on } } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(on, [snippetId, scopeId]);

    return {
        has, value, set, toggle,
    };
};
