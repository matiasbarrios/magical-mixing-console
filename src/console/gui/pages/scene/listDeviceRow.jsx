// Requirements
import { useCallback, useMemo, useState } from 'react';
import {
    Flex, IconButton, Text,
} from '@radix-ui/themes';
import { Pencil1Icon, PlayIcon, TrashIcon } from '@radix-ui/react-icons';
import {
    useDevice, useSceneActive, useSceneErase, useSceneLoad, useSceneSave,
} from '@magical-mixing/mixers-react';
import SaveIcon from '../../components/base/saveIcon';
import { Alert } from '../../components/base/alert';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import { ICON_STYLE } from '../../helpers/values';
import { useActiveDeviceScene } from '../../components/activeScene';
import ShowPosition from '../../components/showPosition';
import LoadDialog from './loadDialog';
import SaveDeviceDialog from './saveDeviceDialog';
import Edit from './edit';
import { useSceneFinalName } from './name';


// Exported
export default ({ sceneId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const name = useSceneFinalName(sceneId);
    const { has: activeHas, value: activeValue } = useSceneActive(sceneId);
    const { erase } = useSceneErase(sceneId);
    const { load } = useSceneLoad(sceneId);
    const { save } = useSceneSave(sceneId);
    const { setLoadedScene } = useActiveDeviceScene();

    const occupied = useMemo(() => (activeHas && activeValue)
        || !activeHas, [activeHas, activeValue]);

    const doLoad = useCallback(() => {
        load();
        setLoadedScene(sceneId);
    }, [load, setLoadedScene, sceneId]);

    const doSave = useCallback((sceneName) => {
        save(sceneName);
        setLoadedScene(sceneId);
    }, [save, setLoadedScene, sceneId]);

    const [loadOpened, setLoadOpened] = useState(false);
    const [saveOpened, setSaveOpened] = useState(false);
    const [editOpened, setEditOpened] = useState(false);
    const loadShow = useCallback(() => setLoadOpened(true), []);
    const saveShow = useCallback(() => setSaveOpened(true), []);
    const editShow = useCallback(() => setEditOpened(true), []);

    const stopRowOpen = useCallback((e) => {
        e.stopPropagation();
    }, []);

    return (
        <>
            <Flex
                align="center"
                gapX="1"
                width="100%"
                wrap="nowrap"
                minWidth="0"
            >
                <Flex flexShrink="0" minWidth="0" align="center" gapX="1">
                    <ShowPosition type="scene" id={sceneId} />
                    <Text size={textSize} truncate>{ name }</Text>
                </Flex>
                <Flex flexGrow="1" minWidth="0" />
                <Flex
                    flexShrink="0"
                    align="center"
                    gapX="1"
                    onPointerDown={stopRowOpen}
                    onClick={stopRowOpen}
                >
                    {occupied && (
                        <Alert onAccept={erase} title={`${t('Erase')} ${name}`} accept={t('Erase')}>
                            {doOpen => (
                                <IconButton
                                    size={textSize}
                                    variant="soft"
                                    radius="full"
                                    color="gray"
                                    disabled={disabled}
                                    onClick={doOpen}
                                    aria-label={t('Erase')}
                                >
                                    <TrashIcon style={ICON_STYLE} />
                                </IconButton>
                            )}
                        </Alert>
                    )}
                    {occupied && (
                        <IconButton
                            size={textSize}
                            variant="soft"
                            radius="full"
                            color="gray"
                            disabled={disabled}
                            onClick={editShow}
                            aria-label={`${t('Rename')} ${name}`}
                        >
                            <Pencil1Icon style={ICON_STYLE} />
                        </IconButton>
                    )}
                    {occupied && (
                        <IconButton
                            size={textSize}
                            variant="soft"
                            radius="full"
                            color="gray"
                            disabled={disabled}
                            onClick={loadShow}
                            aria-label={t('Load')}
                        >
                            <PlayIcon style={ICON_STYLE} />
                        </IconButton>
                    )}
                    <IconButton
                        size={textSize}
                        variant="soft"
                        radius="full"
                        color="gray"
                        disabled={disabled}
                        onClick={saveShow}
                        aria-label={t('Save')}
                    >
                        <SaveIcon />
                    </IconButton>
                </Flex>
            </Flex>
            {loadOpened && (
                <LoadDialog
                    open={loadOpened}
                    onOpenChange={setLoadOpened}
                    name={name}
                    sceneId={sceneId}
                    onAccept={doLoad}
                />
            )}
            {editOpened && (
                <Edit
                    sceneId={sceneId}
                    open={editOpened}
                    onOpenChange={setEditOpened}
                />
            )}
            {saveOpened && (
                <SaveDeviceDialog
                    open={saveOpened}
                    onOpenChange={setSaveOpened}
                    defaultName={name}
                    onAccept={doSave}
                />
            )}
        </>
    );
};
