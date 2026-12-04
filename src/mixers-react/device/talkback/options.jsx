// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';


// Exported
export const useTalkbackOptions = () => {
    const { features: { talkback: { options } } } = useContext(DeviceContext);

    const get = useCallback(talkbackId => options.find(o => o.id === talkbackId), [options]);

    return { options, get };
};
