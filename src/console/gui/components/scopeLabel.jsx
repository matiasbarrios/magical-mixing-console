// Requirements
import { ucFirst } from '../helpers/format';
import { useLanguage } from './language';
import { useVocabulary } from './language/vocabulary';
import { Label } from './base/labelControlTable';


// Internal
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
// Generic names only: the desk's current bus names belong to what is loaded now, not to the stored scene.
export default ({ element }) => {
    const text = useScopeText(element);

    return (
        <Label>
            { text }
        </Label>
    );
};
