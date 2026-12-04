// Requirements
import { useContext, useMemo } from 'react';
import { DeviceContext } from '../..';
import { useHasGet } from '../../../helpers/hasGet';
import { useHas } from '../../../helpers/has';


// Exported
// `shows` picks which meter the driver answers with: 'source' for the signal the source
// carries, 'received' for the share that lands on the destination bus.
export const useBusToMeter = (busIdFrom, busIdTo, shows = 'received') => {
    const { features: { bus: { to: { meter } } } } = useContext(DeviceContext);

    const feature = useMemo(() => (shows === 'source' ? meter.source : meter.received),
        [meter, shows]);

    const ids = useMemo(() => [busIdFrom, busIdTo], [busIdFrom, busIdTo]);

    const [has, value] = useHasGet(feature, ids);

    return { has, value };
};


export const useBusToMeterHas = (busIdFrom, busIdTo, shows = 'received') => {
    const { features: { bus: { to: { meter } } } } = useContext(DeviceContext);

    const feature = useMemo(() => (shows === 'source' ? meter.source : meter.received),
        [meter, shows]);

    const ids = useMemo(() => [busIdFrom, busIdTo], [busIdFrom, busIdTo]);

    const has = useHas(feature, ids);

    return { has };
};
