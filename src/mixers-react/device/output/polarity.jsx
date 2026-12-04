// Requirements
import { useContext } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';


// Exported
export const useOutputPolarity = (outputId) => {
    const { features: { output: { polarity } } } = useContext(DeviceContext);

    const [has, value, set, toggle] = useHasGetSet(polarity, outputId);

    return {
        has, value, set, toggle,
    };
};
