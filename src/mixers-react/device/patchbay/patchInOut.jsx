// Requirements
import { useCallback, useContext } from 'react';
import { DeviceContext } from '..';
import { useHas } from '../../helpers/has';
import { useHasGet } from '../../helpers/hasGet';


// Exported
export const usePatchbayPatchInOut = () => {
    const { features: { patchbay: { patchInOut } } } = useContext(DeviceContext);

    const has = useHas(patchInOut);

    const { options } = patchInOut;
    const get = useCallback(patchInOutId => options.find(o => o.id === patchInOutId), [options]);

    return { has, options, get };
};


export const usePatchbayPatchInOutInput = (patchInOutId) => {
    const { features: { patchbay: { patchInOut: { input } } } } = useContext(DeviceContext);

    const [has, value] = useHasGet(input, patchInOutId);

    return { has, value };
};


// Which talkback microphone the Patchbay puts at a PatchInOut, internal or external, and
// null where what is there is anything else
export const usePatchbayPatchInOutTalkback = (patchInOutId) => {
    const { features: { patchbay: { patchInOut: { talkback } } } } = useContext(DeviceContext);

    const [has, value] = useHasGet(talkback, patchInOutId);

    return { has, value };
};
