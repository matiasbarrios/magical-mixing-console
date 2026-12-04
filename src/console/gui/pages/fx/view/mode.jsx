// Requirements
import { useFxInsertMode } from '@magical-mixing/mixers-react';
import { Flex, Text } from '@radix-ui/themes';
import { useCallback } from 'react';
import { useLanguage } from '../../../components/language';
import { Label, LabelControlTable, LABEL_WIDTH } from '../../../components/base/labelControlTable';
import { DropdownSelect } from '../../../components/base/dropdownSelect';
import { useUiSize } from '../../../components/theme';


// Internal
const ModeSelect = ({ fxId, controlSize: controlSizeProp, readOnly = false }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const controlSize = controlSizeProp ?? textSize;
    const {
        has, value: onValue, set, choosable,
    } = useFxInsertMode(fxId);

    const changeable = choosable && !readOnly;
    const setBoolean = useCallback((v) => { if (changeable) set(!!v); }, [set, changeable]);

    if (!has) return null;

    return (
        <DropdownSelect.Root set={setBoolean}>
            <DropdownSelect.Trigger square size={controlSize} variant="soft" color="gray">
                <Text size={controlSize} wrap="nowrap">
                    { onValue ? t('Inserted in bus') : t('In effect bus') }
                </Text>
            </DropdownSelect.Trigger>
            <DropdownSelect.Content>
                {(changeable || !onValue) && (
                    <DropdownSelect.Option key="false" id={0} selected={!onValue}>
                        <Text size="2">{ t('In effect bus') }</Text>
                    </DropdownSelect.Option>
                )}
                {(changeable || onValue) && (
                    <DropdownSelect.Option key="true" id={1} selected={onValue}>
                        <Text size="2">{ t('Inserted in bus') }</Text>
                    </DropdownSelect.Option>
                )}
            </DropdownSelect.Content>
        </DropdownSelect.Root>
    );
};


const Mode = ({ fxId, controlSize, readOnly }) => {
    const { t } = useLanguage();

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('Mode') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" gapX="1" width="100%" minWidth="0">
                    <ModeSelect fxId={fxId} controlSize={controlSize} readOnly={readOnly} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


// Exported
// An FX that can only be inserted gets the row too, with only that one.
export default ({ fxId, controlSize: controlSizeProp, readOnly = false }) => {
    const { has } = useFxInsertMode(fxId);
    const { textSize } = useUiSize();
    const controlSize = controlSizeProp ?? textSize;
    if (!has) return null;
    return <Mode fxId={fxId} controlSize={controlSize} readOnly={readOnly} />;
};

export { ModeSelect };
