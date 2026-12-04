// Requirements
import { useContext } from 'react';
import { DeviceContext } from '..';
import { useHas } from '../../helpers/has';
import { useHasGet } from '../../helpers/hasGet';


// Exported
export const useOutputVolume = (outputId) => {
    const { features: { output: { volume } } } = useContext(DeviceContext);

    const [has, value] = useHasGet(volume, outputId);

    return { has, value };
};


export const useOutputVolumeHas = (outputId) => {
    const { features: { output: { volume } } } = useContext(DeviceContext);

    const has = useHas(volume, outputId);

    return { has };
};
