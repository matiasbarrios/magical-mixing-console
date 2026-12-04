// Requirements
import {
    useCallback, useMemo, useState,
} from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@radix-ui/themes';
import { useSceneHas, useSceneOptions, useShowHas } from '@magical-mixing/mixers-react';
import ListStack from '../../components/layout/list/stack';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import ListPageShell from '../../components/layout/list/shell';
import { useListHeaderTrail } from '../../components/layout/headerTrail/hooks/useHeaderTrail';
import TextFieldErasable from '../../components/base/textFieldErasable';
import { ListFilterBar, ListFilterTitle, ListFilterActions } from '../../components/layout/list/filterBar';
import { ListFilterScope, useListFilterVisibility } from '../../components/layout/list/filterEmpty';
import { useSceneDefaultName, useSceneFinalName } from './name';
import ListDeviceRow from './listDeviceRow';


// Internal
const AppScenesLink = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { has: showHas } = useShowHas();

    const goToAppScenes = useCallback(() => {
        navigate('/scene/list/app');
    }, [navigate]);

    if (showHas) return null;

    return (
        <Button
            size={textSize}
            variant="soft"
            color="gray"
            onClick={goToAppScenes}
        >
            { t('Use app scenes for more') }
        </Button>
    );
};
const Element = ({ sceneId, filterBy }) => {
    const name = useSceneFinalName(sceneId);
    const identifier = useSceneDefaultName(sceneId);

    const hide = useMemo(() => {
        const filterLower = filterBy.toLowerCase();
        return !name.toLowerCase().includes(filterLower)
            && !identifier.toLowerCase().includes(filterLower);
    }, [name, identifier, filterBy]);

    useListFilterVisibility(sceneId, hide);

    if (hide) return null;

    return <ListDeviceRow sceneId={sceneId} />;
};


const Elements = ({ filterBy }) => {
    const { options } = useSceneOptions();

    return options.map(i => (
        <Element
            key={i.id}
            sceneId={i.id}
            filterBy={filterBy}
        />
    ));
};


const SceneDeviceList = ({ actions }) => {
    const { t } = useLanguage();
    const [filterBy, setFilterBy] = useState('');

    return (
        <ListPageShell>
            <ListFilterBar>
                <ListFilterTitle>
                    <TextFieldErasable
                        variant="surface"
                        placeholder={t('Name')}
                        value={filterBy}
                        set={setFilterBy}
                        debounceTime={250}
                        width="100%"
                    />
                </ListFilterTitle>
                <ListFilterActions>
                    { actions ?? <AppScenesLink /> }
                </ListFilterActions>
            </ListFilterBar>
            <ListFilterScope filterBy={filterBy}>
                <ListStack>
                    <Elements filterBy={filterBy} />
                </ListStack>
            </ListFilterScope>
        </ListPageShell>
    );
};


const List = () => {
    const { t } = useLanguage();

    useListHeaderTrail(t('Device scenes'));

    return <SceneDeviceList />;
};


// Exported
export { SceneDeviceList };


export default () => {
    const { has } = useSceneHas();
    if (!has) return null;
    return <List />;
};
