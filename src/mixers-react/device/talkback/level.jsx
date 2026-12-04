// Requirements
import { useContext } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { DeviceContext } from '..';


// Exported
export const useTalkbackLevel = (talkbackId) => {
    const { features: { talkback: { level } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(level, talkbackId);

    return {
        has,
        value,
        set,
        minimum: level.minimum,
        maximum: level.maximum,
    };
};
