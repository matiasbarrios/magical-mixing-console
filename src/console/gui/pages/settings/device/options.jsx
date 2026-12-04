// Requirements
import {
    useCallback, useEffect, useMemo, useState,
} from 'react';
import {
    useConfigurationOption, useConfigurationOptions, useDevice,
} from '@magical-mixing/mixers-react';
import {
    Box, Button, Flex, IconButton, Separator, Text, TextField,
} from '@radix-ui/themes';
import { EyeClosedIcon, EyeOpenIcon } from '@radix-ui/react-icons';
import { ICON_STYLE } from '../../../helpers/values';
import { useUiSize } from '../../../components/theme';
import { ActiveToggleButton } from '../../../components/base/activeToggleButton';
import {
    Label, LabelControlTable, LABEL_CONTROL_CLASS, LABEL_WIDTH,
} from '../../../components/base/labelControlTable';
import { DropdownSelect } from '../../../components/base/dropdownSelect';
import { MeterSlider } from '../../../components/base/meterSlider';
import DecimalInput from '../../../components/base/decimalInput';
import TextFieldErasable from '../../../components/base/textFieldErasable';
import { useLanguage } from '../../../components/language';
import { BusIconNameLabeled } from '../../bus/view/name';
import { useUnsavedValues, useValueOrFunction } from './unsavedContext';


// Constants
const SLIDER_STEPS_MAXIMUM = 200;


// Internal
const isBounded = (minimum, maximum) => minimum !== undefined && maximum !== undefined;

const numberIsSlider = ({ minimum, maximum, step }) => isBounded(minimum, maximum)
    && (!step || (maximum - minimum) / step <= SLIDER_STEPS_MAXIMUM);

const numberDecimals = (step) => {
    if (!step) return 1;
    const [, decimals = ''] = step.toString().split('.');
    return Math.min(decimals.length, 2);
};

// Range and step are the device's, so whatever reaches it is put back on them first.
const numberFit = ({ minimum, maximum, step }) => (v) => {
    let fitted = v;
    if (step) {
        const origin = minimum ?? 0;
        fitted = origin + Math.round((fitted - origin) / step) * step;
        fitted = Number(fitted.toFixed(numberDecimals(step)));
    }
    if (minimum !== undefined) fitted = Math.max(fitted, minimum);
    if (maximum !== undefined) fitted = Math.min(fitted, maximum);
    return fitted;
};


const OptionNumberSlider = ({
    value, onChange, disabled, name, minimum, maximum, step, unit,
}) => {
    const { t } = useLanguage();

    const fit = useMemo(() => numberFit({ minimum, maximum, step }), [minimum, maximum, step]);
    const valueToDecimal = useCallback(v => (v - minimum) / (maximum - minimum), [minimum, maximum]);
    const decimalToValue = useCallback(d => fit(minimum + d * (maximum - minimum)),
        [fit, minimum, maximum]);

    return (
        <MeterSlider
            value={value}
            set={onChange}
            minimum={minimum}
            maximum={maximum}
            valueToDecimal={valueToDecimal}
            decimalToValue={decimalToValue}
            decimalsToShow={numberDecimals(step)}
            label={unit}
            ariaLabel={t(name)}
            disabled={disabled}
            valueShowAlways
        />
    );
};


const OptionNumberInput = ({
    value, onChange, minimum, step, unit,
}) => {
    const { textSize } = useUiSize();
    return (
        <Flex align="center" gapX="2" width="100%" maxWidth="16rem">
            <Box flexGrow="1">
                <DecimalInput
                    value={value}
                    set={onChange}
                    decimalsLimit={numberDecimals(step)}
                    allowNegativeValue={minimum === undefined || minimum < 0}
                />
            </Box>
            {!!unit && <Text size={textSize} color="gray">{ unit }</Text>}
        </Flex>
    );
};


const OptionInputPassword = ({ value, onChange, disabled }) => {
    const [show, setShow] = useState(false);
    const toggleShow = useCallback(() => { setShow(!show); }, [show]);
    const { textSize } = useUiSize();
    return (
        <TextField.Root
            size={textSize}
            value={value}
            onChange={onChange}
            type={show ? 'text' : 'password'}
            disabled={disabled}
            style={{ width: '100%', maxWidth: '16rem' }}
        >
            <TextField.Slot side="right">
                <IconButton size={textSize} variant="ghost" onClick={toggleShow}>
                    {!show
                        ? <EyeClosedIcon style={ICON_STYLE} />
                        : <EyeOpenIcon style={ICON_STYLE} />}
                </IconButton>
            </TextField.Slot>
        </TextField.Root>
    );
};


// An option that names a bus is drawn as that bus, the way every other bus picker draws it
const SelectOptionLabel = ({ option, size, color }) => {
    const { t } = useLanguage();
    if (option.busId === undefined) {
        return <Text size={size} color={color} wrap="nowrap">{ t(option.name) }</Text>;
    }
    return (
        <Flex align="center" gapX="2" minWidth="0">
            <BusIconNameLabeled busId={option.busId} size={size} />
            {!!option.side && (
                <>
                    <Separator orientation="vertical" size="1" />
                    <Text size={size} color="gray" wrap="nowrap">{ t(option.side) }</Text>
                </>
            )}
        </Flex>
    );
};


const ConfigurationSelect = ({
    value, options, onChange, disabled,
}) => {
    const { textSize } = useUiSize();

    const selectedOption = useMemo(() => options.find(o => o.value === value), [options, value]);

    const displayValue = useMemo(() => (selectedOption
        ? <SelectOptionLabel option={selectedOption} size="1" />
        : null), [selectedOption]);

    if (disabled) {
        return (
            <Button size={textSize} variant="soft" color="gray" disabled>
                { displayValue }
            </Button>
        );
    }

    return (
        <DropdownSelect.Root set={onChange}>
            <DropdownSelect.Trigger square size={textSize} variant="soft" color="gray">
                { displayValue }
            </DropdownSelect.Trigger>
            <DropdownSelect.Content>
                {options.map(o => (
                    <DropdownSelect.Option key={o.value} selected={value === o.value} id={o.value}>
                        <SelectOptionLabel option={o} size="2" color="gray" />
                    </DropdownSelect.Option>
                ))}
            </DropdownSelect.Content>
        </DropdownSelect.Root>
    );
};


const OptionInput = ({
    optionId, value, onChange, onTransform,
}) => {
    const {
        type, options, name, minimum, maximum, step, unit,
    } = useConfigurationOption(optionId);
    const { disabled } = useDevice();

    const valueToggle = useCallback(() => onChange(!value), [onChange, value]);

    if (value === undefined) return null;

    if (type === 'string') {
        return (
            <TextFieldErasable
                value={value}
                set={onChange}
                onChange={onTransform}
                debounceTime={0}
                width="100%"
                maxWidth="16rem"
            />
        );
    }
    if (type === 'select') {
        return (
            <ConfigurationSelect
                value={value}
                options={options}
                onChange={onChange}
                disabled={disabled}
            />
        );
    }
    if (type === 'password') {
        return <OptionInputPassword value={value} onChange={onChange} disabled={disabled} />;
    }
    if (type === 'boolean') {
        return <ActiveToggleButton active={value} onClick={valueToggle} disabled={disabled} />;
    }
    if (type === 'number' && numberIsSlider({ minimum, maximum, step })) {
        return (
            <OptionNumberSlider
                value={value}
                onChange={onChange}
                disabled={disabled}
                name={name}
                minimum={minimum}
                maximum={maximum}
                step={step}
                unit={unit}
            />
        );
    }
    if (type === 'number') {
        return (
            <OptionNumberInput
                value={value}
                onChange={onChange}
                minimum={minimum}
                step={step}
                unit={unit}
            />
        );
    }
    return null;
};


const OptionValue = ({ optionId }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const {
        type, options, minLength, maxLength, minimum, maximum, step, isValid, value, set,
    } = useConfigurationOption(optionId);
    const {
        getUnsavedValue, setUnsavedValue, subscribeForSaving, setSavedValue,
    } = useUnsavedValues();

    const minLengthFinal = useValueOrFunction(minLength);
    const maxLengthFinal = useValueOrFunction(maxLength);

    const [tempValue, setTempValue] = useState(value);
    const [warning, setWarning] = useState(null);

    const parseToInt = useMemo(() => type === 'select'
        && options.every(o => typeof o.value === 'number'), [options, type]);

    const validateValue = useCallback((v) => {
        let finalValue = v;

        if (maxLengthFinal !== undefined && finalValue.length > maxLengthFinal) {
            finalValue = finalValue.slice(0, maxLengthFinal);
        }

        if (minLengthFinal !== undefined && finalValue.length < minLengthFinal) {
            setWarning(`${t('Input has to be at least')} ${minLengthFinal} ${t('characters')}`);
        } else if (finalValue.length > 0 && typeof isValid === 'function' && !isValid(finalValue)) {
            setWarning(t('Invalid value'));
        } else {
            setWarning(null);
        }

        return finalValue;
    }, [maxLengthFinal, minLengthFinal, isValid, t]);

    const onChange = useCallback((e) => {
        let finalValue = e?.target?.value !== undefined ? e.target.value : e;
        if (parseToInt) {
            finalValue = parseInt(finalValue, 10);
        }

        if (type === 'password') {
            finalValue = validateValue(finalValue);
        }

        if (type === 'number') {
            const outside = (minimum !== undefined && finalValue < minimum)
                || (maximum !== undefined && finalValue > maximum);
            setWarning(outside
                ? `${t('Value has to be between')} ${minimum} ${t('and')} ${maximum}`
                : null);
        }

        setTempValue(finalValue);
        setUnsavedValue(optionId, finalValue);
    }, [parseToInt, type, validateValue, setUnsavedValue, optionId, minimum, maximum, t]);

    const onTransform = useCallback(v => validateValue(v), [validateValue]);

    useEffect(() => {
        setSavedValue(optionId, value);
        const unsaved = getUnsavedValue(optionId);
        if (unsaved !== undefined && unsaved !== value) {
            setTempValue(unsaved);
            return;
        }
        setTempValue(value);
        setUnsavedValue(optionId, undefined);
    }, [value, optionId, getUnsavedValue, setUnsavedValue, setSavedValue]);

    // A typed number can sit outside the range while it is being written, so it is put back
    // on the range only when it is saved.
    const save = useMemo(() => (type === 'number'
        ? v => set(numberFit({ minimum, maximum, step })(v))
        : set), [type, set, minimum, maximum, step]);

    useEffect(() => subscribeForSaving(optionId, save), [save, subscribeForSaving, optionId]);

    return (
        <Flex direction="column" gapY="2" align="end" width="100%" minWidth="0">
            <OptionInput
                optionId={optionId}
                value={tempValue}
                onChange={onChange}
                onTransform={onTransform}
            />
            {!!warning && <Text size={textSize} color="red">{warning}</Text>}
        </Flex>
    );
};


const Option = ({ option }) => {
    const { t } = useLanguage();
    const {
        has, value, name, hideIf,
    } = useConfigurationOption(option.optionId);

    const doHide = useValueOrFunction(hideIf);

    if (!has || value === undefined || doHide) return null;

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label wrap="pretty">
                    { t(name) }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <OptionValue optionId={option.optionId} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


// Exported
export default ({ categoryId }) => {
    const { options } = useConfigurationOptions();
    const categoryOptions = useMemo(() => options
        .filter(o => o.categoryId === categoryId), [options, categoryId]);

    return (
        <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
            {categoryOptions.map(o => <Option key={o.optionId} option={o} />)}
        </LabelControlTable.List>
    );
};
