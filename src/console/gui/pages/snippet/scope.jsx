// Requirements
import { useCallback, useMemo, useState } from 'react';
import {
    Box, Button, Flex, ScrollArea,
} from '@radix-ui/themes';
import {
    useDevice, useSnippetScope, useSnippetScopeOnAll,
} from '@magical-mixing/mixers-react';
import ListStack from '../../components/layout/list/stack';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import OverflowTabs from '../../components/base/overflowTabs';
import ScopeRow from './scopeRow';


// Constants
// The desk splits these across four encoders, one per map.
const GROUPS = [
    { id: 'eventtyp', label: 'Parameters' },
    { id: 'channels', label: 'Channels' },
    { id: 'auxbuses', label: 'Lines and Aux' },
    { id: 'maingrps', label: 'Matrices, Mains and Groups' },
];


// Internal
const ScopeFooter = ({ snippetId, scopeIds }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const { set } = useSnippetScopeOnAll(snippetId, scopeIds);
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
export default ({ snippetId }) => {
    const { t } = useLanguage();
    const { has, options } = useSnippetScope(snippetId);
    const [active, setActive] = useState(GROUPS[0].id);

    const tabs = useMemo(() => GROUPS
        .filter(g => options.some(o => o.field === g.id))
        .map(g => ({ id: g.id, label: t(g.label) })), [options, t]);

    const shown = useMemo(() => options.filter(o => o.field === active), [options, active]);
    const shownIds = useMemo(() => shown.map(o => o.id), [shown]);

    if (!has) return null;
    if (!tabs.length) return null;

    return (
        <Flex direction="column" gapY="2" width="100%" minWidth="0">
            <OverflowTabs tabs={tabs} active={active} onChange={setActive} />
            <ScopeFooter snippetId={snippetId} scopeIds={shownIds} />
            <ScrollArea type="auto" scrollbars="vertical" style={{ maxHeight: '40vh' }}>
                <Box pr="3">
                    <ListStack>
                        {shown.map(i => (
                            <ScopeRow
                                key={i.id}
                                snippetId={snippetId}
                                element={i}
                            />
                        ))}
                    </ListStack>
                </Box>
            </ScrollArea>
        </Flex>
    );
};
