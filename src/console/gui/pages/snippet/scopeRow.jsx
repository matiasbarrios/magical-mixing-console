// Requirements
import { useCallback } from 'react';
import { Flex } from '@radix-ui/themes';
import { useDevice, useSnippetScopeOn } from '@magical-mixing/mixers-react';
import { ActiveToggleButton } from '../../components/base/activeToggleButton';
import ScopeLabel from '../../components/scopeLabel';


// Exported
export default ({ snippetId, element }) => {
    const { disabled } = useDevice();
    const { has: onHas, value: on, toggle } = useSnippetScopeOn(snippetId, element.id);

    const stopRowOpen = useCallback((e) => {
        e.stopPropagation();
    }, []);

    return (
        <Flex
            align="center"
            gapX="1"
            width="100%"
            wrap="nowrap"
            minWidth="0"
        >
            <Flex flexShrink="0" minWidth="0">
                <ScopeLabel element={element} />
            </Flex>
            <Flex flexGrow="1" minWidth="0" />
            {onHas && (
                <Flex
                    flexShrink="0"
                    onPointerDown={stopRowOpen}
                    onClick={stopRowOpen}
                >
                    <ActiveToggleButton active={on} onClick={toggle} disabled={disabled} labels="yesNo" />
                </Flex>
            )}
        </Flex>
    );
};
