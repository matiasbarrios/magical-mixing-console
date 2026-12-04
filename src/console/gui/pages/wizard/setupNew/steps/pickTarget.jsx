// Requirements
import { useCallback, useEffect, useMemo } from 'react';
import {
    Box, Button, Flex, Text,
} from '@radix-ui/themes';
import {
    useBusDestinations, useBusSourceId, useBusOptions, useBusStereoLink,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../../components/language';
import { useScreen } from '../../../../components/base/screen';
import { useUiSize } from '../../../../components/theme';
import { useVocabulary } from '../../../../components/language/vocabulary';
import InputPicker from './inputPicker';
import OutputPicker from './outputPicker';


// Internal
const BusOption = ({ bus, selected, onSelect }) => {
    const { translateOption } = useLanguage();
    const { identifierShort } = useVocabulary();
    const { textSize } = useUiSize();

    const label = useMemo(() => {
        if (bus.type === 'secondary') {
            return identifierShort(bus.type, bus.number);
        }
        return translateOption(bus);
    }, [bus, translateOption, identifierShort]);

    const onClick = useCallback(() => {
        onSelect(bus.id);
    }, [bus.id, onSelect]);

    return (
        <Button
            size={textSize}
            variant="outline"
            color={selected ? 'blue' : 'gray'}
            onClick={onClick}
            style={{ width: '100%' }}
        >
            <Text size={textSize} wrap="nowrap">
                { label }
            </Text>
        </Button>
    );
};


// Exported
export default ({
    flow, busId, inputId, stereoLink, destination,
    onSelect, onInputChange, onStereoLinkChange, onDestinationChange,
}) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { md, lg, xl } = useScreen();
    const { ofType, get } = useBusOptions();

    const gridStyle = useMemo(() => ({
        display: 'grid',
        gridTemplateColumns: (md || lg || xl) ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)',
        gap: 'var(--space-2)',
        width: '100%',
    }), [lg, md, xl]);
    const {
        has: hasInput, value: currentInputId, defaultOption: sourceDefault,
    } = useBusSourceId(busId ?? 0);
    const { has: hasStereoLink, value: currentStereoLink } = useBusStereoLink(busId ?? 0);
    const { defaultKey: destinationDefault } = useBusDestinations(busId);

    // `auxin` is this project's other name for a line level bus, so it belongs wherever
    // `line` does. See the note on busTypeAbbrev in pages/bus/view/name.
    const buses = useMemo(() => {
        if (flow === 'monitor') return ofType('secondary');
        return [...ofType('channel'), ...ofType('line'), ...ofType('auxin')];
    }, [flow, ofType]);

    useEffect(() => {
        if (busId === null) return;
        const bus = get(busId);
        if (flow === 'monitor' && bus?.type === 'secondary') {
            if (destinationDefault !== null) onDestinationChange(destinationDefault);
            return;
        }
        // A channel starts on the Source it ships with, which is the one sharing its number
        if (bus?.type === 'channel') {
            if (sourceDefault) onInputChange(sourceDefault.id);
            return;
        }
        if (hasInput && currentInputId !== undefined) {
            onInputChange(currentInputId);
        }
        if (hasStereoLink && currentStereoLink !== undefined) {
            onStereoLinkChange(currentStereoLink);
        } else {
            onStereoLinkChange(false);
        }
    }, [
        busId, currentInputId, currentStereoLink, destinationDefault, flow, get, hasInput,
        hasStereoLink, onDestinationChange, onInputChange, onStereoLinkChange, sourceDefault,
    ]);

    const handleSelect = useCallback((id) => {
        onSelect(id);
    }, [onSelect]);

    const options = useMemo(() => buses.map(bus => (
        <BusOption
            key={bus.id}
            bus={bus}
            selected={busId === bus.id}
            onSelect={handleSelect}
        />
    )), [buses, busId, handleSelect]);

    return (
        <Flex direction="column" gapY="3" width="100%">
            <Text size={textSize} color="gray">
                { flow === 'monitor' ? t('Which aux bus?') : t('Which bus?') }
            </Text>
            <Box style={gridStyle}>
                { options }
            </Box>
            {busId !== null && flow === 'monitor' && (
                <OutputPicker
                    busId={busId}
                    destination={destination}
                    onDestinationChange={onDestinationChange}
                />
            )}
            {busId !== null && flow !== 'monitor' && (
                <InputPicker
                    busId={busId}
                    inputId={inputId}
                    onInputChange={onInputChange}
                    stereoLink={stereoLink}
                    onStereoLinkChange={onStereoLinkChange}
                />
            )}
        </Flex>
    );
};
