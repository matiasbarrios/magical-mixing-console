// Requirements
import { useCallback } from 'react';
import {
    Box, Button, Flex, ScrollArea,
} from '@radix-ui/themes';
import {
    useDevice, useSceneScope, useSceneScopeOnAll,
} from '@magical-mixing/mixers-react';
import ListStack from '../../components/layout/list/stack';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import ScopeRow from './scopeRow';


// Internal
const ScopeFooter = ({ sceneId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const { set } = useSceneScopeOnAll(sceneId);
    const onAll = useCallback(() => set(true), [set]);
    const onNone = useCallback(() => set(false), [set]);

    return (
        <Flex align="center" justify="end" gap="1" pr="3">
            <Button size={textSize} variant="soft" color="gray" disabled={disabled} onClick={onAll}>
                { t('All') }
            </Button>
            <Button size={textSize} variant="soft" color="gray" disabled={disabled} onClick={onNone}>
                { t('None') }
            </Button>
        </Flex>
    );
};


// Exported
export default ({ sceneId }) => {
    const { has, options } = useSceneScope(sceneId);

    if (!has) return null;

    return (
        <Flex direction="column" gapY="2" width="100%" minWidth="0">
            <ScopeFooter sceneId={sceneId} />
            <ScrollArea type="auto" scrollbars="vertical" style={{ maxHeight: '40vh' }}>
                <Box pr="3">
                    <ListStack>
                        {options.map(i => (
                            <ScopeRow
                                key={i.id}
                                sceneId={sceneId}
                                element={i}
                            />
                        ))}
                    </ListStack>
                </Box>
            </ScrollArea>
        </Flex>
    );
};
