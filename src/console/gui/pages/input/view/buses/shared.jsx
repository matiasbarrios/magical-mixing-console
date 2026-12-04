// Requirements
import { useCallback, useMemo, useState } from 'react';
import {
    useBusSourceId, useBusSourceInput, useBusOptions, useDevice,
    useInputBusAssignmentsReset, useOutputResetAllWithSource,
} from '@magical-mixing/mixers-react';
import {
    DropdownMenu, IconButton,
} from '@radix-ui/themes';
import { PlusIcon } from '@radix-ui/react-icons';
import { ADD_ROAM_ID, RESET_ROAM_ID, focusRoamAttrs } from '../../../../helpers/hotkeys/focusRoam';
import ResetIcon from '../../../../components/base/resetIcon';
import { ICON_STYLE } from '../../../../helpers/values';
import { useLanguage } from '../../../../components/language';
import { useUiSize } from '../../../../components/theme';
import { DropdownMenuTrigger } from '../../../../components/base/dropdownMenuTrigger';
import { Alert } from '../../../../components/base/alert';
import { BusIconNameLabeled } from '../../../bus/view/name';
import { DropdownMenuContent } from '../../../../components/base/dropdownMenuContent';


// Internal
const BusAddOption = ({ busId, inputId }) => {
    const { has, set, options } = useBusSourceId(busId);
    const { value: heard } = useBusSourceInput(busId);

    const option = useMemo(() => options
        .find(o => o.type === 'input' && o.inputId === inputId), [options, inputId]);

    const onSelect = useCallback(() => {
        set(option.id);
    }, [set, option]);

    if (!has || !option || heard === inputId) return null;

    return (
        <DropdownMenu.Item onSelect={onSelect}>
            <BusIconNameLabeled busId={busId} size="2" />
        </DropdownMenu.Item>
    );
};


export const AddBuses = ({ inputId }) => {
    const { t } = useLanguage();
    const { options } = useBusOptions();

    const [opened, setOpened] = useState(false);
    const toggleOpened = useCallback(() => setOpened(o => !o), []);

    if (!options.length) return null;

    return (
        <DropdownMenu.Root open={opened} onOpenChange={setOpened}>
            <DropdownMenuTrigger
                variant="soft"
                color="gray"
                onClick={toggleOpened}
                {...focusRoamAttrs(ADD_ROAM_ID)}
            >
                <PlusIcon style={ICON_STYLE} />
            </DropdownMenuTrigger>
            <DropdownMenuContent size="2">
                <DropdownMenu.Label>{ t('Add') }</DropdownMenu.Label>
                {options.map(o => (
                    <BusAddOption key={o.id} busId={o.id} inputId={inputId} />
                ))}
            </DropdownMenuContent>
        </DropdownMenu.Root>
    );
};


export const ResetAssignments = ({ inputId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const { reset: resetBuses } = useInputBusAssignmentsReset(inputId);
    const { reset: resetOutputs } = useOutputResetAllWithSource('input', inputId);

    const doReset = useCallback(async () => {
        await resetBuses();
        await resetOutputs();
    }, [resetBuses, resetOutputs]);

    return (
        <Alert
            onAccept={doReset}
            accept={t('Unassign all')}
            title={t('Unassign all assignments?')}
            description={t('Removes all bus and output assignments from this input. This cannot be undone.')}
        >
            {doOpen => (
                <IconButton
                    variant="soft"
                    color="gray"
                    size={textSize}
                    radius="full"
                    onClick={doOpen}
                    disabled={disabled}
                    aria-label={t('Reset')}
                    {...focusRoamAttrs(RESET_ROAM_ID)}
                >
                    <ResetIcon />
                </IconButton>
            )}
        </Alert>
    );
};


export const BusEvaluator = ({ busId, inputId, children }) => {
    const { has, value } = useBusSourceInput(busId);

    if (!has || value !== inputId) return null;

    return children;
};
