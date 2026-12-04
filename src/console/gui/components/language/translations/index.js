// Requirements
import de from './de';
import es from './es';
import fr from './fr';
import id from './id';
import pt from './pt';


// Constants
const languages = {
    de,
    es,
    fr,
    id,
    pt,
};

const LANGUAGE_OPTIONS = [
    { value: 'en', label: 'English' },
    { value: 'de', label: 'German' },
    { value: 'es', label: 'Spanish' },
    { value: 'pt', label: 'Portuguese' },
    { value: 'id', label: 'Indonesian' },
    { value: 'fr', label: 'French' },
];


// Constants
const DEFAULT_LANGUAGE = 'en';


// Variables
let osLanguage = DEFAULT_LANGUAGE;


// Exported
export const getTranslation = (language, key, subkey) => {
    if (!languages[language] || !languages[language][key] || !languages[language][key]) {
        return key;
    }
    if (subkey) return languages[language][`${key}_${subkey}`];
    return languages[language][key];
};


export const translationInitialize = async (platformOSLanguage) => {
    osLanguage = platformOSLanguage || DEFAULT_LANGUAGE;
};


export const getOSLanguage = () => osLanguage;


export { DEFAULT_LANGUAGE, LANGUAGE_OPTIONS };
