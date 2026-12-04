// Requirements
import { Flex, Text } from '@radix-ui/themes';
import { useBusGateSidechain, useBusGateSidechainOn } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../../../components/language';
import { ActiveToggleButton } from '../../../../../components/base/activeToggleButton';


// Exported
export default ({ busId }) => {
    const { t } = useLanguage();
    const { has } = useBusGateSidechain(busId);
    const { has: onHas, value: onValue, toggle } = useBusGateSidechainOn(busId);

    if (!has || !onHas || onValue === undefined) return null;

    return (
        <Flex direction="column" align="center" gapY="1">
            <Text size="1" color="gray" align="center">
                { t('Sidechain', undefined, true) }
            </Text>
            <ActiveToggleButton active={onValue} onClick={toggle} labels="onOff" />
        </Flex>
    );
};
