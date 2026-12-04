// Requirements
import { useContext } from 'react';
import { DeviceContext } from '..';
import { useHas } from '../../helpers/has';
import { useHasGet } from '../../helpers/hasGet';


// Exported
// The expansion card in the slot: its name, empty when there is none, and how many of
// the Card Inputs and Card Outputs it carries, counted from the first.
export const useCard = () => {
    const { features: { card } } = useContext(DeviceContext);

    const has = useHas(card);
    const [, name] = useHasGet(card.name);
    const [, inputs] = useHasGet(card.inputs);
    const [, outputs] = useHasGet(card.outputs);

    return {
        has, name, inputs, outputs,
    };
};
