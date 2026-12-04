// Requirements
import { useMemo } from 'react';
import { Flex } from '@radix-ui/themes';
import ConditionalScrollY from '../../../components/base/conditionalScrollY';
import { useLanguage } from '../../../components/language';
import {
    EntityTabsShell, useEntityTabs,
} from '../../../components/layout/entity/tabs';
import HeaderTabBar from '../../../components/layout/entity/headerTabBar';
import { useHeaderTrailCenter } from '../../../components/layout/headerTrail/hooks/useHeaderTrailCenter';
import GeneralTop from './generalTop';
import Buses from './buses';


// Exported
export default ({ mgId }) => {
    const { t } = useLanguage();

    const tabs = useMemo(() => [
        { id: 'buses', label: t('Buses') },
    ], [t]);

    const { tabActive, onTabChange } = useEntityTabs({
        tabs,
        settingsKey: 'mg-view-tab',
        defaultTab: 'buses',
    });

    const headerTabPicker = useMemo(() => (
        tabs.length > 0
            ? (
                <HeaderTabBar
                    tabs={tabs}
                    active={tabActive}
                    onChange={onTabChange}
                />
            )
            : null
    ), [tabs, tabActive, onTabChange]);

    useHeaderTrailCenter(headerTabPicker);

    const generalHeader = useMemo(() => (
        <Flex flexShrink="0" justify="end" width="100%" minWidth="0" mb="3">
            <GeneralTop mgId={mgId} />
        </Flex>
    ), [mgId]);

    return (
        <EntityTabsShell
            tabs={tabs}
            tabActive={tabActive}
            onTabChange={onTabChange}
            header={generalHeader}
            hideTabBar
        >
            {tabActive === 'buses' && (
                <ConditionalScrollY>
                    <Buses mgId={mgId} />
                </ConditionalScrollY>
            )}
        </EntityTabsShell>
    );
};
