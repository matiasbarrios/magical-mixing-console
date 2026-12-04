// Requirements
import { useCallback, useMemo, useState } from 'react';
import {
    Box, Button, Flex, Text,
} from '@radix-ui/themes';
import {
    useDevice, usePatchbayHas, usePatchbayOptions, usePatchbayPlayback,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import {
    Label, LabelControlTable, LABEL_CONTROL_CLASS, LABEL_WIDTH,
} from '../../components/base/labelControlTable';
import ConditionalScrollY from '../../components/base/conditionalScrollY';
import EntityViewShell from '../../components/layout/entity/shell';
import { EntityTabsShell, useEntityTabs } from '../../components/layout/entity/tabs';
import HeaderTabBar from '../../components/layout/entity/headerTabBar';
import { useHeaderTrailCenter } from '../../components/layout/headerTrail/hooks/useHeaderTrailCenter';
import ListStack from '../../components/layout/list/stack';
import { useListHeaderTrail } from '../../components/layout/headerTrail/hooks/useHeaderTrail';
import { usePatchbayPointName } from './name';
import Source from './source';
import { CardState, useCardCarries, useCardPresent } from './card';
import { Aes50State, useAes50Connected } from './aes50';
import {
    CHEVRON_GAP, ChainToggle, FADED, LEVEL_INDENT, PatchbayNamed, PatchInOutBuses, PointChain,
    useChainOpened,
    usePointChain,
} from './chain';
import { CustomLeanedOn, useCustomLeanedOn, useReportCustom } from './custom';
import PatchOutInList from './patchOutIn';


// Constants
const SECTION_INDENT = `calc(${LEVEL_INDENT} - var(--space-1))`;

const SECTION_STYLE = { paddingLeft: SECTION_INDENT };

const TABS = [
    { id: 'in', label: 'In' },
    { id: 'out', label: 'Out' },
];

const SECTIONS = [
    {
        tab: 'in',
        title: 'In',
        patch: 'rec',
        of: p => p.direction === 'in' && p.type !== 'custom' && !p.playback,
    },
    {
        tab: 'in', title: 'Playback in', patch: 'playback', of: p => p.playback,
    },
    {
        tab: 'out', title: 'AES A', port: 'A', of: p => p.port === 'A',
    },
    {
        tab: 'out', title: 'AES B', port: 'B', of: p => p.port === 'B',
    },
    { tab: 'out', title: 'Card', of: p => p.type === 'card' },
    { tab: 'out', title: 'XLR', of: p => p.type === 'xlr' },
];

const PATCHES = [
    { id: 'rec', label: 'Rec' },
    { id: 'playback', label: 'Playback' },
];

const OUT_VIEWS = [
    { id: 'assignments', label: 'Assignments' },
    { id: 'configuration', label: 'Configuration' },
];

const CARD_SECTION = 'Card';

const NOWRAP_STYLE = { whiteSpace: 'nowrap' };

// Where the open tab is kept, so another screen can send somebody to a given one
const PATCHBAY_TAB_KEY = 'patchbay-tab';


// Internal
const Row = ({ label, faded, children }) => (
    <LabelControlTable.Row opacity={faded ? FADED : 1}>
        <LabelControlTable.Cell width={LABEL_WIDTH}>
            <Label wrap="pretty">
                { label }
            </Label>
        </LabelControlTable.Cell>
        <LabelControlTable.Cell>
            <Flex align="center" justify="end" width="100%" minWidth="0">
                { children }
            </Flex>
        </LabelControlTable.Cell>
    </LabelControlTable.Row>
);


const useCardFaded = (point) => {
    const [first, last] = `${point.number}`.split('-').map(Number);
    const carries = useCardCarries('out', first, last || first);
    return point.type === 'card' && point.direction === 'out' && carries === 'none';
};


const Point = ({ point }) => {
    useReportCustom(point.id);
    const carried = usePointChain(point);
    const faded = useCardFaded(point);

    // The input runs are named after the PatchInOuts they carry, so they say it the same way
    let own = point.name;
    if (point.type !== 'custom') {
        own = point.direction === 'in'
            ? <PatchbayNamed>{ point.name }</PatchbayNamed>
            : <span style={NOWRAP_STYLE}>{ point.name }</span>;
    }

    const name = carried.length
        ? (
            <Flex align="center" gapX={CHEVRON_GAP}>
                <ChainToggle pointId={point.id} />
                { own }
            </Flex>
        )
        : own;

    return (
        <>
            <Row label={name} faded={faded}>
                <Source pointId={point.id} />
            </Row>
            {!!carried.length && <PointChain pointId={point.id} carried={carried} />}
        </>
    );
};


const ViewSwitch = ({ views, value, onChange }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();

    return (
        <Flex align="center" justify="center" gapX="3" width="100%">
            {views.map((v) => {
                const active = v.id === value;
                return (
                    <Button
                        key={v.id}
                        size={textSize}
                        variant={active ? 'soft' : 'ghost'}
                        color={active ? 'blue' : 'gray'}
                        aria-pressed={active}
                        onClick={() => onChange(v.id)}
                        className="mmc-btn-nowrap"
                    >
                        { t(v.label) }
                    </Button>
                );
            })}
        </Flex>
    );
};


// Radix greys out a disabled button, so the selected one stays green and is dimmed and
// left without a pointer instead.
const SELECTED_STYLE = { pointerEvents: 'none', opacity: 0.6 };

const PatchSelected = ({ patch }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { disabled } = useDevice();
    const { value, set } = usePatchbayPlayback();

    const playback = patch === 'playback';
    const onClick = useCallback(() => set(playback), [set, playback]);

    if (value === undefined) return null;

    if (!!value === playback) {
        return (
            <Button
                size={textSize}
                variant="soft"
                color="green"
                aria-disabled
                tabIndex={-1}
                style={SELECTED_STYLE}
            >
                { t('Selected') }
            </Button>
        );
    }

    return (
        <Button size={textSize} variant="soft" color="green" disabled={disabled} onClick={onClick}>
            { t('Select this') }
        </Button>
    );
};


const PatchSelect = ({ value, onChange }) => (
    <Flex direction="column" align="center" gapY="3" width="100%">
        <ViewSwitch views={PATCHES} value={value} onChange={onChange} />
        <PatchSelected patch={value} />
    </Flex>
);


const SectionRows = ({ points }) => (
    <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
        {points.map(p => (
            <Point key={p.id} point={p} />
        ))}
    </LabelControlTable.List>
);


const Collapsible = ({
    title, openKey, startsOpen = true, state, children,
}) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const [opened] = useChainOpened(openKey, startsOpen);

    return (
        <Flex direction="column" gapY="2" width="100%">
            <Flex align="center" justify="between" gapX="2">
                <Flex align="center" gapX={CHEVRON_GAP}>
                    <ChainToggle pointId={openKey} startsOpen={startsOpen} />
                    <Text size={textSize} weight="medium" color="gray">
                        { typeof title === 'string' ? t(title) : title }
                    </Text>
                </Flex>
                { state }
            </Flex>
            {opened && <Box style={SECTION_STYLE}>{ children }</Box>}
        </Flex>
    );
};


// An AES50 port, or the card slot, with nothing in it starts closed: its rows lead nowhere
const PortSection = ({ title, port, points }) => {
    const connected = useAes50Connected(port);

    return (
        <Collapsible
            title={title}
            openKey={`section-${port}`}
            startsOpen={connected !== false}
            state={<Aes50State port={port} />}
        >
            <SectionRows points={points} />
        </Collapsible>
    );
};


const CardSection = ({ title, points }) => {
    const present = useCardPresent();

    return (
        <Collapsible title={title} openKey="section-card" startsOpen={present !== false} state={<CardState />}>
            <SectionRows points={points} />
        </Collapsible>
    );
};


const OutViewSelect = ({ value, onChange }) => (
    <ViewSwitch views={OUT_VIEWS} value={value} onChange={onChange} />
);


const Section = ({
    tab, title, port, points, showTitle,
}) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();

    if (port) return <PortSection title={title} port={port} points={points} />;
    if (title === CARD_SECTION) return <CardSection title={title} points={points} />;
    if (tab === 'out') {
        return (
            <Collapsible title={title} openKey={`section-${title}`}>
                <SectionRows points={points} />
            </Collapsible>
        );
    }

    return (
        <Flex direction="column" gapY="2" width="100%">
            { showTitle && (
                <Text size={textSize} weight="medium" color="gray">{ t(title) }</Text>
            ) }
            <SectionRows points={points} />
        </Flex>
    );
};


const CUSTOM_TITLES = {
    in: 'Custom in',
    out: 'Custom out',
};

const Custom = ({ named, direction }) => {
    const leanedOn = useCustomLeanedOn();

    const points = useMemo(() => named
        .filter(p => p.type === 'custom' && p.direction === direction && leanedOn.has(p.id)),
    [named, direction, leanedOn]);

    if (!points.length) return null;

    return (
        <Collapsible title={CUSTOM_TITLES[direction]} openKey={`custom-${direction}`} startsOpen={false}>
            <SectionRows points={points} />
        </Collapsible>
    );
};


const Sections = ({ sections, headings }) => sections.map(s => (
    <Section
        key={s.title}
        tab={s.tab}
        title={s.title}
        port={s.port}
        points={s.points}
        showTitle={headings}
    />
));


const sectionsFor = named => SECTIONS
    .map(s => ({
        tab: s.tab,
        title: s.title,
        port: s.port,
        patch: s.patch,
        points: named.filter(s.of),
    }))
    .filter(s => s.points.length);


const Patchbay = () => {
    const { t } = useLanguage();
    const pointName = usePatchbayPointName();
    const { options } = usePatchbayOptions();

    const { has: playbackHas, value: playback } = usePatchbayPlayback();

    // The patch on screen starts as the one in use and follows it, until one is picked
    const [picked, setPicked] = useState(null);
    const patchShown = picked ?? (playback ? 'playback' : 'rec');

    const [outView, setOutView] = useState(OUT_VIEWS[0].id);

    const named = useMemo(() => options.map(o => ({ ...o, name: pointName(o.id) })),
        [options, pointName]);

    const sections = useMemo(() => sectionsFor(named), [named]);

    const tabs = useMemo(() => TABS
        .filter(tab => sections.some(s => s.tab === tab.id))
        .map(tab => ({ id: tab.id, label: t(tab.label) })), [sections, t]);

    const defaultTab = useMemo(() => tabs[0]?.id, [tabs]);

    const { tabActive, onTabChange } = useEntityTabs({
        tabs,
        settingsKey: PATCHBAY_TAB_KEY,
        defaultTab,
    });

    const shown = useMemo(() => sections
        .filter(s => s.tab === tabActive)
        .filter(s => !playbackHas || !s.patch || s.patch === patchShown),
    [sections, tabActive, playbackHas, patchShown]);

    const patchSelect = playbackHas && tabActive === 'in';

    const configuration = tabActive === 'out' && outView === 'configuration';

    const headings = shown.length > 1;

    const headerTabs = useMemo(() => (tabs.length
        ? <HeaderTabBar tabs={tabs} active={tabActive} onChange={onTabChange} />
        : null), [tabs, tabActive, onTabChange]);

    useHeaderTrailCenter(headerTabs, true);

    return (
        <EntityViewShell>
            <EntityTabsShell
                tabs={tabs}
                tabActive={tabActive}
                onTabChange={onTabChange}
                hideTabBar
            >
                {(patchSelect || tabActive === 'out') && (
                    <Flex flexShrink="0" pb="4">
                        {patchSelect && <PatchSelect value={patchShown} onChange={setPicked} />}
                        {tabActive === 'out' && <OutViewSelect value={outView} onChange={setOutView} />}
                    </Flex>
                )}
                <ConditionalScrollY>
                    <PatchInOutBuses>
                        <CustomLeanedOn>
                            {/* Room above, so the hover of a chevron at the very top is not cut */}
                            <Box pt="1">
                                <ListStack>
                                    {configuration && <PatchOutInList />}
                                    {!configuration && <Sections sections={shown} headings={headings} />}
                                    {!configuration && <Custom named={named} direction="in" />}
                                    {!configuration && <Custom named={named} direction="out" />}
                                </ListStack>
                            </Box>
                        </CustomLeanedOn>
                    </PatchInOutBuses>
                </ConditionalScrollY>
            </EntityTabsShell>
        </EntityViewShell>
    );
};


// Exported
export { PATCHBAY_TAB_KEY };


export default () => {
    const { t } = useLanguage();
    const { has } = usePatchbayHas();

    useListHeaderTrail(t('Patchbay'));

    if (!has) return null;

    return <Patchbay />;
};
