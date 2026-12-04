// Requirements
import { Button, Text } from '@radix-ui/themes';
import { useDevice } from '@magical-mixing/mixers-react';
import { useLanguage } from '../language';
import { useUiSize } from '../theme';


// Internal
const useToggleLabel = (active, labels) => {
    const { t } = useLanguage();

    if (labels === 'onOff') {
        return active ? t('On', 'short') : t('Off', 'short');
    }

    // For a row that asks a question rather than switching something on the desk
    if (labels === 'yesNo') {
        return active ? t('Yes') : t('No');
    }

    return active ? t('Active', 'singular') : t('Inactive', 'singular');
};


// Exported
export const ActiveToggleButton = ({
    active, onClick, disabled: disabledProp, size: sizeProp, activeColor = 'blue', inactiveColor = 'gray',
    labels = 'activeInactive', ...rest
}) => {
    const { disabled: deviceDisabled } = useDevice();
    const { textSize } = useUiSize();
    const size = sizeProp ?? textSize;
    const disabled = disabledProp ?? deviceDisabled;
    const label = useToggleLabel(active, labels);

    return (
        <Button
            size={size}
            variant="soft"
            color={active ? activeColor : inactiveColor}
            onClick={onClick}
            disabled={disabled}
            {...rest}
        >
            <Text size={size}>
                { label }
            </Text>
        </Button>
    );
};
