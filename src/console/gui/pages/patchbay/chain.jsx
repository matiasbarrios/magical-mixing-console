// Requirements
import {
    createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import {
    Button, Flex, IconButton, Separator, Text,
} from '@radix-ui/themes';
import { ChevronDownIcon, ChevronRightIcon } from '@radix-ui/react-icons';
import { useNavigate } from 'react-router';
import {
    useBusOptions, useBusSourceId, useDevice, useOutputOptions, useOutputSource,
    usePatchbayPatchInOut, usePatchbayPatchInOutTalkback, usePatchbayPatchOutIn,
    usePatchbayPatchOutInSource, usePatchbayPlayback,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import { LabelControlTable } from '../../components/base/labelControlTable';
import { ICON_STYLE } from '../../helpers/values';
import { usePatchInOutInputName } from '../bus/view/sourceName';
import { BusIconNameLinkLabeled } from '../bus/view/name';
import ViewInput from '../input/view/openInput';
import ViewOutput from '../output/view/openOutput';
import { SignalName } from '../output/view/source';
import { useCardCarries } from './card';


// Constants
const FADED = 0.45;

// The icon, the chevron's own margin and the gap before the text.
const CHEVRON_GAP = '2';

const CHEVRON_INDENT = `calc(var(--mmc-icon-size) + var(--space-1) + var(--space-${CHEVRON_GAP}))`;

const LEVEL_INDENT = `calc(${CHEVRON_INDENT} / 2)`;

// A link takes the ghost button's padding on both sides, so plain words take the same as a
// margin. The line starts that much to the left, so its first link lines up with the level.
const GHOST_ROOM = '2';

const LINE_STYLE = { marginLeft: `calc(${LEVEL_INDENT} - var(--space-${GHOST_ROOM}))` };


const NOWRAP_STYLE = { whiteSpace: 'nowrap' };


// Variables
// Which Buses take each PatchInOut as their Source, by PatchInOut id, and which input runs
// are open. The runs are kept open across tabs and the filter, so they are held here and
// not in each row.
const Context = createContext({ byPatchInOut: {}, opened: {}, toggle: () => {} });


// Internal
// One Bus says which PatchInOut it takes, if any. Each Bus is asked once for the whole page,
// rather than once per PatchInOut.
const BusReport = ({ busId, report }) => {
    const { value, get } = useBusSourceId(busId);

    const patchInOutId = useMemo(() => {
        const option = value === undefined || value === null ? undefined : get(value);
        return option?.type === 'patchInOut' ? option.patchInOutId : null;
    }, [get, value]);

    useEffect(() => { report(busId, patchInOutId); }, [busId, patchInOutId, report]);

    useEffect(() => () => report(busId, null), [busId, report]);

    return null;
};


const Buses = ({ patchInOutId }) => {
    const { textSize } = useUiSize();
    const buses = useContext(Context).byPatchInOut[patchInOutId];

    if (!buses?.length) return <Text size={textSize} color="gray" mx={GHOST_ROOM}>—</Text>;

    return buses.map(busId => (
        <BusIconNameLinkLabeled key={busId} busId={busId} size={textSize} variant="ghost" tab="source" />
    ));
};


const TALKBACK_NAMES = {
    internal: 'Talkback internal',
    external: 'Talkback external',
};


const ViewTalkback = ({ microphone, mx = '1.5' }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const navigate = useNavigate();

    const onViewClick = useCallback((e) => {
        e.stopPropagation();
        navigate('/talkback');
    }, [navigate]);

    return (
        <Button
            size={textSize}
            variant="ghost"
            color="gray"
            disabled={disabled}
            onClick={onViewClick}
            aria-label={t('View talkback')}
            className="mmc-btn-nowrap"
            mx={mx}
        >
            { t(TALKBACK_NAMES[microphone]) }
        </Button>
    );
};


const PatchInOutArriving = ({ patchInOutId, inputTab }) => {
    const { textSize } = useUiSize();
    const { value: inputId, name } = usePatchInOutInputName(patchInOutId);
    const { value: microphone } = usePatchbayPatchInOutTalkback(patchInOutId);

    if (inputId !== null && inputId !== undefined) {
        return <ViewInput inputId={inputId} mx={GHOST_ROOM} tab={inputTab} />;
    }
    if (TALKBACK_NAMES[microphone]) return <ViewTalkback microphone={microphone} mx={GHOST_ROOM} />;
    return <Text size={textSize} color="gray" wrap="nowrap" mx={GHOST_ROOM}>{ name }</Text>;
};


const PatchbayNamed = ({ children }) => {
    const { t } = useLanguage();

    return (
        <Flex as="span" display="inline-flex" align="center" gapX="1" style={NOWRAP_STYLE}>
            { t('Patchbay') }
            <Separator orientation="vertical" size="1" />
            {/* A span of its own, so the name can still be found on its own */}
            <span>{ children }</span>
        </Flex>
    );
};


const Link = ({ patchInOut }) => {
    const { translateOption } = useLanguage();
    const { textSize } = useUiSize();

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell colSpan={2}>
                <Flex align="center" gapX="1" width="100%" minWidth="0" wrap="wrap" style={LINE_STYLE}>
                    <PatchInOutArriving patchInOutId={patchInOut.id} />
                    <Text size={textSize} color="gray">→</Text>
                    <Text size={textSize} color="gray" wrap="nowrap" mx={GHOST_ROOM}>
                        <PatchbayNamed>{ translateOption(patchInOut) }</PatchbayNamed>
                    </Text>
                    <Text size={textSize} color="gray">→</Text>
                    <Flex align="center" gapX="3" wrap="wrap">
                        <Buses patchInOutId={patchInOut.id} />
                    </Flex>
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


const LINKED = ['bus', 'fx'];

const Signal = ({ option }) => {
    const { textSize } = useUiSize();

    if (!option) return <Text size={textSize} color="gray" mx={GHOST_ROOM}>—</Text>;
    if (option.type === 'talkback' && TALKBACK_NAMES[option.number]) {
        return <ViewTalkback microphone={option.number} mx={GHOST_ROOM} />;
    }
    // By its name alone, as the In tab's chain names it: where it sits says what it is
    if (option.type === 'input') return <ViewInput inputId={option.inputId} mx={GHOST_ROOM} />;
    if (!LINKED.includes(option.type)) {
        return (
            <Flex as="span" display="inline-flex" mx={GHOST_ROOM}>
                <SignalName option={option} size={textSize} />
            </Flex>
        );
    }
    return <SignalName option={option} size={textSize} busTab="outputs" />;
};


// An Out, P16 or Aux, then the signal that feeds it: the Bus, most of the time
const PatchOutIn = ({ patchOutInId }) => {
    const { translateOption } = useLanguage();
    const { textSize } = useUiSize();
    const { get } = usePatchbayPatchOutIn();
    const { value, get: getSource } = usePatchbayPatchOutInSource(patchOutInId);

    return (
        <>
            <Text size={textSize} color="gray" wrap="nowrap" mx={GHOST_ROOM}>
                <PatchbayNamed>{ translateOption(get(patchOutInId)) }</PatchbayNamed>
            </Text>
            <Text size={textSize} color="gray">←</Text>
            <Signal option={getSource(value)} />
        </>
    );
};


const OutputArriving = ({ outputId }) => {
    const { value, get } = useOutputSource(outputId);
    const option = get(value);

    return option?.type === 'patchOutIn'
        ? <PatchOutIn patchOutInId={option.patchOutInId} />
        : <Signal option={option} />;
};


// The Output is the label, on the left, so the arrows point at it: XLR 1 ← Out 1 ← Main.
// A Card Output the card in the slot does not carry is faded.
const OutputLink = ({ outputId }) => {
    const { textSize } = useUiSize();
    const { get: outputGet } = useOutputOptions();
    const output = outputGet(outputId);
    const carries = useCardCarries('out', Number(output?.number));
    const faded = output?.type === 'card' && carries === 'none';

    return (
        <LabelControlTable.Row opacity={faded ? FADED : 1}>
            {/* One cell across both columns: the chain reads as one line from the Output on,
                not as a label and a control */}
            <LabelControlTable.Cell colSpan={2}>
                <Flex align="center" gapX="1" width="100%" minWidth="0" wrap="wrap" style={LINE_STYLE}>
                    <ViewOutput outputId={outputId} mx={GHOST_ROOM} />
                    <Text size={textSize} color="gray">←</Text>
                    <OutputArriving outputId={outputId} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


// Exported
export {
    CHEVRON_GAP, FADED, LEVEL_INDENT, OutputArriving, PatchbayNamed, PatchInOutArriving,
};


// Gathers which Buses take each PatchInOut, for every row of the page to read
export const PatchInOutBuses = ({ children }) => {
    const { options } = useBusOptions();
    const [taken, setTaken] = useState({});
    const [opened, setOpened] = useState({});

    // Only what somebody opened or closed is kept; anything else shows as it starts
    const toggle = useCallback((key, startsOpen) => setOpened(o => ({
        ...o,
        [key]: !(o[key] ?? startsOpen),
    })), []);

    const report = useCallback((busId, patchInOutId) => setTaken(t => (t[busId] === patchInOutId
        ? t
        : { ...t, [busId]: patchInOutId })), []);

    // In the order the Buses are listed, so a PatchInOut's Buses read as they do elsewhere
    const byPatchInOut = useMemo(() => options.reduce((all, o) => {
        const patchInOutId = taken[o.id];
        if (patchInOutId === null || patchInOutId === undefined) return all;
        return { ...all, [patchInOutId]: [...(all[patchInOutId] ?? []), o.id] };
    }, {}), [options, taken]);

    const state = useMemo(() => ({ byPatchInOut, opened, toggle }),
        [byPatchInOut, opened, toggle]);

    return (
        <Context.Provider value={state}>
            {options.map(o => <BusReport key={o.id} busId={o.id} report={report} />)}
            { children }
        </Context.Provider>
    );
};


// What a run opens onto. An input run in the patch that feeds the Buses carries
// PatchInOuts; what the other patch would put there is in its own row, so it has none. A
// run leaving the desk reaches Outputs. Empty for every other point.
export const usePointChain = (point) => {
    const { options } = usePatchbayPatchInOut();
    const { options: outputs } = useOutputOptions();
    const { value: playback } = usePatchbayPlayback();

    const inUse = point.playback ? playback === true : playback !== true;
    const isRun = point.type !== 'custom';

    return useMemo(() => {
        if (!isRun) return [];
        if (point.direction === 'out') {
            return outputs
                .filter(o => o.pointId === point.id)
                .sort((a, b) => a.position - b.position)
                .map(o => ({ outputId: o.id }));
        }
        if (!inUse) return [];
        return options
            .filter(o => (point.playback ? o.playbackPointId : o.pointId) === point.id)
            .map(o => ({ patchInOut: o }));
    }, [isRun, inUse, options, outputs, point]);
};


export const useChainOpened = (pointId, startsOpen = false) => {
    const { opened, toggle } = useContext(Context);
    const onToggle = useCallback(() => toggle(pointId, startsOpen), [toggle, pointId, startsOpen]);
    return [opened[pointId] ?? startsOpen, onToggle];
};


export const ChainToggle = ({ pointId, startsOpen = false }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const [opened, onToggle] = useChainOpened(pointId, startsOpen);

    return (
        <IconButton
            size={textSize}
            variant="ghost"
            color="gray"
            onClick={onToggle}
            // A ghost button's hover reaches past its edges, and this one sits at the edge.
            // CHEVRON_INDENT counts this margin.
            ml="1"
            aria-expanded={opened}
            aria-label={opened ? t('Collapse') : t('Expand')}
        >
            {opened ? <ChevronDownIcon style={ICON_STYLE} /> : <ChevronRightIcon style={ICON_STYLE} />}
        </IconButton>
    );
};


export const PointChain = ({ pointId, carried }) => {
    const [opened] = useChainOpened(pointId);

    if (!opened) return null;

    return carried.map(c => (c.patchInOut
        ? <Link key={`in-${c.patchInOut.id}`} patchInOut={c.patchInOut} />
        : <OutputLink key={`out-${c.outputId}`} outputId={c.outputId} />));
};
