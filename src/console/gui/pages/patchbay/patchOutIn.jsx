// Requirements
import { Flex, Text } from '@radix-ui/themes';
import {
    usePatchbayPatchOutIn, usePatchbayPatchOutInDelayOn, usePatchbayPatchOutInDelayTime,
    usePatchbayPatchOutInPolarity, usePatchbayPatchOutInTap, usePatchbayPatchOutInVolume,
    usePatchbayPatchOutInVolumeHas,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import { DropdownSelect } from '../../components/base/dropdownSelect';
import { Meter, MeterSlider } from '../../components/base/meterSlider';
import { minus60To0ToDecimal } from '../../helpers/values';
import {
    Label, LabelControlTable, LABEL_CONTROL_CLASS, LABEL_WIDTH,
} from '../../components/base/labelControlTable';
import { DelayControl } from '../../components/base/delayControl';
import { PolarityToggle } from '../output/view/polarity';
import { PatchbayNamed } from './chain';


// Internal
const TapSelect = ({ patchOutInId }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const {
        has, value, set, options, get,
    } = usePatchbayPatchOutInTap(patchOutInId);

    if (!has || value === undefined) return null;

    return (
        <DropdownSelect.Root set={set}>
            <DropdownSelect.Trigger square size={textSize} variant="soft" color="gray">
                <Text size={textSize} wrap="nowrap">{ t(get(value)?.name ?? '') }</Text>
            </DropdownSelect.Trigger>
            <DropdownSelect.Content>
                <DropdownSelect.Label>{ t('Tap') }</DropdownSelect.Label>
                {options.map(o => (
                    <DropdownSelect.Option key={o.id} selected={value === o.id} id={o.id}>
                        <Text size={textSize} color="gray" wrap="nowrap">{ t(o.name) }</Text>
                    </DropdownSelect.Option>
                ))}
            </DropdownSelect.Content>
        </DropdownSelect.Root>
    );
};


const Polarity = ({ patchOutInId }) => {
    const polarity = usePatchbayPatchOutInPolarity(patchOutInId);
    if (!polarity.has) return null;
    return <PolarityToggle {...polarity} />;
};


const VolumeMeter = ({ patchOutInId }) => {
    const { value } = usePatchbayPatchOutInVolume(patchOutInId);

    return <Meter value={value} valueToDecimal={minus60To0ToDecimal} />;
};


const Volume = ({ patchOutInId }) => {
    const { has } = usePatchbayPatchOutInVolumeHas(patchOutInId);

    if (!has) return null;

    return (
        <Flex flexGrow="1" align="center" minWidth="0">
            <MeterSlider meter={<VolumeMeter patchOutInId={patchOutInId} />} />
        </Flex>
    );
};


// Only an Out has a delay
const Delay = ({ patchOutInId }) => {
    const on = usePatchbayPatchOutInDelayOn(patchOutInId);
    const time = usePatchbayPatchOutInDelayTime(patchOutInId);

    return <DelayControl on={on} time={time} named />;
};


const PatchOutIn = ({ option }) => {
    const { translateOption } = useLanguage();

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label wrap="pretty">
                    <PatchbayNamed>{ translateOption(option) }</PatchbayNamed>
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" gapX="2" width="100%" minWidth="0">
                    <Volume patchOutInId={option.id} />
                    <Polarity patchOutInId={option.id} />
                    <Delay patchOutInId={option.id} />
                    <TapSelect patchOutInId={option.id} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


// Exported
export default () => {
    const { has, options } = usePatchbayPatchOutIn();

    if (!has || !options.length) return null;

    return (
        <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
            {options.map(o => <PatchOutIn key={o.id} option={o} />)}
        </LabelControlTable.List>
    );
};
