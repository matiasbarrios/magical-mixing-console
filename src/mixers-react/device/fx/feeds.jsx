// Requirements
import {
    useContext, useEffect, useMemo, useState,
} from 'react';
import { DeviceContext } from '..';


// Exported
// Which FX a bus feeds, by being the source of one side or both.
export const useBusFeedsFx = (busId) => {
    const { features: { fx } } = useContext(DeviceContext);
    const [sources, setSources] = useState({});

    useEffect(() => {
        let active = true;
        const unlisten = [];
        setSources({});

        fx.options.forEach(({ id: fxId }) => {
            fx.source.has(fxId, (has) => {
                if (!has || !active) return;
                [['left', fx.source.left], ['right', fx.source.right]].forEach(([key, side]) => {
                    unlisten.push(side.get(fxId, (value) => {
                        if (!active) return;
                        const option = side.options(fxId).find(o => o.id === value);
                        const fedBy = option?.type === 'bus' ? option.busId : null;
                        setSources(prev => ({ ...prev, [`${fxId}-${key}`]: { fxId, fedBy } }));
                    }));
                });
            });
        });

        return () => {
            active = false;
            unlisten.forEach(u => u && u());
        };
    }, [fx]);

    const fxIds = useMemo(() => [...new Set(Object.values(sources)
        .filter(({ fedBy }) => fedBy === busId)
        .map(({ fxId }) => fxId))]
        .sort((a, b) => a - b), [sources, busId]);

    return { fxIds };
};
