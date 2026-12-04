// Requirements
import { useMemo } from 'react';
import {
    useSceneHas, useShowCueHas, useShowHas, useSnippetHas,
} from '@magical-mixing/mixers-react';
import { useEntityHeaderTrail } from '../../components/layout/headerTrail/hooks/useHeaderTrail';
import EntityViewShell from '../../components/layout/entity/shell';
import { EntityTabsShell, useEntityTabs } from '../../components/layout/entity/tabs';
import HeaderTabBar from '../../components/layout/entity/headerTabBar';
import { useHeaderTrailCenter } from '../../components/layout/headerTrail/hooks/useHeaderTrailCenter';
import ConditionalScrollY from '../../components/base/conditionalScrollY';
import { useLanguage } from '../../components/language';
import { SceneDeviceList } from '../scene/listDevice';
import { SnippetList } from '../snippet/list';
import ScopeDialog from './scopeDialog';
import CueList from './cue/list';


// Constants
const SHOW_TAB_KEY = 'show-tab';


// Internal
const Tabs = () => {
    const { t } = useLanguage();
    const { has: cueHas } = useShowCueHas();
    const { has: sceneHas } = useSceneHas();
    const { has: snippetHas } = useSnippetHas();

    const tabs = useMemo(() => {
        const res = [];
        if (cueHas) res.push({ id: 'cue', label: t('Cues') });
        if (sceneHas) res.push({ id: 'scene', label: t('Scenes') });
        if (snippetHas) res.push({ id: 'snippet', label: t('Snippets') });
        return res;
    }, [cueHas, sceneHas, snippetHas, t]);

    const { tabActive, onTabChange } = useEntityTabs({
        tabs, settingsKey: SHOW_TAB_KEY, defaultTab: 'cue',
    });

    const headerTabs = useMemo(() => (tabs.length
        ? <HeaderTabBar tabs={tabs} active={tabActive} onChange={onTabChange} />
        : null), [tabs, tabActive, onTabChange]);

    useHeaderTrailCenter(headerTabs);

    if (!tabs.length) return null;

    return (
        <EntityTabsShell tabs={tabs} tabActive={tabActive} onTabChange={onTabChange} hideTabBar>
            <ConditionalScrollY>
                {tabActive === 'cue' && <CueList />}
                {tabActive === 'scene' && <SceneDeviceList actions={<ScopeDialog />} />}
                {tabActive === 'snippet' && <SnippetList />}
            </ConditionalScrollY>
        </EntityTabsShell>
    );
};


const Show = () => {
    const instance = useMemo(() => ({ show: true }), []);

    useEntityHeaderTrail({ instance });

    return (
        <EntityViewShell>
            <Tabs />
        </EntityViewShell>
    );
};


// Exported
export default () => {
    const { has } = useShowHas();

    if (!has) return null;

    return <Show />;
};
