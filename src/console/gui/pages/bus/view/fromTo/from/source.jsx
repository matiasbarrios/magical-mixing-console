// Requirements
import { useCallback, useMemo } from 'react';
import {
    useBusSource,
    useBusSourceId,
    useBusSourceInput,
    useBusSourceTrim,
    useBusSourceVolume,
    useDevice,
    useInputGain,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../../../components/language';
import { formatLevelDb } from '../../../../../helpers/format';
import { INPUT_PREVIEW_ROAM_ID } from '../../../../../helpers/hotkeys/focusRoam';
import { MiniPreviewContainer, MiniPreviewPlaceholder } from './miniPreviewContainer';
import { useProcessingPreview } from './previewDialog';


// Internal
const SourcePreviewButton = ({ busIdFrom, displayValue }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { openPreview } = useProcessingPreview();

    const onOpen = useCallback(() => {
        openPreview({ busId: busIdFrom, section: 'source' });
    }, [busIdFrom, openPreview]);

    return (
        <MiniPreviewContainer
            aria-label={t('Source')}
            onClick={onOpen}
            disabled={disabled}
            label={displayValue ?? 'Sc'}
            focusRoam={INPUT_PREVIEW_ROAM_ID}
        />
    );
};


const SourcePreviewWithInput = ({ busIdFrom, inputId }) => {
    const { has: gainHas, value: gainValue } = useInputGain(inputId);
    const { has: trimHas, value: trimValue } = useBusSourceTrim(busIdFrom, inputId);

    const displayValue = useMemo(() => {
        if (gainHas && gainValue !== undefined) return formatLevelDb(gainValue);
        if (trimHas && trimValue !== undefined) return formatLevelDb(trimValue);
        return null;
    }, [gainHas, gainValue, trimHas, trimValue]);

    return <SourcePreviewButton busIdFrom={busIdFrom} displayValue={displayValue} />;
};


const SourcePreviewNoInput = ({ busIdFrom, sourceId }) => {
    const { has: trimHas, value: trimValue } = useBusSourceTrim(busIdFrom, sourceId);
    const { has: volumeHas, value: volumeValue } = useBusSourceVolume(busIdFrom);

    const displayValue = useMemo(() => {
        if (trimHas && trimValue !== undefined) return formatLevelDb(trimValue);
        if (volumeHas && volumeValue !== undefined) return formatLevelDb(volumeValue);
        return null;
    }, [trimHas, trimValue, volumeHas, volumeValue]);

    return <SourcePreviewButton busIdFrom={busIdFrom} displayValue={displayValue} />;
};


const Preview = ({ busIdFrom }) => {
    const { has: idHas, value: sourceId } = useBusSourceId(busIdFrom);
    const { value: inputId } = useBusSourceInput(busIdFrom);

    if (!idHas) return <MiniPreviewPlaceholder />;

    if (inputId !== null && inputId !== undefined) {
        return <SourcePreviewWithInput busIdFrom={busIdFrom} inputId={inputId} />;
    }

    if (inputId === null) {
        return <SourcePreviewNoInput busIdFrom={busIdFrom} sourceId={sourceId} />;
    }

    return <SourcePreviewButton busIdFrom={busIdFrom} />;
};


// Exported
export default ({ busIdFrom }) => {
    const { has } = useBusSource(busIdFrom);
    if (!has) return <MiniPreviewPlaceholder />;
    return <Preview busIdFrom={busIdFrom} />;
};
