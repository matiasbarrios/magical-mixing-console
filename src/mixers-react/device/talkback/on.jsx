// Requirements
import { useContext } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { DeviceContext } from '..';


// Exported
// The talk switch. Whether it toggles or is momentary is the desk's `latch`, not ours, so
// a screen that only toggles still behaves the way the desk is configured.
export const useTalkbackOn = (talkbackId) => {
    const { features: { talkback: { on } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(on, talkbackId);

    return {
        has, value, set, toggle,
    };
};
