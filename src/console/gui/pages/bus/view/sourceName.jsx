// Requirements
import { useMemo } from 'react';
import { Flex, Separator } from '@radix-ui/themes';
import {
    useBusSourceId, usePatchbayPatchInOut, usePatchbayPatchInOutInput,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../components/language';
import { useInputNameTranslated } from '../../input/view/name';


// Internal
const shownAs = (option, patchInOutGet) => {
    if (option.type === 'patchInOut') return patchInOutGet(option.patchInOutId);
    if (option.type === 'bus') return { type: 'secondary', number: option.number };
    // The FX that feeds an Effect bus may carry no number of its own
    if (option.type === 'fx' && !option.number) return { type: 'default', number: '' };
    return option;
};


// Exported
export const useSourceOptionName = (option) => {
    const { t, translateOption } = useLanguage();
    const { get: patchInOutGet } = usePatchbayPatchInOut();
    const { name: inputName } = useInputNameTranslated(option?.type === 'input' ? option.inputId : null);

    // Said in two parts, kind and which one ("Patchbay | In 9", "Bus | Mix 3", "Fx | 1L"):
    // among In, Aux and Fx, "Mix 3" alone does not say it is another bus.
    const { prefix, rest } = useMemo(() => {
        if (option?.type === 'patchInOut') {
            return { prefix: t('Patchbay'), rest: translateOption(shownAs(option, patchInOutGet)) };
        }
        if (option?.type === 'bus') {
            return { prefix: t('Bus'), rest: translateOption(shownAs(option, patchInOutGet)) };
        }
        if (option?.type === 'fx' && option.number) {
            return { prefix: translateOption({ type: 'fx', number: '' }), rest: option.number };
        }
        return { prefix: null, rest: null };
    }, [option, t, translateOption, patchInOutGet]);

    const name = useMemo(() => {
        if (!option) return '';
        if (option.type === 'input') return inputName;
        if (prefix) return `${prefix} ${rest}`;
        return translateOption(shownAs(option, patchInOutGet));
    }, [option, inputName, prefix, rest, translateOption, patchInOutGet]);

    return { name, prefix, rest };
};


export const useBusSourceNameTranslated = (busId) => {
    const { value, get } = useBusSourceId(busId);
    const option = useMemo(() => (value === undefined ? undefined : get(value)), [get, value]);
    return useSourceOptionName(option);
};


export const SourceOptionName = ({ option }) => {
    const { name, prefix, rest } = useSourceOptionName(option);
    if (!prefix) return name;
    return (
        <Flex as="span" display="inline-flex" align="center" gapX="1">
            { prefix }
            <Separator orientation="vertical" size="1" />
            { rest }
        </Flex>
    );
};


// The Input the Patchbay puts at a PatchInOut, by name. Empty while the mixer has not said.
// A dash where what sits there is not an Input of ours.
export const usePatchInOutInputName = (patchInOutId) => {
    const { value } = usePatchbayPatchInOutInput(patchInOutId);
    const { name } = useInputNameTranslated(value ?? null);

    if (value === undefined) return { value, name: '' };
    if (value === null) return { value, name: '—' };
    return { value, name };
};


export const SourceOptionResolvedName = ({ option }) => {
    const patchInOutId = option?.type === 'patchInOut' ? option.patchInOutId : null;
    const { name: inputName } = usePatchInOutInputName(patchInOutId);

    if (patchInOutId === null || !inputName) return <SourceOptionName option={option} />;
    return (
        <>
            <SourceOptionName option={option} />
            { ` → ${inputName}` }
        </>
    );
};
