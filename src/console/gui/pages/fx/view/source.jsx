// Requirements
import { useFxSourceHas, useFxSourceLeft, useFxSourceRight } from '@magical-mixing/mixers-react';
import { Flex, Text } from '@radix-ui/themes';
import { useMemo } from 'react';
import { useLanguage } from '../../../components/language';
import { Label, LabelControlTable, LABEL_WIDTH } from '../../../components/base/labelControlTable';
import { DropdownSelect } from '../../../components/base/dropdownSelect';
import { BusIconNameLabeled } from '../../bus/view/name';


// Internal
// A source is either the insert, which feeds the FX from the bus it sits on, or a bus
const SourceLabel = ({ option, controlSize }) => {
    const { t } = useLanguage();
    if (!option) return <Text size={controlSize} color="gray" wrap="nowrap">—</Text>;
    if (option.type === 'insert') return <Text size={controlSize} wrap="nowrap">{ t('Insert') }</Text>;
    return <BusIconNameLabeled busId={option.busId} size={controlSize} />;
};


const SourceSideSelect = ({ side, controlSize }) => {
    const { has, value, set, options } = side;
    const selected = useMemo(() => options.find(o => o.id === value), [options, value]);
    // The insert is chosen with Mode; a side already on it still shows, so it can be changed
    const offered = useMemo(() => options
        .filter(o => o.type !== 'insert' || o.id === value), [options, value]);

    if (!has || value === undefined) return null;

    return (
        <DropdownSelect.Root set={set}>
            <DropdownSelect.Trigger square size={controlSize} variant="soft" color="gray">
                <SourceLabel option={selected} controlSize={controlSize} />
            </DropdownSelect.Trigger>
            <DropdownSelect.Content>
                {offered.map(o => (
                    <DropdownSelect.Option key={o.id} id={o.id} selected={o.id === value}>
                        <SourceLabel option={o} controlSize="2" />
                    </DropdownSelect.Option>
                ))}
            </DropdownSelect.Content>
        </DropdownSelect.Root>
    );
};


// Exported
export const SourceSelect = ({ fxId, controlSize = '2' }) => {
    const left = useFxSourceLeft(fxId);
    const right = useFxSourceRight(fxId);

    if (!left.has && !right.has) return null;

    return (
        <Flex align="center" justify="end" gapX="1" width="100%" minWidth="0" wrap="nowrap">
            <SourceSideSelect side={left} controlSize={controlSize} />
            <Text size={controlSize} color="gray" as="span" className="mmc-shrink-0">+</Text>
            <SourceSideSelect side={right} controlSize={controlSize} />
        </Flex>
    );
};


export default ({ fxId, controlSize = '2' }) => {
    const { t } = useLanguage();
    const { has } = useFxSourceHas(fxId);

    if (!has) return null;

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('Source') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <SourceSelect fxId={fxId} controlSize={controlSize} />
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};
