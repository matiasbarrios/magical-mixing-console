// Requirements
import { Flex } from '@radix-ui/themes';
import {
    useBusStereoLink, useBusToLevel, useBusToOn, useBusToPan, useBusToTap,
} from '@magical-mixing/mixers-react';
import { useMemo } from 'react';
import { useScreen } from '../../../../../../components/base/screen';
import { useShortPortrait } from '../../../../../../components/layout/useShortPortrait';
import { useLanguage } from '../../../../../../components/language';
import { useTheme, useUiSize } from '../../../../../../components/theme';
import { TapDropdown } from '../../tap';
import DisableOnOrLevelAbove from '../../disableOnOrLevelAbove';
import Pan from '../../pan';
import Level, { useBusToMeterOnly } from '../../level';
import { SourceBusNameArea, SourceQuickActions } from '../openFrom';
import { SourceBusTabLinks } from '../sourceBusTabLinks';
import { verticalColumnWidthGet } from '../../columnWidth';
import { OnScreenColumn } from './onScreenColumn';


// Internal
const CenteredRow = ({ mb, children }) => (
    <Flex justify="center" align="center" width="100%" flexShrink="0" minWidth="0" mb={mb}>
        { children }
    </Flex>
);


const useColumnLayout = (busIdFrom, busIdTo) => {
    const { xs, sm, isXSLandscape } = useScreen();
    const isShortPortrait = useShortPortrait();
    const { meterSliderTrackSizePx, knobSizePx } = useUiSize();
    const {
        receptionShortcuts,
        receptionPreviewSource,
        receptionPreviewEq,
        receptionPreviewCompressor,
        receptionPreviewGate,
        receptionPreviewSends,
        busStripSize,
    } = useTheme();

    const { has: onHas, value: on } = useBusToOn(busIdFrom, busIdTo);
    const { has: panHas } = useBusToPan(busIdFrom, busIdTo);
    const { has: levelHas } = useBusToLevel(busIdFrom, busIdTo);

    const {
        has: stereoLinkHas, value: stereoLinkValue, pair: stereoLinkPair,
    } = useBusStereoLink(busIdFrom);
    const stereoLinked = useMemo(() => stereoLinkHas
        && !!stereoLinkValue && stereoLinkPair !== undefined,
    [stereoLinkHas, stereoLinkValue, stereoLinkPair]);

    const extended = useMemo(() => (!onHas || on) && (panHas || levelHas),
        [onHas, on, panHas, levelHas]);

    const showStereoPan = useMemo(() => extended && stereoLinked && stereoLinkPair && panHas, [extended, stereoLinked, stereoLinkPair, panHas]);
    const previewsOn = useMemo(() => receptionShortcuts && (
        receptionPreviewSource || receptionPreviewEq || receptionPreviewCompressor
        || receptionPreviewGate || receptionPreviewSends
    ), [receptionShortcuts, receptionPreviewSource, receptionPreviewEq, receptionPreviewCompressor, receptionPreviewGate, receptionPreviewSends]);
    const sideBySideActions = useMemo(() => isXSLandscape || (isShortPortrait && previewsOn), [isXSLandscape, isShortPortrait, previewsOn]);

    const columnWidth = useMemo(() => verticalColumnWidthGet({
        xs,
        sm,
        meterSliderTrackSizePx,
        knobSizePx,
        twoKnobs: showStereoPan || sideBySideActions,
        busStripSize,
    }), [meterSliderTrackSizePx, knobSizePx, showStereoPan, sideBySideActions, xs, sm, busStripSize]);

    return {
        onHas,
        on,
        panHas,
        levelHas,
        stereoLinked,
        stereoLinkPair,
        extended,
        showStereoPan,
        sideBySideActions,
        columnWidth,
    };
};


const ColumnInner = ({ busIdFrom, busIdTo, layout }) => {
    const { t } = useLanguage();
    const { isXSLandscape } = useScreen();
    const {
        onHas, on, levelHas, panHas, stereoLinked, stereoLinkPair,
        extended, showStereoPan, sideBySideActions,
    } = layout;

    const { has: tapHas } = useBusToTap(busIdFrom, busIdTo);
    const meterOnly = useBusToMeterOnly(busIdFrom, busIdTo);

    const showFader = useMemo(() => levelHas && extended, [levelHas, extended]);

    const showMeter = useMemo(() => meterOnly && (!onHas || on),
        [meterOnly, onHas, on]);

    return (
        <Flex
            direction="column"
            align="center"
            width="100%"
            height="100%"
            gapY="1"
        >
            <SourceBusTabLinks busIdFrom={busIdFrom} />
            <CenteredRow>
                <DisableOnOrLevelAbove
                    busIdFrom={busIdFrom}
                    busIdTo={busIdTo}
                    ariaLabel={t('Remove from sends')}
                />
            </CenteredRow>
            {showFader || showMeter ? (
                <Flex
                    flexGrow="1"
                    align="center"
                    justify="center"
                    minHeight="0"
                    width="100%"
                >
                    <Level
                        busIdFrom={busIdFrom}
                        busIdTo={busIdTo}
                        busIdStereoLinked={stereoLinked ? stereoLinkPair : undefined}
                        isVertical
                        minWidth="0"
                    />
                </Flex>
            ) : (
                <Flex flexGrow="1" minHeight="0" />
            )}
            <Flex direction="column" align="center" gapY="2" flexShrink="0" width="100%" minWidth="0">
                {tapHas && (
                    <CenteredRow>
                        <TapDropdown
                            busIdFrom={busIdFrom}
                            busIdTo={busIdTo}
                            iconTrigger
                        />
                    </CenteredRow>
                )}
                <CenteredRow>
                    <Flex direction="column" align="center" justify="center" gapY="1">
                        {extended && panHas && (
                            <Flex align="center" justify="center" gapX="1">
                                <Pan busIdFrom={busIdFrom} busIdTo={busIdTo} />
                                {showStereoPan && (
                                    <Pan
                                        busIdFrom={stereoLinkPair}
                                        busIdTo={busIdTo}
                                    />
                                )}
                            </Flex>
                        )}
                        <SourceQuickActions
                            busIdFrom={busIdFrom}
                            stacked={!sideBySideActions}
                        />
                    </Flex>
                </CenteredRow>
                <CenteredRow mb="1">
                    <SourceBusNameArea
                        busIdFrom={busIdFrom}
                        truncate
                        showIdentifier={!isXSLandscape}
                        hideIcon={isXSLandscape}
                    />
                </CenteredRow>
            </Flex>
        </Flex>
    );
};


// Exported
export default ({ busIdFrom, busIdTo }) => {
    const layout = useColumnLayout(busIdFrom, busIdTo);

    return (
        <OnScreenColumn id={busIdFrom} width={`${layout.columnWidth}px`}>
            <ColumnInner busIdFrom={busIdFrom} busIdTo={busIdTo} layout={layout} />
        </OnScreenColumn>
    );
};
