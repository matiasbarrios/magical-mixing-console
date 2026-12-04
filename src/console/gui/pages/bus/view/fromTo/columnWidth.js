// Variables
const SIZES = {
    xs: {
        sidePadding: 15, minWidth: 44, stereoGap: 6, extra: { medium: 7, large: 14 },
    },
    sm: {
        sidePadding: 20, minWidth: 48, stereoGap: 8, extra: { medium: 9, large: 18 },
    },
    default: {
        sidePadding: 27, minWidth: 51, stereoGap: 12, extra: { medium: 11, large: 22 },
    },
};


// Exported
export const verticalColumnWidthGet = ({
    xs, sm, meterSliderTrackSizePx, knobSizePx, twoKnobs, busStripSize,
}) => {
    const {
        sidePadding, minWidth, stereoGap, extra,
    } = SIZES[(xs && 'xs') || (sm && 'sm') || 'default'];

    const base = Math.max(minWidth, meterSliderTrackSizePx + sidePadding);
    const width = twoKnobs ? Math.max(base, knobSizePx * 2 + stereoGap) : base;

    return width + (extra[busStripSize] || 0);
};
