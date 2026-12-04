// Requirements
import { useCallback } from 'react';
import {
    Button, Dialog, Flex,
} from '@radix-ui/themes';
import { useDevice } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import DialogHeader from '../../components/base/dialogHeader';
import SceneScope from './scope';


// Exported
export default ({
    open, onOpenChange, name, onAccept, sceneId, scope, description,
}) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();

    const doLoad = useCallback(() => {
        onAccept();
        onOpenChange(false);
    }, [onAccept, onOpenChange]);

    const scoped = scope || sceneId != null;

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Content aria-describedby={undefined}>
                <DialogHeader>
                    { `${t('Load')} ${name}` }
                </DialogHeader>
                {(description || scoped) && (
                    <Dialog.Description size={textSize} mb="3">
                        { description || t('Only what is set to Yes will change on this desk') }
                    </Dialog.Description>
                )}
                {scoped && (
                    <Flex mb="4" width="100%" minWidth="0">
                        { scope || <SceneScope sceneId={sceneId} /> }
                    </Flex>
                )}
                <Flex justify="end" pr={scoped ? '3' : '0'}>
                    <Button
                        size={textSize}
                        variant="soft"
                        color="green"
                        onClick={doLoad}
                        disabled={disabled}
                    >
                        { t('Load') }
                    </Button>
                </Flex>
            </Dialog.Content>
        </Dialog.Root>
    );
};
