// Requirements
import { useContext, useMemo } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useHas } from '../../helpers/has';
import { useSetMany } from '../../helpers/setMany';


// Exported
// What a scene recall may change, for the whole show. The same list on every desk that has
// one, so it comes off the feature rather than per id like a scene's.
export const useShowScope = () => {
    const { features: { show: { scope } } } = useContext(DeviceContext);

    const has = useHas(scope);

    return { has, options: scope.options };
};


// `scopeIds` narrows it to a subset. These switches are shown a map at a time, and a
// button sitting under one of them has to mean that one.
export const useShowScopeOnAll = (scopeIds) => {
    const { features: { show: { scope } } } = useContext(DeviceContext);

    const ids = useMemo(() => (scopeIds || scope.options.map(o => o.id)).map(scopeId => [scopeId]),
        [scope, scopeIds]);
    const set = useSetMany(scope.on, ids);

    return { set };
};


export const useShowScopeOn = (scopeId) => {
    const { features: { show: { scope: { on } } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(on, [scopeId]);

    return {
        has, value, set, toggle,
    };
};
