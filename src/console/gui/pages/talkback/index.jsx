// Requirements
import { useCallback } from 'react';
import { Flex, Text } from '@radix-ui/themes';
import {
    useDevice, useTalkbackEnabled, useTalkbackHas, useTalkbackOptions, useTalkbackSource,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import { ActiveToggleButton } from '../../components/base/activeToggleButton';
import { DropdownSelect } from '../../components/base/dropdownSelect';
import {
    Label, LabelControlTable, LABEL_CONTROL_CLASS, LABEL_WIDTH,
} from '../../components/base/labelControlTable';
import ListPageShell from '../../components/layout/list/shell';
import ListStack from '../../components/layout/list/stack';
import { useListHeaderTrail } from '../../components/layout/headerTrail/hooks/useHeaderTrail';
import Path from './path';


// Internal
const Row = ({ label, children }) => (
    <LabelControlTable.Row>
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


const Shared = () => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { disabled } = useDevice();
    const enabled = useTalkbackEnabled();
    const source = useTalkbackSource();

    const toggleEnabled = useCallback(() => enabled.toggle(), [enabled]);
    const setSource = useCallback(v => source.set(v), [source]);

    const selected = source.options.find(o => o.id === source.value);

    return (
        <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
            {enabled.has && (
                <Row label={t('Talkback enabled')}>
                    <ActiveToggleButton
                        active={!!enabled.value}
                        onClick={toggleEnabled}
                        labels="onOff"
                    />
                </Row>
            )}
            {source.has && !!source.options.length && (
                <Row label={t('Microphone')}>
                    <DropdownSelect.Root set={setSource}>
                        <DropdownSelect.Trigger square size={textSize} variant="soft" color="gray" disabled={disabled}>
                            <Text size={textSize} wrap="nowrap">
                                { selected ? t(selected.name) : '' }
                            </Text>
                        </DropdownSelect.Trigger>
                        <DropdownSelect.Content>
                            {source.options.map(o => (
                                <DropdownSelect.Option
                                    key={o.id}
                                    id={o.id}
                                    selected={source.value === o.id}
                                >
                                    <Text size="2" color="gray" wrap="nowrap">{ t(o.name) }</Text>
                                </DropdownSelect.Option>
                            ))}
                        </DropdownSelect.Content>
                    </DropdownSelect.Root>
                </Row>
            )}
        </LabelControlTable.List>
    );
};


// Exported
export default () => {
    const { t } = useLanguage();
    const { has } = useTalkbackHas();
    const { options } = useTalkbackOptions();

    useListHeaderTrail(t('Talkback'));

    if (!has) return null;

    return (
        <ListPageShell>
            <ListStack>
                <Shared />
                {options.map(o => (
                    <Path key={o.id} talkbackId={o.id} name={o.name} />
                ))}
            </ListStack>
        </ListPageShell>
    );
};
