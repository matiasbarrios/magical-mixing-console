// Requirements
import { Dialog } from '@radix-ui/themes';
import { useSnippetOptions } from '@magical-mixing/mixers-react';
import { useMemo } from 'react';
import { useLanguage } from '../../components/language';
import DialogHeader from '../../components/base/dialogHeader';
import {
    LabelControlTable, LABEL_CONTROL_CLASS,
} from '../../components/base/labelControlTable';
import { NameEdit } from './name';


// Exported
export default ({ snippetId, open, onOpenChange }) => {
    const { t } = useLanguage();
    const { get } = useSnippetOptions();
    const element = useMemo(() => get(snippetId), [get, snippetId]);

    if (!element) return null;

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Content aria-describedby={undefined}>
                <DialogHeader>
                    { `${t('Snippet')} ${element.number}` }
                </DialogHeader>
                <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
                    <NameEdit snippetId={snippetId} onEnter={() => onOpenChange(false)} />
                </LabelControlTable.List>
            </Dialog.Content>
        </Dialog.Root>
    );
};
