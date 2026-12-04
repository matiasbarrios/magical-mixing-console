// Requirements
import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router';
import {
    useDevice, usePatchbayPatchOutIn, usePatchbayPatchOutInOutputs, usePatchbayPatchOutInSource,
} from '@magical-mixing/mixers-react';
import {
    Button, DropdownMenu, Flex, IconButton, Separator, Text,
} from '@radix-ui/themes';
import { MinusIcon } from '@radix-ui/react-icons';
import { REMOVE_ROAM_ID, focusRoamAttrs } from '../../../helpers/hotkeys/focusRoam';
import { useLanguage } from '../../../components/language';
import { useUiSize } from '../../../components/theme';
import { useDeviceSettings } from '../../../components/global/settings';
import { PATCHBAY_TAB_KEY } from '../../patchbay';
import { ICON_STYLE } from '../../../helpers/values';
import ViewOutput from '../../output/view/openOutput';
import { useOutputNameTranslated } from '../../output/view/name';
import { DropdownMenuSubContent } from './../../../components/base/dropdownMenuContent';


// Constants
const TYPES = ['out', 'p16', 'aux'];


// Internal
const useBusOnPatchOutIn = (patchOutInId, busId) => {
    const {
        has, value, set, options, get,
    } = usePatchbayPatchOutInSource(patchOutInId);

    const busOption = useMemo(() => options.find(o => o.type === 'bus' && o.busId === busId),
        [options, busId]);
    const offOption = useMemo(() => options.find(o => o.type === 'off'), [options]);
    const carried = has && get(value)?.type === 'bus' && get(value)?.busId === busId;

    return {
        has, set, busOption, offOption, carried,
    };
};


const PatchOutInLabel = ({ patchOutInId }) => {
    const { translateOption } = useLanguage();
    const { get } = usePatchbayPatchOutIn();
    return translateOption(get(patchOutInId));
};


const Reached = ({ patchOutInId }) => {
    const { textSize } = useUiSize();
    const { value } = usePatchbayPatchOutInOutputs(patchOutInId);

    if (value === undefined) return null;
    if (!value.length) return <Text size={textSize} color="gray">—</Text>;

    return value.map(outputId => <ViewOutput key={outputId} outputId={outputId} mx="0" />);
};


const PatchbayLink = ({ patchOutInId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const navigate = useNavigate();
    const [, setTab] = useDeviceSettings(PATCHBAY_TAB_KEY, 'in');

    const open = useCallback((e) => {
        e.stopPropagation();
        setTab('out');
        navigate('/patchbay');
    }, [navigate, setTab]);

    return (
        <Button
            size={textSize}
            variant="ghost"
            color="gray"
            disabled={disabled}
            onClick={open}
            className="mmc-btn-nowrap"
            ml="2"
        >
            <Flex as="span" display="inline-flex" align="center" gapX="1">
                { t('Patchbay') }
                <Separator orientation="vertical" size="1" />
                <PatchOutInLabel patchOutInId={patchOutInId} />
            </Flex>
        </Button>
    );
};


const Row = ({ patchOutInId, busId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const { set, offOption, carried } = useBusOnPatchOutIn(patchOutInId, busId);

    const unassign = useCallback(() => {
        if (offOption) set(offOption.id);
    }, [offOption, set]);

    if (!carried) return null;

    return (
        <Flex align="center" gapX="1" width="100%" wrap="nowrap" minWidth="0">
            <Flex align="center" gapX="3" flexGrow="1" minWidth="0" wrap="wrap">
                <PatchbayLink patchOutInId={patchOutInId} />
                <Text size={textSize} color="gray">→</Text>
                <Flex align="center" gapX="4" wrap="wrap">
                    <Reached patchOutInId={patchOutInId} />
                </Flex>
            </Flex>
            <IconButton
                variant="soft"
                color="gray"
                size={textSize}
                radius="full"
                onClick={unassign}
                disabled={disabled || !offOption}
                aria-label={t('Unassign output')}
                {...focusRoamAttrs(REMOVE_ROAM_ID)}
            >
                <MinusIcon style={ICON_STYLE} />
            </IconButton>
        </Flex>
    );
};


const OutputName = ({ outputId }) => {
    const { name } = useOutputNameTranslated(outputId);
    return name;
};


// Said, not linked: the whole menu item is already the click that adds it.
const ReachedNames = ({ patchOutInId }) => {
    const { value } = usePatchbayPatchOutInOutputs(patchOutInId);

    if (value === undefined) return null;

    return (
        <>
            {' → '}
            {!value.length && '—'}
            {value.map((outputId, i) => (
                <span key={outputId}>
                    {i > 0 && ', '}
                    <OutputName outputId={outputId} />
                </span>
            ))}
        </>
    );
};


const AddItem = ({ patchOutInId, busId }) => {
    const { set, busOption, carried } = useBusOnPatchOutIn(patchOutInId, busId);

    const assign = useCallback(() => {
        if (busOption) set(busOption.id);
    }, [busOption, set]);

    if (!busOption || carried) return null;

    return (
        <DropdownMenu.Item onSelect={assign}>
            <PatchOutInLabel patchOutInId={patchOutInId} />
            <ReachedNames patchOutInId={patchOutInId} />
        </DropdownMenu.Item>
    );
};


const AddPerType = ({ type, busId, options }) => {
    const { t, translateOption } = useLanguage();
    const { disabled } = useDevice();
    const elements = useMemo(() => options.filter(o => o.type === type), [options, type]);

    if (!elements.length) return null;

    return (
        <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger disabled={disabled}>
                <Flex as="span" display="inline-flex" align="center" gapX="1">
                    { t('Patchbay') }
                    <Separator orientation="vertical" size="1" />
                    { translateOption({ type, number: '' }) }
                </Flex>
            </DropdownMenu.SubTrigger>
            <DropdownMenuSubContent size="2">
                {elements.map(e => <AddItem key={e.id} patchOutInId={e.id} busId={busId} />)}
            </DropdownMenuSubContent>
        </DropdownMenu.Sub>
    );
};


// Exported
export const PatchOutInRows = ({ busId }) => {
    const { has, options } = usePatchbayPatchOutIn();

    if (!has) return null;

    return options.map(o => <Row key={o.id} patchOutInId={o.id} busId={busId} />);
};


// The PatchOutIn groups of the one Add menu, next to the Outputs that pick their own
export const AddPatchOutInGroups = ({ busId }) => {
    const { has, options } = usePatchbayPatchOutIn();

    if (!has || !options.length) return null;

    return TYPES.map(type => (
        <AddPerType key={type} type={type} busId={busId} options={options} />
    ));
};
