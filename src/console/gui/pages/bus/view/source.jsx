// Requirements
import {
    useBusSource, useBusSourceId, useBusSourceInput, useBusSourceTrim, useDevice, useBusSourceVolume,
    useBusSourceTrimPost, useInputGain, useInputPhantom, usePatchbayPlayback,
} from '@magical-mixing/mixers-react';
import {
    Box, DropdownMenu, Flex, Text,
} from '@radix-ui/themes';
import { CheckIcon } from '@radix-ui/react-icons';
import { useCallback, useMemo, useState } from 'react';
import { scaleLinear } from 'd3';
import {
    Label, LabelControlTable, LABEL_CONTROL_CLASS, LABEL_WIDTH,
} from '../../../components/base/labelControlTable';
import { useLanguage } from '../../../components/language';
import { useUiSize } from '../../../components/theme';
import { DropdownMenuTrigger } from '../../../components/base/dropdownMenuTrigger';
import { Meter, MeterSlider } from '../../../components/base/meterSlider';
import {
    minus60To0ToDecimal, ONE, ICON_STYLE, ICON_SPACER,
} from '../../../helpers/values';
import Phantom from '../../input/view/phantom';
import Gain, { useInputGainWords } from '../../input/view/gain';
import { useInputNameTranslated } from '../../input/view/name';
import PatchbaySource from '../../patchbay/source';
import { usePatchbayPointName } from '../../patchbay/name';
import { PatchInOutArriving } from '../../patchbay/chain';
import { SourceOptionName, SourceOptionResolvedName } from './sourceName';
import { DropdownMenuContent } from './../../../components/base/dropdownMenuContent';


// Internal
const VolumeMeter = ({ busId }) => {
    const { value } = useBusSourceVolume(busId);
    return (
        <Meter value={value} valueToDecimal={minus60To0ToDecimal} valuesShow />
    );
};


const Volume = ({ busId, label }) => {
    const { has } = useBusSourceVolume(busId);

    if (!has) return null;

    return (
        <Flex align="center" flexGrow="1" minWidth="0">
            <MeterSlider meter={<VolumeMeter busId={busId} />} trackStart={label} />
        </Flex>
    );
};


const TrimPostMeter = ({ busId, inputId }) => {
    const { has, value } = useBusSourceTrimPost(busId, inputId);
    if (!has) return null;
    return (
        <Meter
            value={value}
            valueToDecimal={minus60To0ToDecimal}
            valuesShow
        />
    );
};


const Trim = ({ busId, inputId, label }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { name } = useInputNameTranslated(inputId);
    const {
        has, value, set, minimum, maximum,
    } = useBusSourceTrim(busId, inputId);

    const gainToDecimal = useMemo(() => scaleLinear()
        .domain([minimum, maximum]).range([0, ONE]), [minimum, maximum]);
    const decimalToGain = useMemo(() => gainToDecimal.invert, [gainToDecimal]);

    if (!has) return null;

    const ariaLabel = `${t('Trim')}: ${name}`;

    return (
        <Flex align="center" flexGrow="1" minWidth="0">
            <MeterSlider
                value={value}
                set={set}
                minimum={minimum}
                maximum={maximum}
                valueToDecimal={gainToDecimal}
                decimalToValue={decimalToGain}
                ariaLabel={ariaLabel}
                disabled={disabled}
                valueShowAlways
                trackStart={label}
                meter={<TrimPostMeter busId={busId} inputId={inputId} />}
            />
        </Flex>
    );
};


const OptionName = ({ option }) => <Text size="2"><SourceOptionResolvedName option={option} /></Text>;


const SourceSelect = ({ busId }) => {
    const {
        value, set, options, get,
    } = useBusSourceId(busId);
    const { t } = useLanguage();
    const { disabled } = useDevice();

    const [opened, setOpened] = useState(false);
    const toggleOpened = useCallback(() => setOpened(o => !o), []);

    const selected = useMemo(() => (value !== undefined && value !== null ? get(value) : undefined),
        [get, value]);

    const nullOption = useMemo(() => (value === null ? options.find(o => o.id === null) : undefined),
        [value, options]);

    const onSelect = useCallback(inputId => () => {
        if (disabled) return;
        set(inputId);
    }, [disabled, set]);

    return (
        <DropdownMenu.Root open={opened} onOpenChange={setOpened}>
            <DropdownMenuTrigger
                square
                variant="soft"
                color="gray"
                onClick={toggleOpened}
                className="mmc-btn-nowrap"
            >
                <Text size="1" color="gray" weight="regular" wrap="nowrap">
                    <SourceOptionName option={selected ?? nullOption} />
                </Text>
            </DropdownMenuTrigger>
            <DropdownMenuContent size="2">
                <DropdownMenu.Label>
                    <Flex align="center" gapX="1">
                        <Box {...ICON_SPACER} />
                        <Text size="2">{ t('Source') }</Text>
                    </Flex>
                </DropdownMenu.Label>
                {options.map((o) => {
                    const selectedOption = o.id === value;
                    return (
                        <DropdownMenu.Item key={o.id === null ? 'null' : String(o.id)} onSelect={onSelect(o.id)}>
                            <Flex align="center" gapX="1" flexGrow="1">
                                {selectedOption && (
                                    <CheckIcon style={ICON_STYLE} />
                                )}
                                {!selectedOption && <Box {...ICON_SPACER} />}
                                <OptionName option={o} />
                            </Flex>
                        </DropdownMenu.Item>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu.Root>
    );
};


const SourceSelectRow = ({ busId }) => {
    const { t } = useLanguage();
    const { has } = useBusSourceId(busId);

    if (!has) return null;

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('Source') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <SourceSelect busId={busId} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


const PatchbayRow = ({ option }) => {
    const { value: playback } = usePatchbayPlayback();
    const pointName = usePatchbayPointName();
    const pointId = playback ? option.playbackPointId : option.pointId;

    if (pointId === null || pointId === undefined) return null;

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { pointName(pointId) }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <PatchbaySource pointId={pointId} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


const InputRow = ({ option }) => {
    const { t } = useLanguage();

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('Input') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <PatchInOutArriving patchInOutId={option.patchInOutId} inputTab="buses" />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


const SourceSelectRows = ({ busId }) => {
    const { has, value, get } = useBusSourceId(busId);

    const option = useMemo(() => (value === undefined || value === null ? undefined : get(value)),
        [get, value]);

    if (!has) return null;

    return (
        <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
            <SourceSelectRow busId={busId} />
            {option?.type === 'patchInOut' && <PatchbayRow option={option} />}
            {option?.type === 'patchInOut' && <InputRow option={option} />}
        </LabelControlTable.List>
    );
};


const GainWithPhantom = ({ inputId }) => {
    const { label: gainLabel } = useInputGainWords(inputId);
    const { has: gainHas } = useInputGain(inputId);
    const { has: phantomHas } = useInputPhantom(inputId);

    if (!gainHas && !phantomHas) return null;

    return (
        <Flex my="2" align="center" gapX="1" width="100%" minWidth="0">
            <Flex align="center" flexGrow="1" minWidth="0">
                <Gain inputId={inputId} minWidth="0" fullWidth label={gainLabel} />
            </Flex>
            <Flex align="center" flexShrink="0">
                <Phantom inputId={inputId} />
            </Flex>
        </Flex>
    );
};


const SourceLayout = ({ sliders }) => (
    <Flex
        align={{ initial: 'stretch', sm: 'center' }}
        gapX="1"
        gapY="2"
        flexGrow="1"
        minWidth="0"
        width={{ initial: '100%', sm: 'auto' }}
        direction={{ initial: 'column', sm: 'row' }}
    >
        { sliders }
    </Flex>
);


const TrimVolumeSliders = ({ busId, inputId }) => {
    const { t } = useLanguage();
    const { has: trimHas, value: trimValue } = useBusSourceTrim(busId, inputId);
    const { has: volumeHas } = useBusSourceVolume(busId);

    const trimHasValue = useMemo(() => trimHas && trimValue !== undefined, [trimHas, trimValue]);

    if (!trimHasValue && !volumeHas) return null;

    return (
        <SourceLayout
            sliders={(
                <>
                    {trimHasValue && (
                        <Trim busId={busId} inputId={inputId} label={t('Trim')} />
                    )}
                    {volumeHas && (
                        <Volume busId={busId} label={t('Volume')} />
                    )}
                </>
            )}
        />
    );
};


// The gain and phantom shown are the Input's that ends up feeding the bus, which through a
// Patchbay is not the option chosen. The trim is keyed by that Input where there is one.
const Source = ({ busId }) => {
    const { textSize } = useUiSize();
    const { has, value } = useBusSourceId(busId);
    const { value: inputId } = useBusSourceInput(busId);

    if (!has) return null;

    if (value === undefined) {
        return (
            <Text size={textSize} color="gray">
                &nbsp;
            </Text>
        );
    }

    return (
        <Flex direction="column" gap="2" width="100%">
            {inputId != null && <GainWithPhantom inputId={inputId} />}
            <SourceSelectRows busId={busId} />
            <TrimVolumeSliders busId={busId} inputId={inputId ?? value} />
        </Flex>
    );
};


// Exported
export { SourceSelect };

export default ({ busId }) => {
    const { has } = useBusSource(busId);
    if (!has) return null;
    return <Source busId={busId} />;
};
