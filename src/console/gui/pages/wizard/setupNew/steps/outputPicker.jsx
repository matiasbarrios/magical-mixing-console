// Requirements
import { useCallback, useMemo, useState } from 'react';
import {
    Box, DropdownMenu, Flex, Text,
} from '@radix-ui/themes';
import { CheckIcon } from '@radix-ui/react-icons';
import { useBusDestinations } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../../components/language';
import {
    Label, LabelControlTable, LABEL_WIDTH,
} from '../../../../components/base/labelControlTable';
import { ICON_STYLE, ICON_SPACER } from '../../../../helpers/values';
import { DropdownMenuTrigger } from '../../../../components/base/dropdownMenuTrigger';
import { useUiSize } from '../../../../components/theme';
import { useOutputNameTranslated } from '../../../output/view/name';
import { DropdownMenuContent } from './../../../../components/base/dropdownMenuContent';


// Internal
// An Output by its own name; an Out, P16 or Aux by its type and number
const DestinationLabel = ({ destination }) => {
    const { translateOption } = useLanguage();
    const { name } = useOutputNameTranslated(destination.kind === 'output' ? destination.id : null);
    return destination.kind === 'output' ? name : translateOption(destination);
};


// Exported
export default ({ busId, destination, onDestinationChange }) => {
    const { t } = useLanguage();
    const { textSize, menuContentSize } = useUiSize();
    const { destinations: outputs } = useBusDestinations(busId);

    const [opened, setOpened] = useState(false);
    const toggleOpened = useCallback(() => setOpened(o => !o), []);

    const selected = useMemo(() => outputs.find(o => o.key === destination),
        [destination, outputs]);

    const onSelect = useCallback(key => () => {
        onDestinationChange(key);
    }, [onDestinationChange]);

    if (!outputs.length) return null;

    return (
        <LabelControlTable.List>
            <LabelControlTable.Row>
                <LabelControlTable.Cell width={LABEL_WIDTH}>
                    <Label>
                        { t('Output') }
                    </Label>
                </LabelControlTable.Cell>
                <LabelControlTable.Cell>
                    <Flex align="center" justify="end" width="100%">
                        <DropdownMenu.Root open={opened} onOpenChange={setOpened}>
                            <DropdownMenuTrigger
                                square
                                variant="soft"
                                color="gray"
                                onClick={toggleOpened}
                                className="mmc-btn-nowrap"
                            >
                                <Text size={textSize} color="gray" wrap="nowrap">
                                    { selected ? <DestinationLabel destination={selected} /> : t('Output') }
                                </Text>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent size={menuContentSize}>
                                <DropdownMenu.Label>
                                    <Flex align="center" gapX="1">
                                        <Box {...ICON_SPACER} />
                                        <Text size={textSize}>{ t('Output') }</Text>
                                    </Flex>
                                </DropdownMenu.Label>
                                {outputs.map((o) => {
                                    const isSelected = o.key === destination;
                                    return (
                                        <DropdownMenu.Item
                                            key={o.key}
                                            onSelect={onSelect(o.key)}
                                        >
                                            <Flex align="center" gapX="1" flexGrow="1">
                                                {isSelected && <CheckIcon style={ICON_STYLE} />}
                                                {!isSelected && <Box {...ICON_SPACER} />}
                                                <Text size={textSize}>
                                                    <DestinationLabel destination={o} />
                                                </Text>
                                            </Flex>
                                        </DropdownMenu.Item>
                                    );
                                })}
                            </DropdownMenuContent>
                        </DropdownMenu.Root>
                    </Flex>
                </LabelControlTable.Cell>
            </LabelControlTable.Row>
        </LabelControlTable.List>
    );
};
