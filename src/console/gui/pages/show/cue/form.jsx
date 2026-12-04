// Requirements
import {
    useCallback, useEffect, useMemo, useState,
} from 'react';
import { Dialog, Flex, Text } from '@radix-ui/themes';
import {
    useDevice, useSceneOptions, useShowCueActive, useShowCueName, useShowCueOrder,
    useShowCueScene, useShowCueSkip, useShowCueSnippet, useSnippetOptions,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../components/language';
import { useUiSize } from '../../../components/theme';
import DialogHeader from '../../../components/base/dialogHeader';
import DecimalInput from '../../../components/base/decimalInput';
import TextFieldErasable from '../../../components/base/textFieldErasable';
import { ActiveToggleButton } from '../../../components/base/activeToggleButton';
import { DropdownSelect } from '../../../components/base/dropdownSelect';
import {
    Label, LabelControlTable, LABEL_CONTROL_CLASS, LABEL_WIDTH,
} from '../../../components/base/labelControlTable';
import { useSceneFinalName } from '../../scene/name';
import { useSnippetFinalName } from '../../snippet/name';
import {
    ORDER_FIRST_MAXIMUM, ORDER_PART_MAXIMUM, orderIsValid, orderParts, orderText,
} from './order';
import { useCueSlots } from './slots';


// Constants
const NONE = 'none';

const MENU_TEXT_SIZE = '2';


// Internal
const Row = ({ label, children }) => (
    <LabelControlTable.Row>
        <LabelControlTable.Cell width={LABEL_WIDTH}>
            <Label wrap="pretty">{ label }</Label>
        </LabelControlTable.Cell>
        <LabelControlTable.Cell>
            <Flex align="center" justify="end" gapX="2" width="100%" minWidth="0">
                { children }
            </Flex>
        </LabelControlTable.Cell>
    </LabelControlTable.Row>
);


// The menu reads at its own size; the chosen one at the size of the button it sits in.
const SceneOptionLabel = ({ sceneId, size = MENU_TEXT_SIZE }) => {
    const name = useSceneFinalName(sceneId);
    return <Text size={size}>{ name }</Text>;
};


const SnippetOptionLabel = ({ snippetId, size = MENU_TEXT_SIZE }) => {
    const name = useSnippetFinalName(snippetId);
    return <Text size={size}>{ name }</Text>;
};


const ReferenceRow = ({
    label, options, value, set, renderOption, renderValue,
}) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();

    const onSelect = useCallback(id => set(id === NONE ? null : Number(id)), [set]);

    return (
        <Row label={label}>
            <DropdownSelect.Root set={onSelect}>
                <DropdownSelect.Trigger square size={textSize} variant="soft" color="gray" disabled={disabled}>
                    <Text size={textSize} wrap="nowrap">
                        { value === null || value === undefined
                            ? t('None')
                            : renderValue(value, textSize) }
                    </Text>
                </DropdownSelect.Trigger>
                <DropdownSelect.Content>
                    <DropdownSelect.Option id={NONE} selected={value === null || value === undefined}>
                        <Text size="2" color="gray">{ t('None') }</Text>
                    </DropdownSelect.Option>
                    {options.map(o => (
                        <DropdownSelect.Option key={o.id} id={o.id} selected={value === o.id}>
                            { renderOption(o.id) }
                        </DropdownSelect.Option>
                    ))}
                </DropdownSelect.Content>
            </DropdownSelect.Root>
        </Row>
    );
};


const OrderRow = ({ parts, set }) => {
    const { t } = useLanguage();
    const setPart = useCallback((index, v) => {
        const next = [...parts];
        next[index] = Number.isFinite(v) ? Math.trunc(v) : 0;
        set(next);
    }, [parts, set]);

    return (
        <Row label={t('Order')}>
            <Flex align="center" gapX="1" minWidth="0">
                <DecimalInput
                    value={parts[0]}
                    set={v => setPart(0, v)}
                    decimalsLimit={0}
                    step={1}
                    minimum={0}
                    maximum={ORDER_FIRST_MAXIMUM}
                />
                <DecimalInput
                    value={parts[1]}
                    set={v => setPart(1, v)}
                    decimalsLimit={0}
                    step={1}
                    minimum={0}
                    maximum={ORDER_PART_MAXIMUM}
                />
                <DecimalInput
                    value={parts[2]}
                    set={v => setPart(2, v)}
                    decimalsLimit={0}
                    step={1}
                    minimum={0}
                    maximum={ORDER_PART_MAXIMUM}
                />
            </Flex>
        </Row>
    );
};


// Exported
// On a slot that holds nothing, the number goes first: it is what makes the row exist
// before anything else lands on it.
export default ({ cueId, open, onOpenChange }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { nextNumber } = useCueSlots();

    const { options: sceneOptions } = useSceneOptions();
    const { options: snippetOptions } = useSnippetOptions();

    const { value: active } = useShowCueActive(cueId);
    const { value: orderValue, set: orderSet } = useShowCueOrder(cueId);
    const { value: nameValue, set: nameSet } = useShowCueName(cueId);
    const { value: skipValue, set: skipSet } = useShowCueSkip(cueId);
    const { value: sceneValue, set: sceneSet } = useShowCueScene(cueId);
    const { value: snippetValue, set: snippetSet } = useShowCueSnippet(cueId);

    const [parts, setParts] = useState(null);
    const [name, setName] = useState('');
    const [skip, setSkip] = useState(false);
    const [scene, setScene] = useState(null);
    const [snippet, setSnippet] = useState(null);
    const [seeded, setSeeded] = useState(false);
    const [created, setCreated] = useState(false);

    useEffect(() => {
        if (seeded || orderValue === undefined || active === undefined) return;
        const current = orderParts(orderValue);
        setParts(active && orderIsValid(current) ? current : (nextNumber?.() ?? [1, 0, 0]));
        setName(nameValue ?? '');
        setSkip(!!skipValue);
        setScene(sceneValue ?? null);
        setSnippet(snippetValue ?? null);
        setSeeded(true);
    }, [seeded, active, orderValue, nameValue, skipValue, sceneValue, snippetValue, nextNumber]);

    const exists = active || created;

    // Nothing is written into a slot that holds no cue until its number can be, because
    // a name on a slot with no number is a row nobody can see.
    const ensure = useCallback((nextParts) => {
        if (exists) return true;
        if (!orderIsValid(nextParts)) return false;
        orderSet(orderText(nextParts));
        setCreated(true);
        return true;
    }, [exists, orderSet]);

    const setOrder = useCallback((nextParts) => {
        setParts(nextParts);
        if (!orderIsValid(nextParts)) return;
        if (!ensure(nextParts)) return;
        orderSet(orderText(nextParts));
    }, [ensure, orderSet]);

    const writeName = useCallback((v) => {
        setName(v);
        if (ensure(parts)) nameSet(v);
    }, [ensure, parts, nameSet]);

    const toggleSkip = useCallback(() => {
        const next = !skip;
        setSkip(next);
        if (ensure(parts)) skipSet(next);
    }, [skip, ensure, parts, skipSet]);

    const writeScene = useCallback((v) => {
        setScene(v);
        if (ensure(parts)) sceneSet(v);
    }, [ensure, parts, sceneSet]);

    const writeSnippet = useCallback((v) => {
        setSnippet(v);
        if (ensure(parts)) snippetSet(v);
    }, [ensure, parts, snippetSet]);

    const close = useCallback(() => onOpenChange(false), [onOpenChange]);

    const renderScene = useCallback(id => <SceneOptionLabel sceneId={id} />, []);
    const renderSnippet = useCallback(id => <SnippetOptionLabel snippetId={id} />, []);

    const valid = useMemo(() => orderIsValid(parts), [parts]);

    if (!parts) return null;

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Content aria-describedby={undefined}>
                <DialogHeader>
                    { t('Cue') }
                </DialogHeader>
                <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
                    <Row label={t('Name')}>
                        <TextFieldErasable
                            id="cue-name"
                            placeholder={t('Name')}
                            value={name}
                            set={writeName}
                            onEnter={close}
                            width="100%"
                            maxWidth="16rem"
                        />
                    </Row>
                    <OrderRow parts={parts} set={setOrder} />
                    <Row label={t('Skip')}>
                        <ActiveToggleButton active={skip} onClick={toggleSkip} labels="yesNo" activeColor="amber" />
                    </Row>
                    <ReferenceRow
                        label={t('Scene')}
                        options={sceneOptions}
                        value={scene}
                        set={writeScene}
                        renderOption={renderScene}
                        renderValue={(id, size) => <SceneOptionLabel sceneId={id} size={size} />}
                    />
                    <ReferenceRow
                        label={t('Snippet')}
                        options={snippetOptions}
                        value={snippet}
                        set={writeSnippet}
                        renderOption={renderSnippet}
                        renderValue={(id, size) => (
                            <SnippetOptionLabel snippetId={id} size={size} />
                        )}
                    />
                </LabelControlTable.List>
                {!valid && (
                    <Flex justify="end" mt="3">
                        <Text size={textSize} color="red">
                            { t('A cue needs a number of its own') }
                        </Text>
                    </Flex>
                )}
            </Dialog.Content>
        </Dialog.Root>
    );
};
