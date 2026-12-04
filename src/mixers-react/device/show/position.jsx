// Requirements
import { useContext } from 'react';
import { DeviceContext } from '..';
import { useHasGet } from '../../helpers/hasGet';


// Exported
export const useShowPosition = () => {
    const { features: { show: { position } } } = useContext(DeviceContext);

    const [has, value] = useHasGet(position);

    return { has, value };
};
