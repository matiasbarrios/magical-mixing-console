// Requirements
import { useCallback, useState } from 'react';
import { Button, Dialog, Flex } from '@radix-ui/themes';
import { useDevice, useShowScope } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import DialogHeader from '../../components/base/dialogHeader';
import Scope from './scope';


// Exported
export default () => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const { has } = useShowScope();
    const [open, setOpen] = useState(false);
    const onOpen = useCallback(() => setOpen(true), []);

    if (!has) return null;

    return (
        <>
            <Button
                size={textSize}
                variant="soft"
                color="gray"
                disabled={disabled}
                onClick={onOpen}
            >
                { t('Scope') }
            </Button>
            <Dialog.Root open={open} onOpenChange={setOpen}>
                <Dialog.Content aria-describedby={undefined}>
                    <DialogHeader>
                        { t('Recall scope') }
                    </DialogHeader>
                    <Dialog.Description size={textSize} mb="3">
                        { t('Only what is set to Yes will change when this desk recalls a scene') }
                    </Dialog.Description>
                    <Flex width="100%" minWidth="0">
                        <Scope />
                    </Flex>
                </Dialog.Content>
            </Dialog.Root>
        </>
    );
};
