// Requirements
import { useContext } from 'react';
import { useHasGetSet } from '../../helpers/hasGetSet';
import { DeviceContext } from '..';


// Exported
export const useShowName = () => {
    const { features: { show: { name } } } = useContext(DeviceContext);

    const [has, value, set] = useHasGetSet(name);

    return { has, value, set };
};
