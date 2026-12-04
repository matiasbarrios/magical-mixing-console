// Requirements
import { useCallback, useMemo } from 'react';
import {
    Box, Flex, Separator, Text,
} from '@radix-ui/themes';
import { CheckIcon } from '@radix-ui/react-icons';
import { useAes50, useDevice, usePatchbaySource } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import { DropdownSelect } from '../../components/base/dropdownSelect';
import { ICON_STYLE, ICON_SPACER } from '../../helpers/values';
import { useCardCarries } from './card';
import { FADED } from './chain';


// Constants
// The family the card's channels go by in every list
const CARD = 'Card';

// What the desk sends out (Out, Aux) is a PatchOutIn of the Patchbay, and says so the way a
// Bus's Source does: "Patchbay | Aux 1-6", so it does not read like Aux In 1-6
const KIND_PREFIX = {
    patchOutIn: 'Patchbay',
};


// Internal
// The list in the order the driver gives it, cut where the family changes. A family of one
// is not worth a submenu, so it stays a plain choice, as does a source with no family.
const grouped = options => options.reduce((groups, o) => {
    const last = groups[groups.length - 1];
    if (o.category && last?.category === o.category) last.options.push(o);
    else groups.push({ category: o.category, options: [o] });
    return groups;
}, []);


// A choice that carries nothing right now is faded. The card's channels here are what
// comes back from it, so they are measured against its Card Inputs.
const PortFaded = ({ port, children }) => {
    const { has, connected } = useAes50(port);
    return children(!!has && connected === false);
};


const CardFaded = ({ first, last, children }) => {
    const carries = useCardCarries('in', first, last);
    return children(carries === 'none');
};


// Each check is asked only where it applies, since the driver takes a port as an id
const Faded = ({ option, children }) => {
    if (option.port) return <PortFaded port={option.port}>{ children }</PortFaded>;
    if (option.category === CARD && option.first !== undefined) {
        return <CardFaded first={option.first} last={option.last}>{ children }</CardFaded>;
    }
    return children(false);
};


const fadedStyle = faded => (faded ? { opacity: FADED } : undefined);


// A source's name, or a family's, with its kind in front where it has one
const Named = ({ kind, name }) => {
    const { t } = useLanguage();

    if (!KIND_PREFIX[kind]) return t(name);

    return (
        <Flex as="span" display="inline-flex" align="center" gapX="1">
            { t(KIND_PREFIX[kind]) }
            <Separator orientation="vertical" size="1" />
            { t(name) }
        </Flex>
    );
};


const SourceNamed = ({ option }) => <Named kind={option.kind} name={option.name} />;


const Option = ({ option, value, noWhiteSpace }) => {
    const { textSize } = useUiSize();

    return (
        <DropdownSelect.Option id={option.id} selected={value === option.id} noWhiteSpace={noWhiteSpace}>
            <Faded option={option}>
                {faded => (
                    <Text size={textSize} color="gray" wrap="nowrap" style={fadedStyle(faded)}>
                        <SourceNamed option={option} />
                    </Text>
                )}
            </Faded>
        </DropdownSelect.Option>
    );
};


const Group = ({ group, value }) => {
    const { textSize } = useUiSize();
    const holds = group.options.some(o => o.id === value);
    // A family is faded when none of it carries: the card's choices are in order, so the
    // first one carrying nothing means none of them does
    const [first] = group.options;

    return (
        <DropdownSelect.Sub>
            <DropdownSelect.SubTrigger>
                <Flex align="center" gapX="1">
                    {holds ? <CheckIcon style={ICON_STYLE} /> : <Box {...ICON_SPACER} />}
                    <Faded option={first}>
                        {faded => (
                            <Text size={textSize} color="gray" wrap="nowrap" style={fadedStyle(faded)}>
                                <Named kind={first.kind} name={group.category} />
                            </Text>
                        )}
                    </Faded>
                </Flex>
            </DropdownSelect.SubTrigger>
            <DropdownSelect.SubContent>
                {group.options.map(o => (
                    <Option key={o.id} option={o} value={value} noWhiteSpace={!holds} />
                ))}
            </DropdownSelect.SubContent>
        </DropdownSelect.Sub>
    );
};


// Exported
// What is wired to this point. The names come from the driver because a source here spans
// concepts the app has no single entity for: a run of eight connectors, or a pair of
// talkback microphones, is not an input, an output or a bus.
export default ({ pointId }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { disabled } = useDevice();
    const {
        has, value, set, options,
    } = usePatchbaySource(pointId);

    const selected = useMemo(() => options.find(o => o.id === value), [options, value]);

    const groups = useMemo(() => grouped(options), [options]);

    const setSource = useCallback(v => set(v), [set]);

    if (!has || !options.length) return null;

    return (
        <DropdownSelect.Root set={setSource}>
            <DropdownSelect.Trigger square size={textSize} variant="soft" color="gray" disabled={disabled}>
                <Text size={textSize} wrap="nowrap">
                    { selected ? <SourceNamed option={selected} /> : '' }
                </Text>
            </DropdownSelect.Trigger>
            <DropdownSelect.Content>
                <DropdownSelect.Label>{ t('Source') }</DropdownSelect.Label>
                {groups.map(g => (g.options.length > 1
                    ? <Group key={g.options[0].id} group={g} value={value} />
                    : <Option key={g.options[0].id} option={g.options[0]} value={value} />))}
            </DropdownSelect.Content>
        </DropdownSelect.Root>
    );
};
