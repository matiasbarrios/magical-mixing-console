// Requirements
import { useCallback, useState } from 'react';
import { Flex, IconButton } from '@radix-ui/themes';
import { PlusIcon } from '@radix-ui/react-icons';
import { useDevice, useShowCueHas, useShowCueOptions } from '@magical-mixing/mixers-react';
import ListStack from '../../../components/layout/list/stack';
import ListPageShell from '../../../components/layout/list/shell';
import { useLanguage } from '../../../components/language';
import { useUiSize } from '../../../components/theme';
import { ICON_STYLE } from '../../../helpers/values';
import { CueSlotsProvider, useCueSlots } from './slots';
import Row from './row';
import Form from './form';


// Internal
// Every slot is drawn and hides itself when it holds nothing. Rows are ordered by the
// number each one carries, not by slot.
const Rows = () => {
    const { options } = useShowCueOptions();

    return options.map(o => <Row key={o.id} cueId={o.id} />);
};


const AddCue = () => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const { firstFree, full } = useCueSlots();
    const [adding, setAdding] = useState(null);

    const onAdd = useCallback(() => {
        const free = firstFree?.();
        if (free === null || free === undefined) return;
        setAdding(free);
    }, [firstFree]);

    const onOpenChange = useCallback((v) => { if (!v) setAdding(null); }, []);

    return (
        <>
            <IconButton
                size={textSize}
                variant="soft"
                radius="full"
                color="gray"
                disabled={disabled || full}
                onClick={onAdd}
                aria-label={t('Add')}
            >
                <PlusIcon style={ICON_STYLE} />
            </IconButton>
            {adding !== null && (
                <Form cueId={adding} open onOpenChange={onOpenChange} />
            )}
        </>
    );
};


// Exported
export default () => {
    const { has } = useShowCueHas();

    if (!has) return null;

    return (
        <CueSlotsProvider>
            <ListPageShell>
                <ListStack>
                    <Rows />
                </ListStack>
                <Flex align="center" justify="end" gap="1">
                    <AddCue />
                </Flex>
            </ListPageShell>
        </CueSlotsProvider>
    );
};
