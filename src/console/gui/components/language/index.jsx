// Requirements
import {
    createContext, useCallback, useContext, useMemo,
} from 'react';
import { ucFirst } from '../../helpers/format';
import { useSettings } from '../global/settings';
import {
    DEFAULT_LANGUAGE, LANGUAGE_OPTIONS, getOSLanguage, getTranslation,
} from './translations';
import { useVocabulary } from './vocabulary';


// Variables
const Context = createContext({});


// Exported
export const LanguageProvider = ({ children }) => {
    const [languageStored, languageSet] = useSettings('language', getOSLanguage());
    const [translateConcepts, translateConceptsSet] = useSettings('translate-concepts', false);

    const language = useMemo(() => (
        LANGUAGE_OPTIONS.some(o => o.value === languageStored)
            ? languageStored
            : DEFAULT_LANGUAGE
    ), [languageStored]);

    const state = useMemo(() => ({
        language, languageSet, translateConcepts, translateConceptsSet,
    }), [language, languageSet, translateConcepts, translateConceptsSet]);

    return (
        <Context.Provider value={state}>
            {children}
        </Context.Provider>
    );
};


export const useLanguage = () => {
    const {
        language, languageSet, translateConcepts, translateConceptsSet,
    } = useContext(Context);
    const { word, spell, phrase } = useVocabulary();

    const translateConceptsToggle = useCallback(() => translateConceptsSet(!translateConcepts), [
        translateConcepts, translateConceptsSet]);

    const t = useCallback((key, subkey, isAConcept) => {
        const said = phrase(key);
        if (isAConcept && !translateConcepts) return said;
        return getTranslation(language, said, subkey);
    }, [language, translateConcepts, phrase]);

    const translateName = useCallback(name => t(spell(name)), [t, spell]);

    const translateOption = useCallback((option, value) => {
        if (value) return value;
        if (!option) return '';
        if (!option.type) return option.name ? translateName(option.name) : '';
        return `${ucFirst(t(word(option.type) ?? option.type))} ${option.number ?? ''}`.trim();
    }, [t, word, translateName]);

    const translateTry = useCallback((input) => {
        const isNumber = s => /^-?\d+(\.\d+)?$/.test(s);
        const tokens = input.match(/\S+/g) || [];
        const result = [];
        let index = 0;

        while (index < tokens.length) {
            const currentToken = tokens[index];

            if (isNumber(currentToken)) {
                result.push(currentToken);
                index += 1;
            } else {
                // Determine the maximum group size without numbers starting at the current index
                let maxGroupSize = 0;
                while (index + maxGroupSize < tokens.length
                    && !isNumber(tokens[index + maxGroupSize])) maxGroupSize += 1;

                // Attempt to translate the largest possible group first
                let translated;
                let groupSize = maxGroupSize;

                while (groupSize > 0) {
                    const group = tokens.slice(index, index + groupSize).join(' ');
                    translated = t(group);
                    if (translated !== group) {
                        result.push(translated);
                        index += groupSize;
                        break;
                    }
                    groupSize -= 1; // Reduce the group size and try again
                }

                if (groupSize === 0) {
                    result.push(currentToken);
                    index += 1;
                }
            }
        }

        return result.join(' ');
    }, [t]);

    return {
        t,
        language,
        languageSet,
        translateConcepts,
        translateConceptsToggle,
        translateName,
        translateOption,
        translateTry,
    };
};


export { LANGUAGE_OPTIONS } from './translations';

