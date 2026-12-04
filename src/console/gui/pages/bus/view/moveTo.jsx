// Requirements
import { useCallback, useContext, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import {
    AlertDialog, Button, Flex, Text,
} from '@radix-ui/themes';
import {
    BUS_MOVE_CAPTURE_FAILED,
    BUS_MOVE_NOT_CHANNEL,
    BUS_MOVE_PREAMP,
    BUS_MOVE_STEREO_LINK,
    useBusMove,
    useBusOptions,
    useBusStereoLink,
    useDevice,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../components/language';
import { DropdownSelect } from '../../../components/base/dropdownSelect';
import { FallbackContext } from '../../../components/fallback/context';
import { useUiSize } from '../../../components/theme';
import { useVocabulary } from '../../../components/language/vocabulary';


// Constants
const MOVE_DESCRIPTION = 'Overwrites the destination channel and restores this one. Input assignment and outputs stay, so move the cable to the new input. Gain and phantom move with the channel.';

const MOVE_DESCRIPTION_BUS = 'Overwrites the destination bus, including who sends to it, and restores this one. Outputs stay.';

const COPY_DESCRIPTION = 'Overwrites the destination channel with this one. Its input assignment, outputs and insert stay. Gain and phantom are copied to its input.';

const COPY_DESCRIPTION_BUS = 'Overwrites the destination bus with this one, including who sends to it. Its outputs stay.';

const READ_FAILED = 'Could not read this channel. Nothing was changed.';

const READ_FAILED_BUS = 'Could not read this bus. Nothing was changed.';

const PREAMP_FAILED = 'The destination input cannot take this channel\'s gain and phantom. Nothing was changed.';

const UNLINK = 'Unlink to move or copy';

const MOVABLE_TYPES = ['channel', 'secondary'];

const MODES = {
    move: {
        label: 'Move to',
        busy: 'Moving...',
        description: MOVE_DESCRIPTION,
        descriptionBus: MOVE_DESCRIPTION_BUS,
        accept: 'Move channel',
        acceptBus: 'Move bus',
    },
    copy: {
        label: 'Copy to',
        busy: 'Copying...',
        description: COPY_DESCRIPTION,
        descriptionBus: COPY_DESCRIPTION_BUS,
        accept: 'Copy channel',
        acceptBus: 'Copy bus',
    },
};


// Internal
const fallbackKey = busId => `bus-${busId}`;


const TargetOption = ({ option }) => {
    const { textSize } = useUiSize();
    const { identifierShort } = useVocabulary();
    const { has, value } = useBusStereoLink(option.id);
    const unavailable = has !== true || value === undefined || !!value;

    return (
        <DropdownSelect.Option id={option.id} disabled={unavailable} noWhiteSpace>
            <Text size={textSize}>
                { identifierShort(option.type, option.number) }
            </Text>
        </DropdownSelect.Option>
    );
};


const TargetDropdown = ({
    mode, targets, busyMode, onPick,
}) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { disabled } = useDevice();
    const { label, busy } = MODES[mode];
    const set = useCallback(id => onPick(mode, id), [onPick, mode]);

    return (
        <DropdownSelect.Root set={set}>
            <DropdownSelect.Trigger
                square
                size={textSize}
                variant="soft"
                color="gray"
                disabled={disabled || !!busyMode}
            >
                <Text size={textSize}>
                    { busyMode === mode ? t(busy) : t(label) }
                </Text>
            </DropdownSelect.Trigger>
            <DropdownSelect.Content>
                <DropdownSelect.Label>{ t(label) }</DropdownSelect.Label>
                {targets.map(option => (
                    <TargetOption key={option.id} option={option} />
                ))}
            </DropdownSelect.Content>
        </DropdownSelect.Root>
    );
};


// Exported
const MoveTo = ({
    busId, onDone, onBusy, onError,
}) => {
    const { t } = useLanguage();
    const { identifierShort } = useVocabulary();
    const { textSize } = useUiSize();
    const { disabled } = useDevice();
    const navigate = useNavigate();
    const { get, ofType } = useBusOptions();
    const bus = useMemo(() => get(busId), [get, busId]);
    const { has: stereoHas, value: stereoValue } = useBusStereoLink(busId);
    const { move, copy } = useBusMove(busId);
    const { icons, setIcons, colors, setColors } = useContext(FallbackContext);

    const [pending, setPending] = useState(null);
    const [busyMode, setBusyMode] = useState(null);

    const targets = useMemo(() => {
        if (!bus || !MOVABLE_TYPES.includes(bus.type)) return [];
        return ofType(bus.type).filter(option => option.id !== busId);
    }, [bus, ofType, busId]);
    const pendingTarget = useMemo(() => (
        pending ? targets.find(option => option.id === pending.id) || null : null
    ), [targets, pending]);
    const isSecondary = bus?.type === 'secondary';
    const sourceLinked = !!(stereoHas && stereoValue);

    const setBusy = useCallback((mode) => {
        setBusyMode(mode);
        if (onBusy) onBusy(!!mode);
    }, [onBusy]);

    const errorText = useCallback((reason) => {
        if (reason === BUS_MOVE_PREAMP) return t(PREAMP_FAILED);
        if (reason === BUS_MOVE_STEREO_LINK) return t(UNLINK);
        if (reason === BUS_MOVE_CAPTURE_FAILED || reason === BUS_MOVE_NOT_CHANNEL) {
            return t(isSecondary ? READ_FAILED_BUS : READ_FAILED);
        }
        return null;
    }, [isSecondary, t]);

    const onPick = useCallback((mode, id) => {
        if (busyMode) return;
        onError(null);
        setPending({ mode, id });
    }, [busyMode, onError]);

    const onConfirmOpenChange = useCallback((open) => {
        if (!open) setPending(null);
    }, []);

    const onAccept = useCallback(async () => {
        if (!pending || busyMode) return;
        const { mode, id: destId } = pending;
        const keepSource = mode === 'copy';

        onError(null);
        setBusy(mode);
        try {
            const result = await (keepSource ? copy(destId) : move(destId));
            if (!result.ok) {
                onError(errorText(result.reason));
                return;
            }

            const fromKey = fallbackKey(busId);
            const toKey = fallbackKey(destId);
            setIcons({
                ...icons,
                [toKey]: icons[fromKey] ?? null,
                ...(!keepSource && { [fromKey]: null }),
            });
            setColors({
                ...colors,
                [toKey]: colors[fromKey] ?? null,
                ...(!keepSource && { [fromKey]: null }),
            });
            onDone();
            if (!keepSource) navigate(`/bus/${destId}`);
        } catch (e) {
            console.error('Channel transfer', e.message);
            onError(errorText(BUS_MOVE_CAPTURE_FAILED));
        } finally {
            setBusy(null);
        }
    }, [
        pending, busyMode, onError, setBusy, copy, move, errorText, busId, icons, setIcons,
        colors, setColors, onDone, navigate,
    ]);

    if (!bus || !MOVABLE_TYPES.includes(bus.type)) return null;
    if (stereoHas && stereoValue === undefined) return null;

    if (sourceLinked) {
        return (
            <Text size={textSize} color="gray">
                { t(UNLINK) }
            </Text>
        );
    }

    const pendingMode = MODES[pending?.mode ?? 'move'];
    const pendingLabel = pendingTarget
        ? identifierShort(pendingTarget.type, pendingTarget.number)
        : '';

    return (
        <>
            <Flex align="center" gapX="2">
                <TargetDropdown mode="move" targets={targets} busyMode={busyMode} onPick={onPick} />
                <TargetDropdown mode="copy" targets={targets} busyMode={busyMode} onPick={onPick} />
            </Flex>
            <AlertDialog.Root open={pending !== null} onOpenChange={onConfirmOpenChange}>
                <AlertDialog.Content maxWidth="450px">
                    <AlertDialog.Title>
                        { pendingLabel ? `${t(pendingMode.label)} ${pendingLabel}?` : t(pendingMode.label) }
                    </AlertDialog.Title>
                    <AlertDialog.Description size={textSize}>
                        { t(isSecondary ? pendingMode.descriptionBus : pendingMode.description) }
                    </AlertDialog.Description>
                    <Flex justify="end" gapX="3" mt="4">
                        <AlertDialog.Cancel>
                            <Button size={textSize} variant="soft" color="gray">
                                { t('Cancel') }
                            </Button>
                        </AlertDialog.Cancel>
                        <AlertDialog.Action>
                            <Button
                                size={textSize}
                                variant="soft"
                                color="red"
                                onClick={onAccept}
                                disabled={disabled || !!busyMode}
                            >
                                { t(isSecondary ? pendingMode.acceptBus : pendingMode.accept) }
                            </Button>
                        </AlertDialog.Action>
                    </Flex>
                </AlertDialog.Content>
            </AlertDialog.Root>
        </>
    );
};


export default MoveTo;
