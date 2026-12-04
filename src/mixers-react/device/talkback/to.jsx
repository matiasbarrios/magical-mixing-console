// Requirements
import { useContext, useMemo } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useOptions } from '../../helpers/options';
import { DeviceContext } from '..';


// Exported
// Where this path lands. Same shape the sends use, so a screen that draws one draws both.
export const useTalkbackToOn = (talkbackId, busId) => {
    const { features: { talkback: { to: { on } } } } = useContext(DeviceContext);

    const ids = useMemo(() => [talkbackId, busId], [talkbackId, busId]);
    const [has, value, set, toggle] = useHasGetSet(on, ids);

    return {
        has, value, set, toggle,
    };
};


export const useTalkbackToOptions = (talkbackId) => {
    const { features: { talkback: { to } } } = useContext(DeviceContext);

    const options = useOptions(to, talkbackId);

    return { options };
};
