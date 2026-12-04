// Requirements
import { useCallback, useMemo, useState } from 'react';
import { Flex, IconButton, Text } from '@radix-ui/themes';
import {
    CheckIcon, CircleBackslashIcon, Pencil1Icon, PlayIcon, TrashIcon,
} from '@radix-ui/react-icons';
import {
    useDevice, useShowCueActive, useShowCueLoad, useShowCueName, useShowCueOrder,
    useShowCueScene, useShowCueSkip, useShowCueSnippet, useShowCueErase,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../components/language';
import { useUiSize } from '../../../components/theme';
import { Alert } from '../../../components/base/alert';
import { ICON_STYLE } from '../../../helpers/values';
import { useSceneFinalName } from '../../scene/name';
import { useSnippetFinalName } from '../../snippet/name';
import ShowPosition from '../../../components/showPosition';
import { useCueSlotReport } from './slots';
import { orderLabel, orderLevel, orderSort } from './order';
import Form from './form';


// Constants
const INDENT_REM = 0.625;


// Internal
const Bar = () => {
    const { textSize } = useUiSize();

    return <Text size={textSize} color="gray" wrap="nowrap">|</Text>;
};


const SceneName = ({ sceneId }) => {
    const { textSize } = useUiSize();
    const name = useSceneFinalName(sceneId);

    return <Text size={textSize} truncate>{ name }</Text>;
};


const SnippetName = ({ snippetId }) => {
    const { textSize } = useUiSize();
    const name = useSnippetFinalName(snippetId);

    return <Text size={textSize} truncate>{ name }</Text>;
};


// Exported
export default ({ cueId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();

    const { value: active } = useShowCueActive(cueId);
    const { value: order } = useShowCueOrder(cueId);
    const { value: name } = useShowCueName(cueId);
    const { value: skip, set: skipSet } = useShowCueSkip(cueId);
    const { value: sceneId } = useShowCueScene(cueId);
    const { value: snippetId } = useShowCueSnippet(cueId);
    const { load } = useShowCueLoad(cueId);
    const { erase } = useShowCueErase(cueId);

    useCueSlotReport(cueId, active, order);

    const [editing, setEditing] = useState(false);
    const openEdit = useCallback(() => setEditing(true), []);
    const toggleSkip = useCallback(() => skipSet(!skip), [skip, skipSet]);

    const label = useMemo(() => orderLabel(order), [order]);
    const style = useMemo(() => ({ order: orderSort(order) }), [order]);
    const indent = useMemo(() => ({
        paddingLeft: `${orderLevel(order) * INDENT_REM}rem`,
        opacity: skip ? 0.5 : undefined,
    }), [order, skip]);

    if (!active) return null;

    return (
        <Flex align="center" gapX="2" width="100%" wrap="nowrap" minWidth="0" style={style}>
            <Flex align="center" gapX="2" flexGrow="1" minWidth="0" style={indent}>
                <ShowPosition type="cue" id={cueId} />
                <Text size={textSize} color="gray" wrap="nowrap">{ label }</Text>
                {!!name && (
                    <Text size={textSize} truncate>{ name }</Text>
                )}
                {sceneId != null && <Bar />}
                {sceneId != null && <SceneName sceneId={sceneId} />}
                {snippetId != null && <Bar />}
                {snippetId != null && <SnippetName snippetId={snippetId} />}
            </Flex>
            <Flex flexShrink="0" align="center" gapX="1">
                <Alert onAccept={erase} title={`${t('Remove')} ${label}`} accept={t('Remove')}>
                    {doOpen => (
                        <IconButton
                            size={textSize}
                            variant="soft"
                            radius="full"
                            color="gray"
                            disabled={disabled}
                            onClick={doOpen}
                            aria-label={t('Remove')}
                        >
                            <TrashIcon style={ICON_STYLE} />
                        </IconButton>
                    )}
                </Alert>
                <IconButton
                    size={textSize}
                    variant="soft"
                    radius="full"
                    color="gray"
                    disabled={disabled}
                    onClick={openEdit}
                    aria-label={t('Edit')}
                >
                    <Pencil1Icon style={ICON_STYLE} />
                </IconButton>
                <IconButton
                    size={textSize}
                    variant="soft"
                    radius="full"
                    color={skip ? 'amber' : 'gray'}
                    disabled={disabled}
                    onClick={toggleSkip}
                    aria-label={t('Skip')}
                    aria-pressed={!!skip}
                >
                    {skip
                        ? <CircleBackslashIcon style={ICON_STYLE} />
                        : <CheckIcon style={ICON_STYLE} />}
                </IconButton>
                <IconButton
                    size={textSize}
                    variant="soft"
                    radius="full"
                    color="gray"
                    disabled={disabled}
                    onClick={load}
                    aria-label={t('Load')}
                >
                    <PlayIcon style={ICON_STYLE} />
                </IconButton>
            </Flex>
            {editing && <Form cueId={cueId} open={editing} onOpenChange={setEditing} />}
        </Flex>
    );
};
