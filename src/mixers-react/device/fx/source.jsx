// Requirements
import { useContext } from 'react';
import { DeviceContext } from '..';
import { useHas } from '../../helpers/has';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useOptions } from '../../helpers/options';


// Internal
const useSide = (side, fxId) => {
    const [has, value, set] = useHasGetSet(side, fxId);

    const options = useOptions(side, fxId);

    return {
        has, value, set, options,
    };
};


// Exported
// What feeds the FX, on its left and right. Only desks that let it be chosen answer.
export const useFxSourceHas = (fxId) => {
    const { features: { fx: { source } } } = useContext(DeviceContext);

    const has = useHas(source, fxId);

    return { has };
};


export const useFxSourceLeft = (fxId) => {
    const { features: { fx: { source: { left } } } } = useContext(DeviceContext);
    return useSide(left, fxId);
};


export const useFxSourceRight = (fxId) => {
    const { features: { fx: { source: { right } } } } = useContext(DeviceContext);
    return useSide(right, fxId);
};
