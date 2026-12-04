// Requirements
import { useCallback, useMemo, useState } from 'react';
import {
    Flex, IconButton, Text,
} from '@radix-ui/themes';
import { Pencil1Icon, PlayIcon, TrashIcon } from '@radix-ui/react-icons';
import {
    useDevice, useSnippetActive, useSnippetErase, useSnippetLoad, useSnippetSave,
} from '@magical-mixing/mixers-react';
import SaveIcon from '../../components/base/saveIcon';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import { Alert } from '../../components/base/alert';
import { ICON_STYLE } from '../../helpers/values';
import LoadDialog from '../scene/loadDialog';
import SaveDeviceDialog from '../scene/saveDeviceDialog';
import ShowPosition from '../../components/showPosition';
import Edit from './edit';
import Scope from './scope';
import { useSnippetFinalName } from './name';


// Exported
export default ({ snippetId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const name = useSnippetFinalName(snippetId);
    const { has: activeHas, value: activeValue } = useSnippetActive(snippetId);
    const { erase } = useSnippetErase(snippetId);
    const { load } = useSnippetLoad(snippetId);
    const { save } = useSnippetSave(snippetId);

    const occupied = useMemo(() => (activeHas && activeValue)
        || !activeHas, [activeHas, activeValue]);

    const [loadOpened, setLoadOpened] = useState(false);
    const [saveOpened, setSaveOpened] = useState(false);
    const [editOpened, setEditOpened] = useState(false);
    const loadShow = useCallback(() => setLoadOpened(true), []);
    const saveShow = useCallback(() => setSaveOpened(true), []);
    const editShow = useCallback(() => setEditOpened(true), []);

    return (
        <>
            <Flex align="center" gapX="1" width="100%" wrap="nowrap" minWidth="0">
                <Flex flexShrink="0" minWidth="0" align="center" gapX="1">
                    <ShowPosition type="snippet" id={snippetId} />
                    <Text size={textSize} truncate>{ name }</Text>
                </Flex>
                <Flex flexGrow="1" minWidth="0" />
                <Flex flexShrink="0" align="center" gapX="1">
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
                    onAccept={load}
                    description={t('Only what this snippet holds will change on this desk')}
                />
            )}
            {editOpened && (
                <Edit
                    snippetId={snippetId}
                    open={editOpened}
                    onOpenChange={setEditOpened}
                />
            )}
            {saveOpened && (
                <SaveDeviceDialog
                    open={saveOpened}
                    onOpenChange={setSaveOpened}
                    defaultName={name}
                    onAccept={save}
                    description={t('Only what is set to Yes will be captured into this snippet')}
                    scope={<Scope snippetId={snippetId} />}
                />
            )}
        </>
    );
};
