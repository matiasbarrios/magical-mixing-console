// Requirements
import { useContext } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { DeviceContext } from '..';


// Exported
export const useTalkbackLatch = (talkbackId) => {
    const { features: { talkback: { latch } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(latch, talkbackId);

    return {
        has, value, set, toggle,
    };
};
