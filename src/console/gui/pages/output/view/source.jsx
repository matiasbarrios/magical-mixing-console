// Requirements
import {
    useDevice, useOutputOptions, useOutputSource, usePatchbayPatchOutIn,
    usePatchbayPatchOutInSource,
} from '@magical-mixing/mixers-react';
import {
    Flex, Separator, Text,
} from '@radix-ui/themes';
import { useMemo } from 'react';
import { useLanguage } from '../../../components/language';
import { BusIconNameLabeled, BusIconNameLinkLabeled } from '../../bus/view/name';
import { useInputNameTranslated } from '../../input/view/name';
import Link from '../../../components/base/link';
import { DropdownSelect } from '../../../components/base/dropdownSelect';


// Internal
const SourceDivider = () => (
    <Separator orientation="vertical" size="1" />
);


const SideName = ({ side, size, color }) => {
    const { t } = useLanguage();

    if (!side) return null;

    return (
        <>
            <SourceDivider />
            <Text size={size} color={color}>{ t(side) }</Text>
        </>
    );
};


const BusName = ({
    size = '2', color = 'gray', busId, side, noLink, tab,
}) => {
    const sideName = <SideName side={side} size={size} color={color} />;

    if (!noLink) {
        return <BusIconNameLinkLabeled busId={busId} size={size} suffix={sideName} tab={tab} />;
    }

    return (
        <Flex align="center" gapX="1" wrap="wrap">
            <BusIconNameLabeled busId={busId} size={size} />
            { sideName }
        </Flex>
    );
};


const InputName = ({
    size = '2', color = 'gray', inputId, side, noLink,
}) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { name } = useInputNameTranslated(inputId);
    const label = (
        <Flex align="center" gapX="1">
            <Text size={size} color={color}>{ t('Input') }</Text>
            <SourceDivider />
            <Text size={size} color={color}>{ name }</Text>
            <SideName side={side} size={size} color={color} />
        </Flex>
    );

    return (
        <Flex align="center" gapX="1" wrap="wrap">
            {!noLink && (
                <Link size={size} variant="ghost" color={color} to={`/input/${inputId}`} disabled={disabled}>
                    { label }
                </Link>
            )}
            {!!noLink && label}
        </Flex>
    );
};


// An FX output named by its number alone (Fx 1L) has no FX of ours to link to
const FxName = ({
    size = '2', color = 'gray', fxId, number, side, noLink,
}) => {
    const { disabled } = useDevice();
    const { t } = useLanguage();
    const label = (
        <Flex align="center" gapX="1">
            <Text size={size} color={color}>{ t('FX') }</Text>
            <SourceDivider />
            <Text size={size} color={color}>{ fxId ?? number }</Text>
            <SideName side={side} size={size} color={color} />
        </Flex>
    );
    if (fxId === undefined) return label;

    return (
        <Flex align="center" gapX="1" wrap="wrap">
            {!noLink && (
                <Link size={size} variant="ghost" color={color} to={`/fx/${fxId}`} disabled={disabled}>
                    { label }
                </Link>
            )}
            {!!noLink && label}
        </Flex>
    );
};


const PatchOutInName = ({ size = '2', color = 'gray', patchOutInId }) => {
    const { translateOption } = useLanguage();
    const { get } = usePatchbayPatchOutIn();
    return <Text size={size} color={color}>{ translateOption(get(patchOutInId)) }</Text>;
};


const SignalName = ({
    option, size = '2', noLink, busTab,
}) => {
    const { t } = useLanguage();
    if (!option) return null;
    if (option.type === 'input') {
        return <InputName color="gray" size={size} inputId={option.inputId} side={option.side} noLink={noLink} />;
    }
    if (option.type === 'bus') {
        return (
            <BusName
                color="gray"
                size={size}
                busId={option.busId}
                side={option.side}
                noLink={noLink}
                tab={busTab}
            />
        );
    }
    if (option.type === 'fx') {
        return (
            <FxName
                color="gray"
                size={size}
                fxId={option.fxId}
                number={option.number}
                side={option.side}
                noLink={noLink}
            />
        );
    }
    if (option.type === 'patchOutIn') {
        return <PatchOutInName size={size} patchOutInId={option.patchOutInId} />;
    }
    if (option.type === 'talkback') return <Text size={size} color="gray">{ t('Talkback') }</Text>;
    if (option.type === 'off') return <Text size={size} color="gray">{ t('Off') }</Text>;
    return null;
};


const PatchOutInSignal = ({ patchOutInId, size = '2', noLink }) => {
    const { value, get } = usePatchbayPatchOutInSource(patchOutInId);
    return <SignalName option={get(value)} size={size} noLink={noLink} />;
};


const FedSignal = ({ outputId, size = '2', noLink }) => {
    const { value, get } = useOutputSource(outputId);
    const option = get(value);

    if (!option) return null;
    if (option.type === 'patchOutIn') {
        return <PatchOutInSignal patchOutInId={option.patchOutInId} size={size} noLink={noLink} />;
    }
    return <SignalName option={option} size={size} noLink={noLink} />;
};


const useOutputFeed = (outputId) => {
    const { options } = useOutputOptions();
    return useMemo(() => options.find(o => o.id === outputId)?.feed, [options, outputId]);
};


const SourceTranslated = ({ size = '2', outputId, noLink }) => {
    const { has, value, get } = useOutputSource(outputId);
    const feed = useOutputFeed(outputId);

    if (!has) return null;
    if (feed && feed !== 'own') return <FedSignal outputId={outputId} size={size} noLink={noLink} />;
    return <SignalName option={get(value)} size={size} noLink={noLink} />;
};


const ORDER = ['off', 'bus', 'input', 'fx', 'talkback'];


const SignalSelect = ({
    has, value, set, options,
}) => {
    const { t } = useLanguage();

    const optionsFinal = useMemo(() => ORDER.flatMap(type => options.filter(o => o.type === type)),
        [options]);

    const option = useMemo(() => optionsFinal.find(o => o.id === value), [optionsFinal, value]);

    if (!has || value === undefined || !option) return null;

    return (
        <DropdownSelect.Root set={set}>
            <DropdownSelect.Trigger square variant="soft" color="gray">
                <SignalName option={option} noLink size="1" />
            </DropdownSelect.Trigger>
            <DropdownSelect.Content>
                <DropdownSelect.Label>{ t('Source') }</DropdownSelect.Label>
                {optionsFinal.map(o => (
                    <DropdownSelect.Option key={o.id} selected={value === o.id} id={o.id}>
                        <SignalName option={o} noLink />
                    </DropdownSelect.Option>
                ))}
            </DropdownSelect.Content>
        </DropdownSelect.Root>
    );
};


const SourceSelect = ({ outputId }) => {
    const source = useOutputSource(outputId);
    return <SignalSelect {...source} />;
};


const PatchOutInSignalSelect = ({ patchOutInId }) => {
    const source = usePatchbayPatchOutInSource(patchOutInId);
    return <SignalSelect {...source} />;
};


const FedSelect = ({ outputId }) => {
    const { value, get } = useOutputSource(outputId);
    const option = get(value);

    if (option?.type === 'patchOutIn') return <PatchOutInSignalSelect patchOutInId={option.patchOutInId} />;
    return <FedSignal outputId={outputId} size="1" noLink />;
};


export const SourceViewSelect = ({ outputId }) => {
    const feed = useOutputFeed(outputId);
    if (feed && feed !== 'own') return <FedSelect outputId={outputId} />;
    return <SourceSelect outputId={outputId} />;
};


// Exported
export {
    PatchOutInSignalSelect, SignalName, SourceTranslated, useOutputFeed,
};
