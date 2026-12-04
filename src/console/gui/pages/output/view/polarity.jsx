// Requirements
import { Circle, CircleSlash2 } from 'lucide-react';
import { IconButton } from '@radix-ui/themes';
import { useDevice } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../components/language';
import { useUiSize } from '../../../components/theme';
import { ICON_STYLE } from '../../../helpers/values';


// Exported
export const PolarityToggle = ({ has, value, toggle }) => {
    const { disabled } = useDevice();
    const { t } = useLanguage();
    const { textSize } = useUiSize();

    if (!has) return null;

    return (
        <IconButton
            size={textSize}
            variant="soft"
            radius="full"
            color={value ? 'green' : 'gray'}
            disabled={disabled}
            onClick={toggle}
            aria-label={t('Polarity')}
        >
            {value
                ? <CircleSlash2 style={ICON_STYLE} />
                : <Circle style={ICON_STYLE} />}
        </IconButton>
    );
};
