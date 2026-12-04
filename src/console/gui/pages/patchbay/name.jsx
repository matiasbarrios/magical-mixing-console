// Requirements
import { useCallback } from 'react';
import { usePatchbayOptions } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';


// Constants
// The driver answers a type and a number and leaves the words to the app.
//
// Input runs are named after the PatchInOut they carry; output runs after the Outputs they
// reach, with "out", so a row does not read like one of its own options.
const WORDS = {
    input: 'In',
    auxin: 'Aux',
    aes50: 'AES out',
    card: 'Card out',
    xlr: 'XLR out',
};

const CUSTOM_WORDS = {
    in: 'Custom in',
    out: 'Custom out',
};

// The same run appears in both patches, so the row names its patch: the filter matches on
// the row's own name.
const PLAYBACK_WORDS = {
    input: 'Playback in',
    auxin: 'Playback aux',
};


// Exported
export const usePatchbayPointName = () => {
    const { t } = useLanguage();
    const { get } = usePatchbayOptions();

    return useCallback((pointId) => {
        const point = get(pointId);
        if (!point) return '';
        const own = t(WORDS[point.type] ?? CUSTOM_WORDS[point.direction] ?? point.type);
        const label = point.playback ? t(PLAYBACK_WORDS[point.type]) : own;
        return `${label} ${point.number ?? ''}`.trim();
    }, [get, t]);
};
