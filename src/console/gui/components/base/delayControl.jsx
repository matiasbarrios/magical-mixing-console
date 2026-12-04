// Requirements
import { useCallback, useState } from 'react';
import {
    Button, Dialog, Flex, Text,
} from '@radix-ui/themes';
import { useDevice } from '@magical-mixing/mixers-react';
import { useLanguage } from '../language';
import { useUiSize } from '../theme';
import DecimalInput from './decimalInput';
import DialogHeader from './dialogHeader';
import { ActiveToggleButton } from './activeToggleButton';


// Exported
export const DelayControl = ({ on, time, named = false }) => {
    const { disabled } = useDevice();
    const { t } = useLanguage();
    const { textSize } = useUiSize();

    const [opened, setOpened] = useState(false);
    const doOpen = useCallback(() => setOpened(true), [setOpened]);
    const doClose = useCallback(() => setOpened(false), [setOpened]);

    if (!on.has && !time.has) return null;

    const active = !on.has || on.value;
    let state = t('On', 'short');
    if (!active) state = t('Off', 'short');
    else if (time.has && time.value !== undefined) state = `${time.value.toFixed(1)} ms`;
    const label = named ? `${t('Delay')} ${state.toLowerCase()}` : state;

    return (
        <>
            <Button
                size={textSize}
                variant="soft"
                color={active ? 'blue' : 'gray'}
                disabled={disabled}
                onClick={doOpen}
                aria-label={t('Delay')}
            >
                <Text size={textSize} wrap="nowrap">{ label }</Text>
            </Button>
            <Dialog.Root open={opened} onOpenChange={setOpened}>
                <Dialog.Content aria-describedby={undefined}>
                    <DialogHeader>
                        { t('Delay') }
                    </DialogHeader>
                    <Flex direction="column" gapY="3">
                        {on.has && (
                            <Flex align="center" justify="between" gapX="3">
                                <Text size={textSize}>{ t('Delay') }</Text>
                                <ActiveToggleButton
                                    active={on.value}
                                    onClick={() => on.set(!on.value)}
                                    labels="onOff"
                                />
                            </Flex>
                        )}
                        {time.has && time.value !== undefined && (
                            <Flex align="center" justify="between" gapX="3">
                                <Text size={textSize} wrap="nowrap">{ `${t('Time')} (ms)` }</Text>
                                <DecimalInput
                                    value={time.value}
                                    set={time.set}
                                    onEnter={doClose}
                                    minimum={time.minimum}
                                    maximum={time.maximum}
                                />
                            </Flex>
                        )}
                    </Flex>
                </Dialog.Content>
            </Dialog.Root>
        </>
    );
};
