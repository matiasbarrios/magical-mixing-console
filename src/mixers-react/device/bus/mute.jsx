// Requirements
import {
    useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useSetMany } from '../../helpers/setMany';
import { hasGet } from '../../helpers/feature';


// Exported
export const useBusMute = (busId) => {
    const { features: { bus: { mute } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(mute, busId);

    return {
        has, value, set, toggle,
    };
};


export const useBusMuteSetMany = (busIds) => {
    const { features: { bus: { options, mute } } } = useContext(DeviceContext);

    const selectedBusIds = useMemo(() => options
        .filter(o => busIds.includes(o.id))
        .map(o => o.id), [options, busIds]);
    const set = useSetMany(mute, selectedBusIds);

    return { set };
};


export const useBusMuteMany = () => {
    const { features: { bus: { mute } } } = useContext(DeviceContext);

    const setMany = useSetMany(mute);
    const muteMany = useCallback(ids => setMany(true, ids), [setMany]);
    const unmuteMany = useCallback(ids => setMany(false, ids), [setMany]);

    return { muteMany, unmuteMany };
};


export const useBusMuteMains = () => {
    const { features: { bus: { options, mute } } } = useContext(DeviceContext);

    const mainBusIds = useMemo(() => options
        .filter(o => o.type === 'main')
        .map(o => o.id), [options]);
    const muteMains = useSetMany(mute, mainBusIds, true);

    return { muteMains };
};


export const useBusMutedByGroup = (busId) => {
    const { features: { bus, dca, mg } } = useContext(DeviceContext);

    const [value, setValue] = useState(false);

    useEffect(() => {
        const groups = [
            ...(dca?.options || []).map(({ id }) => ({ on: bus.dca?.on, mute: dca.mute, id })),
            ...(mg?.options || []).map(({ id }) => ({ on: bus.mg?.on, mute: mg.mute, id })),
        ].filter(g => g.on && g.mute);

        const state = groups.map(() => ({ on: false, mute: false }));
        const update = () => { setValue(state.some(s => s.on && s.mute)); };
        const ignore = () => {};

        const unlisten = groups.flatMap((g, i) => [
            hasGet(g.on, [busId, g.id], ignore, (v) => { state[i].on = !!v; update(); }),
            hasGet(g.mute, [g.id], ignore, (v) => { state[i].mute = !!v; update(); }),
        ]);

        update();
        return () => { unlisten.forEach(u => u()); };
    }, [bus, dca, mg, busId]);

    return { value };
};
