// Requirements
import { useContext } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { useOptions } from '../../helpers/options';
import { DeviceContext } from '..';


// Exported
export const useTalkbackSource = () => {
    const { features: { talkback: { source } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(source);
    const options = useOptions(source);

    return {
        has, value, set, options,
    };
};
