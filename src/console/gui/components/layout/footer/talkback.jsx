// Requirements
import { Button, Flex } from '@radix-ui/themes';
import { useDevice, useTalkbackOptions } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../language';
import { useUiSize } from '../../theme';
import { useTalkbackPress } from '../../talkbackPress';


// Internal
const Path = ({ talkbackId, name }) => {
    const { disabled } = useDevice();
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { has, value, handlers } = useTalkbackPress(talkbackId);

    if (!has) return null;

    return (
        <Button
            size={textSize}
            variant={value ? 'solid' : 'soft'}
            color={value ? 'red' : 'gray'}
            {...handlers}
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
