// Requirements
import { TriangleRightIcon } from '@radix-ui/react-icons';
import { useShowPosition } from '@magical-mixing/mixers-react';
import { ICON_STYLE } from '../helpers/values';
import { useLanguage } from './language';


// Internal
const useAtShowPosition = (type, id) => {
    const { has, value } = useShowPosition();
    return !!has && value?.type === type && value?.id === Number(id);
};


// Exported
// `type` is cue, scene or snippet
export default ({ type, id }) => {
    const { t } = useLanguage();
    const at = useAtShowPosition(type, id);

    if (!at) return null;

    return (
        <TriangleRightIcon
            style={{ ...ICON_STYLE, flexShrink: 0, color: 'var(--accent-11)' }}
            aria-label={t('Selected on the desk')}
            role="img"
        />
    );
};
