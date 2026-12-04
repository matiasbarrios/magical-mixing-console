// Requirements
import {
    useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { Flex } from '@radix-ui/themes';
import { useEntityViewLayout, useTheme } from '../../../../../components/theme';
import { useScreen } from '../../../../../components/base/screen';
import { useShortPortrait } from '../../../../../components/layout/useShortPortrait';
import { useOnScreen } from '../../../../../helpers/onScreen';
import { MiniPreviewPlaceholder } from './miniPreviewContainer';
import Equalizer from './equalizer';
import Compressor from './compressor';
import Gate from './gate';
import Source from './source';
import Sends from './sends';


// Internal
// Kept once seen, so scrolling back does not read everything again.
const useSeen = (ref) => {
    const onScreen = useOnScreen(ref, false);
    const [seen, setSeen] = useState(false);
    useEffect(() => {
        if (onScreen) setSeen(true);
    }, [onScreen]);
    return seen || onScreen;
};


const SourceBusTabLinksInner = ({
    busIdFrom, showSource, showEq, showCompressor, showGate, showSends,
}) => {
    const { isVertical } = useEntityViewLayout();
    const ref = useRef(null);
    const seen = useSeen(ref);
    const stopRowOpen = useCallback((e) => {
        e.stopPropagation();
    }, []);

    const placeholders = [showSource, showEq, showCompressor, showGate, showSends]
        .filter(Boolean)
        .map((unused, i) => <MiniPreviewPlaceholder key={i} />);

    return (
        <Flex
            ref={ref}
            direction={isVertical ? 'column' : 'row'}
            align="center"
            gap={isVertical ? '1' : undefined}
            gapX={isVertical ? undefined : '1'}
            flexShrink="0"
            wrap="nowrap"
            onPointerDown={stopRowOpen}
            onClick={stopRowOpen}
        >
            {!seen && placeholders}
            {seen && showSource && <Source busIdFrom={busIdFrom} />}
            {seen && showEq && <Equalizer busIdFrom={busIdFrom} />}
            {seen && showCompressor && <Compressor busIdFrom={busIdFrom} />}
            {seen && showGate && <Gate busIdFrom={busIdFrom} />}
            {seen && showSends && <Sends busIdFrom={busIdFrom} />}
        </Flex>
    );
};


const useReceptionShortcutsVisible = () => {
    const { md, lg, xl, isXSLandscape } = useScreen();
    const isShortPortrait = useShortPortrait();
    const { receptionShortcuts } = useTheme();
    const { isHorizontal, isVertical } = useEntityViewLayout();

    return useMemo(() => {
        if (!receptionShortcuts) return false;
        if (isHorizontal) return md || lg || xl;
        if (isVertical) return !isXSLandscape && !isShortPortrait;
        return false;
    }, [receptionShortcuts, isHorizontal, isVertical, md, lg, xl, isXSLandscape, isShortPortrait]);
};


// Exported
export const SourceBusTabLinks = ({ busIdFrom }) => {
    const visible = useReceptionShortcutsVisible();
    const {
        receptionPreviewSource,
        receptionPreviewEq,
        receptionPreviewCompressor,
        receptionPreviewGate,
        receptionPreviewSends,
    } = useTheme();

    const anyPreview = receptionPreviewSource || receptionPreviewEq || receptionPreviewCompressor
        || receptionPreviewGate || receptionPreviewSends;

    if (!visible || !anyPreview) return null;

    return (
        <SourceBusTabLinksInner
            busIdFrom={busIdFrom}
            showSource={receptionPreviewSource}
            showEq={receptionPreviewEq}
            showCompressor={receptionPreviewCompressor}
            showGate={receptionPreviewGate}
            showSends={receptionPreviewSends}
        />
    );
};
