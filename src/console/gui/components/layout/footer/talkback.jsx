// Requirements
import { useCallback } from 'react';
import { Button, Flex } from '@radix-ui/themes';
import { useDevice, useTalkbackOn, useTalkbackOptions } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../language';
import { useUiSize } from '../../theme';


// Internal
// Whether pressing latches or lasts only while held is the desk's `latch`, not this button's.
const Path = ({ talkbackId, name }) => {
    const { disabled } = useDevice();
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { has, value, toggle } = useTalkbackOn(talkbackId);

    const talk = useCallback(() => toggle(), [toggle]);

    if (!has) return null;

    return (
        <Button
            size={textSize}
            variant={value ? 'solid' : 'soft'}
            color={value ? 'red' : 'gray'}
            onClick={talk}
            disabled={disabled}
            aria-pressed={!!value}
        >
            {`${t('Tkb')} ${name}`}
        </Button>
    );
};


// Exported
export default () => {
    const { options } = useTalkbackOptions();

    if (!options.length) return null;

    return (
        <Flex align="center" gapX="2" wrap="nowrap">
            {options.map(o => (
                <Path key={o.id} talkbackId={o.id} name={o.name} />
            ))}
        </Flex>
    );
};
