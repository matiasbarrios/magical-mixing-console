// Requirements
import { useContext } from 'react';
import { DeviceContext } from '..';
import { useHas } from '../../helpers/has';
import { useHasGet } from '../../helpers/hasGet';


// Exported
export const useAes50Options = () => {
    const { features: { aes50 } } = useContext(DeviceContext);

    const has = useHas(aes50);

    return { has, options: aes50.options };
};


// One AES50 port: whether anything is connected to it, and the boxes in its chain, by name,
// empty when there are none.
export const useAes50 = (port) => {
    const { features: { aes50 } } = useContext(DeviceContext);

    const has = useHas(aes50);
    const [, connected] = useHasGet(aes50.connected, port);
    const [, name] = useHasGet(aes50.name, port);

    return { has, connected, name };
};
