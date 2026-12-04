// Requirements
import { useCallback, useMemo, useState } from 'react';
import { Button, Flex } from '@radix-ui/themes';
import { useDevice } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../components/language';
import {
    Label, LabelControlTable, LABEL_WIDTH,
} from '../../../components/base/labelControlTable';
import { useFallbackBusIcon } from '../../../components/fallback';
import {
    IconButtonLabel, IconPickerDialog, useIconName, useSortedIconOptions,
} from '../../../components/base/iconPicker';
import { useUiSize } from '../../../components/theme';


// Exported
export const IconSelect = ({ busId, onSelected }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { disabled } = useDevice();
    const [pickerOpen, setPickerOpen] = useState(false);
    const {
        has, value, set, options,
    } = useFallbackBusIcon(busId);
    const iconName = useIconName();

    const optionsSorted = useSortedIconOptions(options);
    const selectValue = value ?? 'none';

    const selected = useMemo(() => optionsSorted.find(o => o.id === selectValue),
        [optionsSorted, selectValue]);

    const onSelect = useCallback((v) => {
        const newIcon = options.find(o => o.id === v);
        const oldIcon = options.find(o => o.id === selectValue);
        set(v === 'none' ? null : v);
        if (onSelected && newIcon) onSelected(newIcon, oldIcon);
        setPickerOpen(false);
    }, [set, onSelected, options, selectValue]);

    const openPicker = useCallback(() => setPickerOpen(true), []);

    if (!has) return null;

    return (
        <>
            <LabelControlTable.Row>
                <LabelControlTable.Cell width={LABEL_WIDTH}>
                    <Label>
                        { t('Icon') }
                    </Label>
                </LabelControlTable.Cell>
                <LabelControlTable.Cell>
                    <Flex align="center" justify="end" width="100%" minWidth="0">
                        <Button
                            size={textSize}
                            variant="soft"
                            color="gray"
                            disabled={disabled}
                            onClick={openPicker}
                        >
                            {selected && (
                                <IconButtonLabel
                                    id={selected.id}
                                    name={iconName(selected)}
                                    size={textSize}
                                />
                            )}
                        </Button>
                    </Flex>
                </LabelControlTable.Cell>
            </LabelControlTable.Row>
            <IconPickerDialog
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                options={optionsSorted}
                selectValue={selectValue}
                onSelect={onSelect}
            />
        </>
    );
};
