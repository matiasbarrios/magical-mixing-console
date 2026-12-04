// Requirements
import { Box, Flex } from '@radix-ui/themes';
import { useMemo, useRef } from 'react';
import { useResizeObserver } from '../../../components/base/resize';
import ConditionalScrollY from '../../../components/base/conditionalScrollY';
import { useUiSize } from '../../../components/theme';


// Constants
// Matches gapX="3" between the chart and the side column.
const SIDE_GAP_PX = 12;


// Internal
const Paging = ({
    previous, next, justify = 'center', mr,
}) => (
    <Flex gap="2" flexShrink="0" py="2" justify={justify} mr={mr}>
        { previous }
        { next }
    </Flex>
);


// Out of the flow: the SVG keeps the size it was drawn at and would hold the box open.
const ChartBox = ({ chart, ...boxProps }) => (
    <Box position="relative" minWidth="0" {...boxProps}>
        <Box position="absolute" inset="0">
            { chart }
        </Box>
    </Box>
);


// A button of the text size is never shorter than a Knob.
const useRowMinHeight = () => {
    const { textSize } = useUiSize();
    const control = textSize === '2' ? 'var(--space-6)' : 'var(--space-5)';
    return `calc(var(--line-height-1) + var(--space-1) + ${control})`;
};


// Exported
export const ChartControlsLayout = ({
    chart, controls, previous, next, options, inputsWidth,
}) => {
    // The outer box does not change size with the layout, so the layout cannot flip-flop.
    const ref = useRef(null);
    const rowMinHeight = useRowMinHeight();
    const { width, height } = useResizeObserver(ref);
    const below = useMemo(() => !!width && !!height
        && width - parseInt(inputsWidth, 10) - SIDE_GAP_PX < height, [width, height, inputsWidth]);

    return (
        <Flex ref={ref} direction="column" flexGrow="1" minHeight="0" height="100%">
            {below && (
                // Panel width, not the chart's: the scrollbar narrows the chart, which
                // would then remove the overflow that brought the scrollbar.
                <ConditionalScrollY gapY="2">
                    <ChartBox
                        chart={chart}
                        width="100%"
                        minHeight={`${Math.min(width, height - 150)}px`}
                        flexGrow="1"
                        flexShrink="0"
                    />
                    <Flex align="start" flexShrink="0" py="1" width="100%" overflow="visible">
                        { options }
                    </Flex>
                    <Flex direction="column" align="end" flexShrink="0" width="100%">
                        <Paging previous={previous} next={next} justify="end" mr="1" />
                        <Flex
                            wrap="wrap"
                            align="start"
                            justify="start"
                            gap="3"
                            width="100%"
                            minHeight={rowMinHeight}
                        >
                            { controls }
                        </Flex>
                    </Flex>
                </ConditionalScrollY>
            )}
            {!below && (
                <Flex direction="column" flexGrow="1" minHeight="0" gapY="2">
                    <Flex align="stretch" gapX="3" flexGrow="1" minHeight="0">
                        <ChartBox chart={chart} flexGrow="1" minHeight="0" />
                        <Flex
                            direction="column"
                            align="center"
                            gapY="2"
                            width={inputsWidth}
                            maxWidth={inputsWidth}
                            minHeight="296px"
                            pt="1"
                            flexShrink="0"
                        >
                            <Paging previous={previous} next={next} />
                            <Flex direction="column" align="center" gapY="3" width="100%">
                                { controls }
                            </Flex>
                        </Flex>
                    </Flex>
                    <Flex align="start" flexShrink="0" py="1" width="100%" overflow="visible">
                        { options }
                    </Flex>
                </Flex>
            )}
        </Flex>
    );
};
