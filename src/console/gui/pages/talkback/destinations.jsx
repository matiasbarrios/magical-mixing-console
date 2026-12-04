// Requirements
import { useCallback, useState } from 'react';
import {
    Box, DropdownMenu, Flex,
} from '@radix-ui/themes';
import { CheckIcon, PlusIcon } from '@radix-ui/react-icons';
import { useTalkbackToOn, useTalkbackToOptions } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { ICON_SPACER, ICON_STYLE } from '../../helpers/values';
import { DropdownMenuTrigger } from '../../components/base/dropdownMenuTrigger';
import { DropdownMenuContent } from '../../components/base/dropdownMenuContent';
import { BusIconNameLabeled } from '../bus/view/name';


// Internal
const Chosen = ({ talkbackId, busId }) => {
    const { has, value } = useTalkbackToOn(talkbackId, busId);

    if (!has || !value) return null;

    return <BusIconNameLabeled busId={busId} />;
};


const Option = ({ talkbackId, busId }) => {
    const { has, value, toggle } = useTalkbackToOn(talkbackId, busId);

    // Keeps the menu open, to pick several in a row.
    const onSelect = useCallback((e) => {
        e.preventDefault();
        toggle();
    }, [toggle]);

    if (!has) return null;

    return (
        <DropdownMenu.Item onSelect={onSelect}>
            <Flex align="center" gapX="1" flexGrow="1">
                {value ? <CheckIcon style={ICON_STYLE} /> : <Box {...ICON_SPACER} />}
                <BusIconNameLabeled busId={busId} />
            </Flex>
        </DropdownMenu.Item>
    );
};


// Exported
// The desk keeps one bit per destination, and this is that map. A bus the desk cannot send
// talkback to never reaches here: `to.options` is the list of bits.
export default ({ talkbackId }) => {
    const { t } = useLanguage();
    const { options } = useTalkbackToOptions(talkbackId);

    const [opened, setOpened] = useState(false);
    const toggleOpened = useCallback(() => setOpened(o => !o), []);

    if (!options.length) return null;

    return (
        <Flex align="center" justify="end" gapX="2" gapY="1" wrap="wrap" minWidth="0">
            {options.map(o => (
                <Chosen key={o.id} talkbackId={talkbackId} busId={o.id} />
            ))}
            <DropdownMenu.Root open={opened} onOpenChange={setOpened}>
                <DropdownMenuTrigger variant="soft" color="gray" onClick={toggleOpened}>
                    <PlusIcon style={ICON_STYLE} />
                </DropdownMenuTrigger>
                <DropdownMenuContent size="2">
                    <DropdownMenu.Label>{ t('Destinations') }</DropdownMenu.Label>
                    {options.map(o => (
                        <Option key={o.id} talkbackId={talkbackId} busId={o.id} />
                    ))}
                </DropdownMenuContent>
            </DropdownMenu.Root>
        </Flex>
    );
};
