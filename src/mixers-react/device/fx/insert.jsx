// Requirements
import { useCallback, useContext, useMemo } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useHas } from '../../helpers/has';
import { useOptions } from '../../helpers/options';
import { useFxBus } from './bus';
import { useFxSourceLeft, useFxSourceRight } from './source';
import { turnBusInsertOn } from './turnBusInsertOn';


// Exported
export const useFxInsertHas = (fxId) => {
    const { features: { fx: { insert } } } = useContext(DeviceContext);

    const has = useHas(insert, fxId);

    return { has };
};


export const useFxInsertOn = (fxId) => {
    const { features: { fx: { insert: { on } } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(on, fxId);

    return {
        has, value, set, toggle,
    };
};


export const useFxInsertLeft = (fxId) => {
    const { features: { fx: { insert: { left } }, bus } } = useContext(DeviceContext);

    const [has, value, setSide] = useHasGetSet(left, fxId);

    const options = useOptions(left, fxId);

    const set = useCallback((busId) => {
        setSide(busId);
        turnBusInsertOn(bus, busId);
    }, [setSide, bus]);

    return {
        has, value, set, options,
    };
};


export const useFxInsertRight = (fxId) => {
    const { features: { fx: { insert: { right } }, bus } } = useContext(DeviceContext);

    const [has, value, setSide] = useHasGetSet(right, fxId);

    const options = useOptions(right, fxId);

    const set = useCallback((busId) => {
        setSide(busId);
        turnBusInsertOn(bus, busId);
    }, [setSide, bus]);

    return {
        has, value, set, options,
    };
};


// Whether the FX is set up to be inserted, rather than fed by sends: it says nothing about
// whether some bus holds it, which useFxFeed answers. Desks say it in different ways: a
// switch of its own, the insert as the source on both sides, or having no Effect bus at
// all, and only the first two can be changed (`choosable`). set() changes it the desk's
// way: on a desk that chooses a source, leaving insert mode feeds the FX from the first
// bus it can choose, on both sides, which the operator then changes to the one they use.
export const useFxInsertMode = (fxId) => {
    const on = useFxInsertOn(fxId);
    const left = useFxSourceLeft(fxId);
    const right = useFxSourceRight(fxId);
    const { has: busHas } = useFxBus(fxId);

    const { has: onHas, value: onValue, set: onSet } = on;
    const {
        has: leftHas, value: leftValue, options: leftOptions, set: leftSet,
    } = left;
    const {
        has: rightHas, value: rightValue, options: rightOptions, set: rightSet,
    } = right;

    const set = useCallback((v) => {
        if (onHas) {
            onSet(!!v);
            return;
        }
        const pick = options => (v
            ? options.find(o => o.type === 'insert')
            : options.find(o => o.type === 'bus'))?.id;
        if (leftHas && pick(leftOptions) !== undefined) leftSet(pick(leftOptions));
        if (rightHas && pick(rightOptions) !== undefined) rightSet(pick(rightOptions));
    }, [onHas, onSet, leftHas, leftOptions, leftSet, rightHas, rightOptions, rightSet]);

    const state = useMemo(() => {
        if (onHas) return { has: onValue !== undefined, value: !!onValue, choosable: true };
        if (leftHas || rightHas) {
            const sides = [[leftHas, leftOptions, leftValue], [rightHas, rightOptions, rightValue]]
                .filter(([sideHas]) => sideHas);
            const isInsert = ([, options, value]) => options.find(o => o.id === value)?.type === 'insert';
            return {
                has: sides.every(([, , value]) => value !== undefined),
                value: sides.every(isInsert),
                choosable: true,
            };
        }
        if (busHas === false) return { has: true, value: true, choosable: false };
        return { has: false, value: false, choosable: false };
    }, [onHas, onValue, leftHas, leftValue, leftOptions, rightHas, rightValue, rightOptions, busHas]);

    return useMemo(() => ({ ...state, set }), [state, set]);
};
