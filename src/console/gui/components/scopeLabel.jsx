// Requirements
import { useMemo } from 'react';
import { useBusOptions } from '@magical-mixing/mixers-react';
import { BusIconNameLabeled } from '../pages/bus/view/name';
import { ucFirst } from '../helpers/format';
import { useLanguage } from './language';
import { useVocabulary } from './language/vocabulary';
import { Label } from './base/labelControlTable';


// Internal
// A scope element names a bus by type and number rather than by id, because it comes from
// a bitmap and not from a list of buses. When one of them is a bus this desk actually has,
// it should read the way that bus reads everywhere else.
const useScopeBusId = (element) => {
    const { options } = useBusOptions();

    return useMemo(() => {
        if (!element?.type || element.category !== 'bus') return null;
        const bus = options.find(o => o.type === element.type && o.number === element.number);
        return bus ? bus.id : null;
    }, [options, element]);
};


const useScopeText = (element) => {
    const { t } = useLanguage();
    const { word } = useVocabulary();
    let res = t(word(element.category) ?? ucFirst(element.category));
    if (element.subcategory) res += ` | ${t(ucFirst(element.subcategory))}`;
    if (element.type) res += ` | ${t(ucFirst(element.type))} ${element.number}`;
    else if (element.number) res += ` ${element.number}`;
    return res.trim();
};


// Exported
export default ({ element }) => {
    const busId = useScopeBusId(element);
    const text = useScopeText(element);

    if (busId !== null) return <BusIconNameLabeled busId={busId} />;

    return (
        <Label>
            { text }
        </Label>
    );
};
