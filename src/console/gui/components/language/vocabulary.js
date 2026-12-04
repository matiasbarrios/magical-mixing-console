// Requirements
import { useCallback, useMemo } from 'react';
import { useDeviceFamily } from '@magical-mixing/mixers-react';


// Constants
const WORDS = {
    channel: { word: 'Channel', plural: 'Channels', abbrev: 'Ch' },
    line: { word: 'Line', plural: 'Lines', abbrev: 'Ln' },
    auxin: { word: 'Line', plural: 'Lines', abbrev: 'Ln' },
    secondary: { word: 'Aux', plural: 'Aux', abbrev: 'Aux' },
    effect: { word: 'Effect', plural: 'Effects', abbrev: 'Eff' },
    // Not a bus type: the processor an Effect bus hears, named the way the screens name it
    fx: { word: 'FX', plural: 'FX', abbrev: 'FX' },
    matrix: { word: 'Matrix', plural: 'Matrices', abbrev: 'Mtx' },
    main: { word: 'Main', plural: 'Main', abbrev: 'Main' },
    monitor: { word: 'Monitor', plural: 'Monitor', abbrev: 'Monitor' },
};


const WORDS_BY_FAMILY = {
    xair: WORDS,
    x32: {
        auxin: { word: 'Aux In', plural: 'Aux In', abbrev: 'Aux In' },
        secondary: { word: 'Mix', plural: 'Mixes', abbrev: 'Mix' },
        // The Input type for what arrives over AES50, named after the port as the Patchbay
        // names it. Not a bus type, so it stays out of the respelling of free text.
        aes50: { word: 'AES', plural: 'AES', abbrev: 'AES' },
        // Output types this family adds, or names its own way
        xlr: { word: 'XLR out', plural: 'XLR outs', abbrev: 'XLR' },
        analog: { word: 'Aux out', plural: 'Aux outs', abbrev: 'Aux' },
        aes: { word: 'AES/EBU', plural: 'AES/EBU', abbrev: 'AES' },
        rec: { word: 'Rec', plural: 'Rec', abbrev: 'Rec' },
    },
};


// Composing these from the word and the rest of the sentence does not survive translation:
// Spanish turns "Aux buses" around into "Buses Aux". Each family gets the whole sentence.
const PHRASES_BY_FAMILY = {
    x32: {
        'Aux bus: submix.': 'Mix bus: submix.',
        'Aux buses': 'Mix buses',
        'Aux buses are the monitors. You can set one up next.': 'Mix buses are the monitors. You can set one up next.',
        'Aux buses tap to monitor': 'Mix buses tap to monitor',
        'Channel, line and effect buses tap to monitor': 'Channel buses tap to monitor',
        'Aux parameters': 'Mix parameters',
        'Channel bus → Aux bus → Output (ultranet / P16)': 'Channel bus → Mix bus → Output (ultranet / P16)',
        'Input 1 → Patchbay (In 1) → Channel bus → Aux bus → Patchbay (Out 1) → Output 1':
            'Input 1 → Patchbay (In 1) → Channel bus → Mix bus → Patchbay (Out 1) → Output 1',
        'Line: line return, fed by its source.': 'Aux In: aux in return, fed by its source.',
        'Lines and Aux': 'Lines and Mix',
        'Matrix: a mix of aux buses and the main, for extra outputs (X32 only).': 'Matrix: a mix of mix buses and the main, for extra outputs.',
        'In effect bus': 'Receives from mix bus',
    },
};


// There is no English translation table — the key is the text — so a type word left inside
// a driver's free text reaches the screen as it is. Respelling happens before the lookup.
const TYPE_TOKEN = new RegExp(`\\b(${Object.keys(WORDS).join('|')})\\b`, 'gi');


// Internal
const wordsForFamily = family => ({ ...WORDS, ...(WORDS_BY_FAMILY[family] || {}) });


const entryOf = (words, type) => words[type] || null;


// Exported
export const useVocabulary = () => {
    const family = useDeviceFamily();
    const words = useMemo(() => wordsForFamily(family), [family]);
    const phrases = useMemo(() => PHRASES_BY_FAMILY[family] || {}, [family]);

    const word = useCallback(type => entryOf(words, type)?.word ?? null, [words]);

    const plural = useCallback(type => entryOf(words, type)?.plural ?? null, [words]);

    const abbrev = useCallback(type => entryOf(words, type)?.abbrev
        ?? `${type || ''}`.slice(0, 2), [words]);

    const identifierShort = useCallback((type, number) => {
        const short = abbrev(type);
        if (!short) return null;
        return number ? `${short} ${number}` : short;
    }, [abbrev]);

    const stereoIdentifierShort = useCallback((type, numberLeft, numberRight) => {
        const left = identifierShort(type, numberLeft);
        if (!left || numberRight === undefined || numberRight === null) return left;
        return `${left} & ${numberRight}`;
    }, [identifierShort]);

    const spell = useCallback((name) => {
        if (typeof name !== 'string') return name;
        return name.replace(TYPE_TOKEN, (match) => {
            const replacement = entryOf(words, match.toLowerCase())?.word;
            if (!replacement) return match;
            const isLower = match[0] === match[0].toLowerCase();
            return isLower ? replacement.toLowerCase() : replacement;
        });
    }, [words]);

    const phrase = useCallback(key => phrases[key] ?? key, [phrases]);

    return useMemo(() => ({
        family,
        word,
        plural,
        abbrev,
        identifierShort,
        stereoIdentifierShort,
        spell,
        phrase,
    }), [
        family, word, plural, abbrev, identifierShort, stereoIdentifierShort, spell, phrase,
    ]);
};
