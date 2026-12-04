// Requirements
import { Flex } from '@radix-ui/themes';
import { useDevice, useShowScopeOn } from '@magical-mixing/mixers-react';
import { ActiveToggleButton } from '../../components/base/activeToggleButton';
import ScopeLabel from '../../components/scopeLabel';


// Exported
export default ({ element }) => {
    const { disabled } = useDevice();
    const { has, value: on, toggle } = useShowScopeOn(element.id);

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
            {has && (
                <Flex flexShrink="0">
                    <ActiveToggleButton active={on} onClick={toggle} disabled={disabled} labels="yesNo" />
                </Flex>
            )}
        </Flex>
    );
};
