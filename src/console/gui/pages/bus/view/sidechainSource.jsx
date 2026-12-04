// Requirements
import { Flex, Text } from '@radix-ui/themes';
import { useBusOptions } from '@magical-mixing/mixers-react';
import { useCallback, useMemo } from 'react';
import { useLanguage } from '../../../components/language';
import { DropdownSelect } from '../../../components/base/dropdownSelect';
import { BusIconNameLabeled } from './name';


// Internal
// The drivers list key sources by type and number, not by bus id, and some of them
// (Self, USB, FX sides) are not buses at all.
const useSourceBusId = () => {
    const { options } = useBusOptions();
    return useCallback((option) => {
        if (!option?.type) return undefined;
        return options.find(b => b.type === option.type && b.number === option.number)?.id;
    }, [options]);
};


const SourceName = ({
    option, busId, size, truncate,
}) => {
    const { translateOption } = useLanguage();
    if (busId !== undefined) return <BusIconNameLabeled busId={busId} size={size} truncate={truncate} />;
    return <Text size={size} truncate={truncate}>{ translateOption(option) }</Text>;
};


// Exported
export const SidechainSourceSelect = ({
    has, value, set, options, get, maxWidth,
}) => {
    const { t } = useLanguage();
    const busIdOf = useSourceBusId();

    const option = useMemo(() => get(value), [get, value]);

    if (!has || value === undefined) return null;

    return (
        <Flex direction="column" align="center" gapY="1">
            <Text size="1" color="gray" align="center">
                { t('Source', undefined, true) }
            </Text>
            <DropdownSelect.Root set={set}>
                <DropdownSelect.Trigger square variant="soft" maxWidth={maxWidth}>
                    <SourceName option={option} busId={busIdOf(option)} size="1" truncate />
                </DropdownSelect.Trigger>
                <DropdownSelect.Content>
                    {options.map(o => (
                        <DropdownSelect.Option key={o.id} id={o.id} selected={value === o.id}>
                            <SourceName option={o} busId={busIdOf(o)} size="2" />
                        </DropdownSelect.Option>
                    ))}
                </DropdownSelect.Content>
            </DropdownSelect.Root>
        </Flex>
    );
};
