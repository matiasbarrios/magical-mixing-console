// Requirements
import { useCallback } from 'react';
import { Dialog } from '@radix-ui/themes';
import { useLanguage } from '../../components/language';
import DialogHeader from '../../components/base/dialogHeader';
import {
    LabelControlTable, LABEL_CONTROL_CLASS,
} from '../../components/base/labelControlTable';
import { NameEdit } from './name';


// Exported
export default ({ open, onOpenChange }) => {
    const { t } = useLanguage();
    const close = useCallback(() => onOpenChange(false), [onOpenChange]);

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Content aria-describedby={undefined}>
                <DialogHeader>
                    { t('Show', 'noun') }
                </DialogHeader>
                <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
                    <NameEdit onEnter={close} />
                </LabelControlTable.List>
            </Dialog.Content>
        </Dialog.Root>
    );
};
