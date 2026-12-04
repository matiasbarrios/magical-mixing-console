// Requirements
import { useContext } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { DeviceContext } from '..';


// Exported
// The master switch for the whole system, shared by both paths. With it off, pressing talk
// does nothing.
export const useTalkbackEnabled = () => {
    const { features: { talkback: { enabled } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(enabled);

    return {
        has, value, set, toggle,
    };
};
