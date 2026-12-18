// Requirements
import {
    cloneElement, isValidElement, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import { Slider } from 'radix-ui';
import { Text } from '@radix-ui/themes';
import { useDevice } from '@magical-mixing/mixers-react';
import { noDecimals, oneDecimal, twoDecimals } from '../../helpers/format';
import { isMobile } from '../../platform';
import { usePrefersReducedMotion } from '../../helpers/prefersReducedMotion';
import { useOnScreen } from '../../helpers/onScreen';
import { isKeyboardStepKey, useKeyboardHoldAcceleration } from '../../helpers/keyboardAcceleration';
import { mmcFocusVisibleShadow, useKeyboardFocus } from '../../helpers/useKeyboardFocus';
import { useLanguage } from '../language';
import { useUiSize } from '../theme';
import { useResizeObserver } from './resize';


// Constants
const minimumPercentageToShow = 5;

const peakTimeout = 2 * 1000;

// Fader curves compress low dB into a small part of 0–1; 0.001 step is ~0.5 dB there.
const sliderStep = 0.0001;

// ~20 updates/s while dragging; enough for smooth fader feel without flooding OSC.
const setThrottleMs = 50;

const quantizeValue = (v, decimals) => {
    const factor = 10 ** decimals;
    return Math.round(v * factor) / factor;
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

const isValidMeterSample = v => typeof v === 'number' && Number.isFinite(v);

const hasDisplayableMeter = (value) => {
    if (value === undefined) return false;
    if (Array.isArray(value)) return value.some(isValidMeterSample);
    return isValidMeterSample(value);
};

const scaledPxNum = (base, trackSizePx) => Math.round((base * trackSizePx) / 22);

const scaledPx = (base, trackSizePx) => `${scaledPxNum(base, trackSizePx)}px`;

const trackBackgroundGray = {
    backgroundColor: 'var(--gray-4)',
    backgroundImage: 'linear-gradient(var(--white-a1), var(--white-a1))',
};

const trackBackgroundRed = {
    backgroundColor: 'var(--red-8)',
};

const trackBackgroundColor = {
    backgroundColor: 'var(--accent-track)',
    backgroundImage: 'none',
};

const rootStyle = {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    userSelect: 'none',
    touchAction: 'none',
};

const trackStyle = {
    position: 'relative',
    flexGrow: 1,
    borderRadius: '9999px',
};

// Pill length as a multiple of its width; the lower bound still fits the "Fine" label.
const thumbLengthFactorMinimum = 1.5;
const thumbLengthFactorMaximum = 2;

const thumbLengthShareOfSlider = 0.25;

const fineDragFactor = 0.1;

// Share of the thumb's length a tap may wander before it counts as a drag.
const tapSlopShare = { mouse: 0.125, touch: 0.25 };

const thumbStyle = {
    display: 'block',
};

const meterRootStyle = {
    position: 'relative',
    left: '8px',
};

const meterGradientLeftStyle = {
    position: 'absolute',
    top: 0,
    right: 0,
    overflow: 'hidden',
};

const peakValueLeftStyle = {
    position: 'absolute',
    top: 0,
    right: 0,
};

const meterGradientRightStyle = {
    position: 'absolute',
    overflow: 'hidden',
};

const peakValueRightStyle = {
    position: 'absolute',
};

const displayedValueStyle = {
    position: 'absolute',
    color: 'var(--gray-a9)',
    lineHeight: 'var(--line-height-1)',
    letterSpacing: 'var(--letter-spacing-1)',
};

const meterValuesTextStyle = {
    position: 'absolute',
    zIndex: 1,
    pointerEvents: 'none',
    display: 'flex',
    flexDirection: 'column',
};

const meterValueRowStyle = {
    position: 'absolute',
    zIndex: 1,
    pointerEvents: 'none',
    display: 'flex',
    alignItems: 'center',
    lineHeight: 1,
    letterSpacing: 'var(--letter-spacing-1)',
};


// Internal
const windowAnimations = new WeakMap();

const windowAnimation = { duration: 150, easing: 'ease-out', fill: 'forwards' };

const fillInside = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
};


// The bar is shown through a window that clips it. The window slides one way and the bar
// inside slides back by the same amount, so the bar stays put and only the window's edge
// moves. Both are transforms on the GPU, and nothing has to match the colour behind.
const windowStyle = {
    ...fillInside,
    overflow: 'hidden',
    willChange: 'transform',
};

const barStyleBase = {
    ...fillInside,
    willChange: 'transform',
};


// How far the window slides, in percent of its own size, to show the bar at this value
const windowOffset = (value, isVertical, paintOpposite) => {
    if (paintOpposite) return isVertical ? -value : value;
    return isVertical ? 100 - value : value - 100;
};


const translate = (offset, isVertical) => ({
    transform: isVertical ? `translateY(${offset}%)` : `translateX(${offset}%)`,
});


// Web Animations rather than CSS transitions: a transition restarted on every value fires
// transitionrun, start, cancel and end through the DOM, over a thousand events a second.
const windowAnimate = (
    windowElement, barElement, value, isVertical, paintOpposite, animated
) => {
    const offset = windowOffset(value, isVertical, paintOpposite);
    const last = windowAnimations.get(windowElement);
    const sameShape = last && last.isVertical === isVertical && last.bar === barElement;
    if (sameShape && last.to === offset) return;

    let from = offset;
    if (sameShape) {
        const progress = last.animations?.[0].effect?.getComputedTiming().progress;
        from = (progress === null || progress === undefined)
            ? last.to : last.from + (last.to - last.from) * progress;
    }
    last?.animations?.forEach(a => a.cancel());

    if (!animated || !sameShape || !windowElement.animate) {
        Object.assign(windowElement.style, translate(offset, isVertical));
        Object.assign(barElement.style, translate(-offset, isVertical));
        windowAnimations.set(windowElement, {
            from: offset, to: offset, animations: null, isVertical, bar: barElement,
        });
        return;
    }

    const animations = [
        windowElement.animate([translate(from, isVertical), translate(offset, isVertical)],
            windowAnimation),
        barElement.animate([translate(-from, isVertical), translate(-offset, isVertical)],
            windowAnimation),
    ];
    windowAnimations.set(windowElement, {
        from, to: offset, animations, isVertical, bar: barElement,
    });
};


const linearGradient = direction => `linear-gradient(to ${direction}, var(--green-9) 0%, var(--green-9) 50%, var(--yellow-9) 80%, var(--red-9) 95%)`;


// Exported
export const Meter = ({
    value, valueToDecimal, isVertical, hasColor, valuesShow, paintOpposite, dir = 'ltr', flush = false,
}) => {
    const { disabled } = useDevice();
    const prefersReducedMotion = usePrefersReducedMotion();
    const { meterSliderTrackSizePx, meterSliderSizePx, textSize } = useUiSize();

    const verticalLayout = useMemo(() => {
        const monoMeterWidthPx = scaledPxNum(10, meterSliderTrackSizePx);
        const stereoMeterWidthPx = scaledPxNum(5, meterSliderTrackSizePx);
        const stereoMeterGapPx = scaledPxNum(6, meterSliderTrackSizePx);

        return {
            monoMeterWidthPx,
            stereoMeterWidthPx,
            stereoMeterGapPx,
            meterTopPx: scaledPxNum(8, meterSliderTrackSizePx),
            meterHeightInsetPx: scaledPxNum(16, meterSliderTrackSizePx),
            meterLeftMono: (meterSliderSizePx + monoMeterWidthPx) / 2,
            meterLeftStereo: (meterSliderSizePx - stereoMeterGapPx) / 2 + stereoMeterWidthPx / 2,
            // Rotated, the text's line box becomes its width, so this centres it on the meter
            meterValuesTextLeftMonoPx: (scaledPxNum(9, meterSliderTrackSizePx) - monoMeterWidthPx) / 2,
            // The right meter sits this far past the left one, so one line per meter at this
            // height puts each number on its meter
            meterValuesTextLineStereoPx: scaledPxNum(6, meterSliderTrackSizePx),
            meterValuesTextLeftStereoPx: (1.5 * scaledPxNum(6, meterSliderTrackSizePx))
                - (stereoMeterWidthPx / 2),
        };
    }, [meterSliderTrackSizePx, meterSliderSizePx]);

    const isStereo = useMemo(() => Array.isArray(value) && value.length === 2, [value]);

    const percentageGet = useCallback((v) => {
        if (!isValidMeterSample(v)) return 0;
        const r = Math.round(10000 * valueToDecimal(v)) / 100; // Two decimals, smoother animation
        if (!Number.isFinite(r) || r <= minimumPercentageToShow) return 0;
        return Math.min(r, 100);
    }, [valueToDecimal]);

    const hidden = useMemo(() => (disabled || !hasDisplayableMeter(value)),
        [value, disabled]);

    const leftSample = useMemo(() => (Array.isArray(value) ? value[0] : value), [value]);
    const rightSample = useMemo(() => (Array.isArray(value) ? value[1] : value), [value]);
    const showLeftValue = useMemo(() => isValidMeterSample(leftSample), [leftSample]);
    const showRightValue = useMemo(() => isValidMeterSample(rightSample), [rightSample]);

    const leftValue = useMemo(() => percentageGet(Array.isArray(value)
        ? value[0] : value), [percentageGet, value]);

    const rightValue = useMemo(() => percentageGet(Array.isArray(value)
        ? value[1] : value), [percentageGet, value]);

    const [leftPeakShown, setLeftPeakShown] = useState(false);
    const hideLeftPeak = useCallback(() => { setLeftPeakShown(false); }, []);
    const [rightPeakShown, setRightPeakShown] = useState(false);
    const hideRightPeak = useCallback(() => { setRightPeakShown(false); }, []);

    const leftWindowRef = useRef(null);
    const leftBarRef = useRef(null);
    const rightWindowRef = useRef(null);
    const rightBarRef = useRef(null);

    useLayoutEffect(() => {
        const animated = !prefersReducedMotion;
        const opposite = !!paintOpposite;
        if (leftWindowRef.current && leftBarRef.current) {
            windowAnimate(
                leftWindowRef.current, leftBarRef.current, leftValue, isVertical, opposite, animated
            );
        }
        if (rightWindowRef.current && rightBarRef.current) {
            windowAnimate(
                rightWindowRef.current, rightBarRef.current, rightValue, isVertical, opposite,
                animated
            );
        }
    });

    const leftPeakTimeout = useRef(null);
    const rightPeakTimeout = useRef(null);

    useEffect(() => {
        if (leftValue >= 99.99) {
            setLeftPeakShown(true);
            if (leftPeakTimeout?.current) clearTimeout(leftPeakTimeout.current);
            leftPeakTimeout.current = setTimeout(() => {
                setLeftPeakShown(false);
                leftPeakTimeout.current = null;
            }, peakTimeout);
        }
        if (isStereo && rightValue >= 99.99) {
            setRightPeakShown(true);
            if (rightPeakTimeout?.current) clearTimeout(rightPeakTimeout.current);
            rightPeakTimeout.current = setTimeout(() => {
                setRightPeakShown(false);
                rightPeakTimeout.current = null;
            }, peakTimeout);
        }
    }, [leftValue, rightValue, isStereo]);

    const meterRootStyleFinal = useMemo(() => ({
        ...meterRootStyle,
        ...(flush ? {
            width: '100%',
            height: '100%',
            left: 0,
            top: 0,
        } : {
            ...(isVertical ? { width: '0' } : { width: 'calc(100% - 8px)' }),
            ...(isVertical
                ? { height: `calc(100% - ${verticalLayout.meterHeightInsetPx}px)` }
                : { height: scaledPx(10, meterSliderTrackSizePx) }),
            ...(isVertical && { top: `${verticalLayout.meterTopPx}px` }),
            ...(!isVertical && (isStereo
                ? { top: scaledPx(4, meterSliderTrackSizePx) }
                : { top: scaledPx(6, meterSliderTrackSizePx) })),
            ...(!isVertical && dir === 'ltr' && { left: '0px' }),
            ...(!isVertical && dir === 'rtl' && { right: '8px' }),
            ...(isVertical && (isStereo
                ? { left: `${verticalLayout.meterLeftStereo}px` }
                : { left: `${verticalLayout.meterLeftMono}px` })),
        }),
    }), [isStereo, isVertical, dir, flush, meterSliderTrackSizePx, verticalLayout]);

    const flushRadius = '0 0 var(--radius-3) var(--radius-3)';

    const meterGradientLeftStyleFinal = useMemo(() => ({
        ...meterGradientLeftStyle,
        ...(isVertical && (isStereo
            ? { width: scaledPx(5, meterSliderTrackSizePx) }
            : { width: scaledPx(10, meterSliderTrackSizePx) })),
        ...(!isVertical && { width: '100%' }),
        ...(isVertical && { height: '100%' }),
        ...(!isVertical && (isStereo
            ? { height: scaledPx(6, meterSliderTrackSizePx) }
            : { height: scaledPx(10, meterSliderTrackSizePx) })),
        ...(flush && !isVertical && { height: '100%' }),
        ...(paintOpposite && (hasColor ? trackBackgroundColor : trackBackgroundGray)),
    }), [isVertical, isStereo, flush, paintOpposite, hasColor, meterSliderTrackSizePx]);

    const meterBarLeftStyleFinal = useMemo(() => ({
        ...barStyleBase,
        ...(!paintOpposite && { backgroundImage: linearGradient(isVertical ? 'top' : 'right') }),
        ...(paintOpposite && trackBackgroundRed),
        borderRadius: (flush && !isVertical && !paintOpposite) ? flushRadius : '5px',
    }), [isVertical, paintOpposite, flush]);

    const peakValueLeftStyleFinal = useMemo(() => ({
        ...peakValueLeftStyle,
        ...(isVertical && (isStereo
            ? { width: scaledPx(5, meterSliderTrackSizePx) }
            : { width: scaledPx(10, meterSliderTrackSizePx) })),
        ...(!isVertical && { width: scaledPx(3, meterSliderTrackSizePx) }),
        ...(isVertical && { height: scaledPx(3, meterSliderTrackSizePx) }),
        ...(!isVertical && (isStereo
            ? { height: scaledPx(6, meterSliderTrackSizePx) }
            : { height: scaledPx(10, meterSliderTrackSizePx) })),
        ...trackBackgroundRed,
        ...({ borderRadius: '5px' }),
    }), [isVertical, isStereo, meterSliderTrackSizePx]);

    const meterGradientRightStyleFinal = useMemo(() => ({
        ...meterGradientRightStyle,
        ...(isVertical ? { top: '0' } : { top: scaledPx(8, meterSliderTrackSizePx) }),
        ...(isVertical ? { right: scaledPx(-6, meterSliderTrackSizePx) } : { right: '0' }),
        ...(isVertical ? { width: scaledPx(5, meterSliderTrackSizePx) } : { width: '100%' }),
        ...(isVertical ? { height: '100%' } : { height: scaledPx(6, meterSliderTrackSizePx) }),
        ...(paintOpposite && (hasColor ? trackBackgroundColor : trackBackgroundGray)),
    }), [isVertical, paintOpposite, hasColor, meterSliderTrackSizePx]);

    const meterBarRightStyleFinal = useMemo(() => ({
        ...barStyleBase,
        ...(!paintOpposite && { backgroundImage: linearGradient(isVertical ? 'top' : 'right') }),
        ...(paintOpposite && trackBackgroundRed),
        borderRadius: '5px',
    }), [isVertical, paintOpposite]);

    const peakValueRightStyleFinal = useMemo(() => ({
        ...peakValueRightStyle,
        ...(isVertical ? { top: '0' } : { top: scaledPx(8, meterSliderTrackSizePx) }),
        ...(isVertical ? { right: scaledPx(-6, meterSliderTrackSizePx) } : { right: '0' }),
        ...(isVertical ? { width: scaledPx(5, meterSliderTrackSizePx) }
            : { width: scaledPx(3, meterSliderTrackSizePx) }),
        ...(isVertical ? { height: scaledPx(3, meterSliderTrackSizePx) }
            : { height: scaledPx(6, meterSliderTrackSizePx) }),
        ...trackBackgroundRed,
        ...({ borderRadius: '5px' }),
    }), [isVertical, meterSliderTrackSizePx]);

    const horizontalMeterValueFontSize = useMemo(() => (
        isStereo
            ? scaledPx(textSize === '1' ? 5 : 6, meterSliderTrackSizePx)
            : scaledPx(8, meterSliderTrackSizePx)
    ), [isStereo, textSize, meterSliderTrackSizePx]);

    const horizontalMeterValueRowBase = useMemo(() => ({
        ...meterValueRowStyle,
        left: scaledPx(5, meterSliderTrackSizePx),
        right: 0,
        fontSize: horizontalMeterValueFontSize,
    }), [meterSliderTrackSizePx, horizontalMeterValueFontSize]);

    const horizontalMeterValueRowLeftStyle = useMemo(() => ({
        ...horizontalMeterValueRowBase,
        top: 0,
        ...(isStereo
            ? { height: scaledPx(6, meterSliderTrackSizePx) }
            : { height: flush ? '100%' : scaledPx(10, meterSliderTrackSizePx) }),
    }), [horizontalMeterValueRowBase, isStereo, flush, meterSliderTrackSizePx]);

    const horizontalMeterValueRowRightStyle = useMemo(() => ({
        ...horizontalMeterValueRowBase,
        top: scaledPx(8, meterSliderTrackSizePx),
        height: scaledPx(6, meterSliderTrackSizePx),
    }), [horizontalMeterValueRowBase, meterSliderTrackSizePx]);

    const meterValuesTextStyleFinal = useMemo(() => ({
        ...meterValuesTextStyle,
        ...(isVertical && { bottom: '2px' }),
        ...(isVertical && isStereo && { left: `${verticalLayout.meterValuesTextLeftStereoPx}px` }),
        ...(isVertical && !isStereo && { left: `${verticalLayout.meterValuesTextLeftMonoPx}px` }),
        ...(isVertical && { transformOrigin: 'bottom left', transform: 'rotate(270deg)' }),
        ...(isVertical && { minWidth: scaledPx(20, meterSliderTrackSizePx) }),
        ...(isVertical && { maxWidth: scaledPx(20, meterSliderTrackSizePx) }),
        ...(isVertical && (isStereo
            ? { fontSize: scaledPx(textSize === '1' ? 3 : 4, meterSliderTrackSizePx) }
            : { fontSize: scaledPx(8, meterSliderTrackSizePx) })),
        ...(isVertical && (isStereo
            ? { lineHeight: `${verticalLayout.meterValuesTextLineStereoPx}px` }
            : { lineHeight: scaledPx(9, meterSliderTrackSizePx) })),
    }), [isStereo, isVertical, meterSliderTrackSizePx, textSize, verticalLayout]);

    const meterValuesTextLeftStyleFinal = useMemo(() => ({
        ...(leftValue < minimumPercentageToShow ? { color: 'var(--gray-a9)' } : { color: 'var(--white-a9)' }),
        ...(paintOpposite && { color: 'var(--gray-a9)' }),
        ...((!paintOpposite && leftValue < minimumPercentageToShow)
            ? { opacity: 0 } : { opacity: 1 }),
    }), [leftValue, paintOpposite]);

    const meterValuesTextRightStyleFinal = useMemo(() => ({
        ...(rightValue < minimumPercentageToShow ? { color: 'var(--gray-a9)' } : { color: 'var(--white-a9)' }),
        ...(paintOpposite && { color: 'var(--gray-a9)' }),
        ...((!paintOpposite && rightValue < minimumPercentageToShow)
            ? { opacity: 0 } : { opacity: 1 }),
    }), [rightValue, paintOpposite]);

    return (
        <div style={meterRootStyleFinal}>
            {!hidden && (
                <>
                    {valuesShow && (
                        isVertical ? (
                            <div style={meterValuesTextStyleFinal}>
                                {showLeftValue && (
                                    <span style={meterValuesTextLeftStyleFinal}>
                                        {noDecimals(leftSample)}
                                    </span>
                                )}
                                {isStereo && showRightValue && (
                                    <span style={meterValuesTextRightStyleFinal}>
                                        {noDecimals(rightSample)}
                                    </span>
                                )}
                            </div>
                        ) : (
                            <>
                                {showLeftValue && (
                                    <div style={horizontalMeterValueRowLeftStyle}>
                                        <span style={meterValuesTextLeftStyleFinal}>
                                            {noDecimals(leftSample)}
                                        </span>
                                    </div>
                                )}
                                {isStereo && showRightValue && (
                                    <div style={horizontalMeterValueRowRightStyle}>
                                        <span style={meterValuesTextRightStyleFinal}>
                                            {noDecimals(rightSample)}
                                        </span>
                                    </div>
                                )}
                            </>
                        )
                    )}
                    {showLeftValue && (
                        <>
                            <div style={meterGradientLeftStyleFinal}>
                                <div ref={leftWindowRef} style={windowStyle}>
                                    <div ref={leftBarRef} style={meterBarLeftStyleFinal} />
                                </div>
                            </div>
                            {leftPeakShown && (
                                <div
                                    role="button"
                                    tabIndex={-1}
                                    style={peakValueLeftStyleFinal}
                                    onClick={hideLeftPeak}
                                />
                            )}
                        </>
                    )}
                    {isStereo && showRightValue && (
                        <>
                            <div style={meterGradientRightStyleFinal}>
                                <div ref={rightWindowRef} style={windowStyle}>
                                    <div ref={rightBarRef} style={meterBarRightStyleFinal} />
                                </div>
                            </div>
                            {rightPeakShown && (
                                <div
                                    role="button"
                                    tabIndex={-1}
                                    style={peakValueRightStyleFinal}
                                    onClick={hideRightPeak}
                                />
                            )}
                        </>
                    )}
                </>
            )}
        </div>
    );
};


export const MeterSlider = ({
    value,
    set,
    valueToDecimal,
    decimalToValue,
    minimum,
    maximum,
    color,
    onDisplayedValueClicked,
    onResetValueClicked,
    disabled,
    readOnly = false,
    isVertical,
    meter,
    meterNotAvailable,
    valueShowAlways,
    decimalsToShow = 1,
    dir = 'ltr',
    showPlusIfPositive = false,
    ariaLabel,
    label,
    trackStart,
    focusRoam = 'slider',
    fineMode = true,
}) => {
    const { t } = useLanguage();
    const { disabled: deviceDisabled } = useDevice();
    const prefersReducedMotion = usePrefersReducedMotion();
    const { meterSliderSizePx, meterSliderTrackSizePx } = useUiSize();

    // Off screen the meter is not mounted, so its subscription stops
    const trackBodyRef = useRef(null);
    const trackBodyOnScreen = useOnScreen(trackBodyRef);

    const {
        getMultiplier: getKeyboardMultiplier,
        onKeyUp: onKeyboardKeyUp,
        reset: resetKeyboardHold,
    } = useKeyboardHoldAcceleration(prefersReducedMotion);

    const decimalValue = useMemo(() => {
        if (value === undefined || valueToDecimal === undefined) return undefined;
        return valueToDecimal(value);
    }, [value, valueToDecimal]);

    const lastDecimalRef = useRef(null);
    const lastSentValueRef = useRef(undefined);
    const throttleTimerRef = useRef(null);
    const [dragDecimal, setDragDecimal] = useState(null);

    const sliderDecimal = dragDecimal ?? decimalValue;

    const displayValue = useMemo(() => {
        if (dragDecimal !== null && decimalToValue) return decimalToValue(dragDecimal);
        return value;
    }, [dragDecimal, decimalToValue, value]);

    const displayedValue = useMemo(() => {
        if (displayValue === undefined) return '';
        let ds;
        if (decimalsToShow === 0) ds = noDecimals(displayValue);
        if (decimalsToShow === 1) ds = oneDecimal(displayValue);
        if (decimalsToShow === 2) ds = twoDecimals(displayValue);
        return `${showPlusIfPositive && displayValue >= 0 ? '+' : ''}${ds}`;
    }, [displayValue, decimalsToShow, showPlusIfPositive]);

    const setValue = useCallback((decimal) => {
        if (!set || !decimalToValue || Number.isNaN(decimal)) return;
        const rawValue = decimalToValue(decimal);
        if (Number.isNaN(rawValue)) return;
        const quantized = quantizeValue(rawValue, decimalsToShow);
        if (quantized === lastSentValueRef.current) return;
        lastSentValueRef.current = quantized;
        set(quantized);
    }, [decimalToValue, decimalsToShow, set]);

    useEffect(() => {
        if (value !== undefined) {
            lastSentValueRef.current = quantizeValue(value, decimalsToShow);
        }
    }, [value, decimalsToShow]);

    useEffect(() => () => {
        if (throttleTimerRef.current) clearTimeout(throttleTimerRef.current);
    }, []);

    const flushPending = useCallback(() => {
        if (lastDecimalRef.current !== null) setValue(lastDecimalRef.current);
    }, [setValue]);

    const valueMinimum = useMemo(() => (minimum !== undefined ? minimum : decimalToValue?.(0)),
        [minimum, decimalToValue]);

    const valueMaximum = useMemo(() => (maximum !== undefined ? maximum : decimalToValue?.(1)),
        [maximum, decimalToValue]);

    const keyboardStep = useMemo(() => 10 ** (-decimalsToShow), [decimalsToShow]);

    const keyboardStepLarge = useMemo(() => keyboardStep * 10, [keyboardStep]);

    const setImmediate = useCallback((rawValue) => {
        if (!set) return;
        if (throttleTimerRef.current) {
            clearTimeout(throttleTimerRef.current);
            throttleTimerRef.current = null;
        }
        const clamped = clamp(rawValue, valueMinimum, valueMaximum);
        const quantized = quantizeValue(clamped, decimalsToShow);
        lastSentValueRef.current = quantized;
        lastDecimalRef.current = valueToDecimal(quantized);
        setDragDecimal(null);
        set(quantized);
    }, [decimalsToShow, set, valueMaximum, valueMinimum, valueToDecimal]);

    const [showValue, setShowValue] = useState(false);

    const onValueChangeFinal = useCallback((v) => {
        const [decimal] = v;
        lastDecimalRef.current = decimal;
        setDragDecimal(decimal);
        setShowValue(true);

        if (!throttleTimerRef.current) {
            setValue(decimal);
            throttleTimerRef.current = setTimeout(() => {
                throttleTimerRef.current = null;
                flushPending();
            }, setThrottleMs);
        }
    }, [setValue, flushPending]);

    const onValueCommit = useCallback(() => {
        if (throttleTimerRef.current) {
            clearTimeout(throttleTimerRef.current);
            throttleTimerRef.current = null;
        }
        flushPending();
        setDragDecimal(null);
        setShowValue(false);
    }, [flushPending]);

    const [thumbHover, setThumbHover] = useState(false);
    const {
        keyboardFocus: thumbKeyboardFocus,
        onPointerDown: onThumbFocusRingPointerDown,
        onFocus: onThumbFocus,
        onBlur: onThumbFocusBlur,
    } = useKeyboardFocus();

    const onThumbBlur = useCallback(() => {
        resetKeyboardHold();
        onThumbFocusBlur();
    }, [onThumbFocusBlur, resetKeyboardHold]);
    const onThumbHover = useCallback(() => setThumbHover(true), []);
    const onThumbLeave = useCallback(() => setThumbHover(false), []);

    const displayedValueRef = useRef(null);

    const orientation = useMemo(() => (isVertical ? 'vertical' : 'horizontal'), [isVertical]);

    const isDisabled = useMemo(() => (disabled || deviceDisabled) && !readOnly,
        [disabled, deviceDisabled, readOnly]);

    const isInteractive = useMemo(() => !readOnly && !disabled && !deviceDisabled,
        [readOnly, disabled, deviceDisabled]);

    const lastPointerTypeRef = useRef(null);

    // Android fires contextmenu on a long press; only a right click opens the dialog.
    const onSliderContextMenu = useCallback((e) => {
        if (!isInteractive || !onDisplayedValueClicked) return;
        if ((e.pointerType || lastPointerTypeRef.current) === 'touch') return;
        const valueEl = displayedValueRef.current;
        if (!valueEl) return;
        const rect = valueEl.getBoundingClientRect();
        if (
            e.clientX >= rect.left && e.clientX <= rect.right
            && e.clientY >= rect.top && e.clientY <= rect.bottom
        ) {
            e.preventDefault();
            onDisplayedValueClicked();
        }
    }, [isInteractive, onDisplayedValueClicked]);

    const passThroughTrackTouches = useMemo(() => {
        const coarsePointer = typeof window !== 'undefined'
            && window.matchMedia?.('(pointer: coarse)').matches;
        const hasTouchScreen = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
        return isInteractive && (isMobile || coarsePointer || hasTouchScreen);
    }, [isInteractive]);

    const [fine, setFine] = useState(false);
    const thumbGestureRef = useRef(null);

    // Thumb drags are relative to where the finger lands, so the cap never jumps under it.
    // preventDefault skips Radix's own handler (composeEventHandlers).
    const onRootPointerDown = useCallback((e) => {
        lastPointerTypeRef.current = e.pointerType;
        const thumb = e.target?.closest?.('.mmc-meter-slider__thumb');
        if (!thumb) {
            if (passThroughTrackTouches) e.preventDefault();
            return;
        }
        if (!fineMode) return;
        if (e.button !== 0 || sliderDecimal === undefined) return;
        e.preventDefault();
        thumb.setPointerCapture(e.pointerId);
        thumb.focus({ preventScroll: true });
        const rootRect = e.currentTarget.getBoundingClientRect();
        const thumbRect = thumb.getBoundingClientRect();
        const thumbLengthPx = isVertical ? thumbRect.height : thumbRect.width;
        const slopShare = e.pointerType === 'mouse' ? tapSlopShare.mouse : tapSlopShare.touch;
        thumbGestureRef.current = {
            pointerId: e.pointerId,
            thumb,
            startX: e.clientX,
            startY: e.clientY,
            startDecimal: sliderDecimal,
            travelPx: isVertical
                ? rootRect.height - thumbRect.height
                : rootRect.width - thumbRect.width,
            slopPx: thumbLengthPx * slopShare,
            moved: false,
        };
    }, [passThroughTrackTouches, sliderDecimal, isVertical, fineMode]);

    const onRootPointerMove = useCallback((e) => {
        const gesture = thumbGestureRef.current;
        if (!gesture || gesture.pointerId !== e.pointerId) return;
        e.preventDefault();
        if (!gesture.moved) {
            if (Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY) < gesture.slopPx) return;
            gesture.moved = true;
            gesture.startX = e.clientX;
            gesture.startY = e.clientY;
            return;
        }
        const dx = e.clientX - gesture.startX;
        const dy = e.clientY - gesture.startY;
        if (gesture.travelPx <= 0) return;
        let deltaPx;
        if (isVertical) deltaPx = -dy;
        else deltaPx = dir === 'rtl' ? -dx : dx;
        const factor = fine ? fineDragFactor : 1;
        const decimal = clamp(gesture.startDecimal + (deltaPx / gesture.travelPx) * factor, 0, 1);
        gesture.changed = true;
        onValueChangeFinal([decimal]);
    }, [isVertical, dir, fine, onValueChangeFinal]);

    const endThumbGesture = useCallback((e, cancelled) => {
        const gesture = thumbGestureRef.current;
        if (!gesture || gesture.pointerId !== e.pointerId) return;
        e.preventDefault();
        thumbGestureRef.current = null;
        if (gesture.thumb.hasPointerCapture(e.pointerId)) {
            gesture.thumb.releasePointerCapture(e.pointerId);
        }
        if (gesture.changed) {
            onValueCommit();
        } else if (!gesture.moved && !cancelled) {
            setFine(f => !f);
        }
    }, [onValueCommit]);

    const onRootPointerUp = useCallback(e => endThumbGesture(e, false), [endThumbGesture]);
    const onRootPointerCancel = useCallback(e => endThumbGesture(e, true), [endThumbGesture]);

    const onThumbKeyDown = useCallback((event) => {
        if (isDisabled || value === undefined) return;

        const current = displayValue ?? value;
        let next;
        const { code } = event;
        const multiplier = getKeyboardMultiplier(code);
        const keyboardCurrent = lastSentValueRef.current ?? current;

        if (['ArrowUp', 'ArrowRight'].includes(code)) {
            next = keyboardCurrent + keyboardStep * multiplier;
        } else if (['ArrowDown', 'ArrowLeft'].includes(code)) {
            next = keyboardCurrent - keyboardStep * multiplier;
        } else if (code === 'PageUp') {
            next = keyboardCurrent + keyboardStepLarge * multiplier;
        } else if (code === 'PageDown') {
            next = keyboardCurrent - keyboardStepLarge * multiplier;
        } else if (code === 'Home') {
            resetKeyboardHold();
            next = valueMinimum;
        } else if (code === 'End') {
            resetKeyboardHold();
            next = valueMaximum;
        } else if (code === 'Enter' && onDisplayedValueClicked) {
            onDisplayedValueClicked();
            event.preventDefault();
            return;
        } else if ((code === 'Delete' || code === 'Backspace') && onResetValueClicked && !event.repeat) {
            resetKeyboardHold();
            onResetValueClicked();
            event.preventDefault();
            return;
        } else {
            return;
        }

        event.preventDefault();
        setImmediate(next);
    }, [
        displayValue, isDisabled, keyboardStep, keyboardStepLarge,
        setImmediate, value, valueMaximum, valueMinimum,
        onDisplayedValueClicked, onResetValueClicked,
        getKeyboardMultiplier, resetKeyboardHold,
    ]);

    const onThumbKeyUp = useCallback((event) => {
        if (isKeyboardStepKey(event.code)) {
            onKeyboardKeyUp(event);
        }
    }, [onKeyboardKeyUp]);

    const rootStyleFinal = useMemo(() => ({
        ...rootStyle,
        ...(passThroughTrackTouches ? { pointerEvents: 'none' } : {}),
        ...(passThroughTrackTouches && !isVertical ? { touchAction: 'pan-y' } : {}),
        ...(passThroughTrackTouches && isVertical ? { touchAction: 'pan-x' } : {}),
        ...(isVertical ? { width: `${meterSliderSizePx}px`, height: '100%' } : { width: '100%', height: `${meterSliderSizePx}px` }),
        ...(isDisabled ? { opacity: 0.2, cursor: 'not-allowed' } : {}),
        ...(readOnly ? { cursor: 'default' } : {}),
    }), [isVertical, isDisabled, readOnly, passThroughTrackTouches, meterSliderSizePx]);

    const trackStyleFinal = useMemo(() => ({
        ...trackStyle,
        position: 'relative',
        ...(passThroughTrackTouches ? { pointerEvents: 'none' } : {}),
        ...(isVertical ? { width: `${meterSliderTrackSizePx}px`, height: '100%' } : { width: '100%', height: `${meterSliderTrackSizePx}px` }),
        ...(isDisabled ? { backgroundColor: 'var(--gray-a4)', backgroundImage: 'none' } : {}),
        ...(!color ? trackBackgroundGray : trackBackgroundColor),
        ...(!!color && { boxShadow: 'inset 0 0 0 1px var(--gray-a3), inset 0 0 0 1px var(--accent-a4), inset 0 0 0 1px var(--black-a1), inset 0 1.5px 2px 0 var(--black-a2)' }),
    }), [isVertical, isDisabled, color, passThroughTrackTouches, meterSliderTrackSizePx]);

    const displayedValueStyleFinal = useMemo(() => ({
        ...displayedValueStyle,
        ...(isVertical && { transformOrigin: 'top right', transform: 'rotate(270deg)' }),
        ...(isVertical ? {
            top: scaledPx(8, meterSliderTrackSizePx),
            right: scaledPx(17, meterSliderTrackSizePx),
        } : {
            top: 0,
            right: '8px',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            lineHeight: 1,
        }),
        ...({ fontSize: 'var(--font-size-1)' }),
        pointerEvents: 'none',
    }), [isVertical, meterSliderTrackSizePx]);

    const displayedValueInlineStyle = useMemo(() => ({
        color: 'var(--gray-a9)',
        lineHeight: 1,
        letterSpacing: 'var(--letter-spacing-1)',
        fontSize: 'var(--font-size-1)',
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
        pointerEvents: 'none',
    }), []);

    const trackEndOverlayStyle = useMemo(() => ({
        position: 'absolute',
        ...(isVertical && { transformOrigin: 'top right', transform: 'rotate(270deg)' }),
        ...(isVertical ? {
            top: scaledPx(8, meterSliderTrackSizePx),
            right: scaledPx(17, meterSliderTrackSizePx),
        } : { top: 0, right: '8px', height: '100%' }),
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-1)',
        pointerEvents: 'none',
    }), [isVertical, meterSliderTrackSizePx]);

    const trackLabelStyle = useMemo(() => ({
        color: 'var(--gray-a9)',
        lineHeight: 1,
        letterSpacing: 'var(--letter-spacing-2)',
        fontSize: 'var(--font-size-2)',
        whiteSpace: 'nowrap',
        display: 'flex',
        alignItems: 'center',
        pointerEvents: 'none',
    }), []);

    const hasTrackStart = !!trackStart && !isVertical;

    const trackStartContent = useMemo(() => {
        if (typeof trackStart === 'string' || typeof trackStart === 'number') {
            return (
                <Text size="1" color="gray" wrap="nowrap">
                    { trackStart }
                </Text>
            );
        }
        if (isValidElement(trackStart)) {
            return cloneElement(trackStart, { size: '1' });
        }
        return trackStart;
    }, [trackStart]);

    const trackStyleWithStart = useMemo(() => ({
        ...trackStyleFinal,
        ...(hasTrackStart && {
            display: 'flex',
            alignItems: 'center',
            overflow: 'hidden',
        }),
    }), [trackStyleFinal, hasTrackStart]);

    const trackStartStyle = useMemo(() => ({
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        paddingLeft: '8px',
        paddingRight: '8px',
        pointerEvents: 'none',
    }), []);

    const trackBodyStyle = useMemo(() => ({
        position: 'relative',
        flex: 1,
        minWidth: 0,
        height: '100%',
        alignSelf: 'stretch',
        ...(!hasTrackStart && !isVertical && { paddingLeft: '8px' }),
    }), [hasTrackStart, isVertical]);

    const meterNotAvailableStyle = useMemo(() => ({
        ...displayedValueStyle,
        display: 'flex',
        alignItems: 'center',
        lineHeight: 1,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        ...(isVertical ? {
            top: scaledPx(8, meterSliderTrackSizePx),
            left: scaledPx(2, meterSliderTrackSizePx),
            transformOrigin: 'top left',
            transform: 'rotate(270deg)',
            fontSize: scaledPx(7, meterSliderTrackSizePx),
        } : {
            top: 0,
            left: '8px',
            height: '100%',
            fontSize: '8px',
        }),
    }), [isVertical, meterSliderTrackSizePx]);

    const rootRef = useRef(null);
    const { width: rootWidth, height: rootHeight } = useResizeObserver(rootRef);
    const sliderLengthPx = isVertical ? rootHeight : rootWidth;

    const thumbLengthPx = useMemo(() => {
        const longest = meterSliderSizePx * thumbLengthFactorMaximum;
        if (!sliderLengthPx) return longest;
        const shortest = meterSliderSizePx * thumbLengthFactorMinimum;
        return clamp(Math.round(sliderLengthPx * thumbLengthShareOfSlider), shortest, longest);
    }, [meterSliderSizePx, sliderLengthPx]);

    const thumbStyleFinal = useMemo(() => ({
        ...thumbStyle,
        width: `${meterSliderSizePx}px`,
        height: `${meterSliderSizePx}px`,
        ...(fineMode && {
            [isVertical ? 'height' : 'width']: `${thumbLengthPx}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
        }),
        borderRadius: `${meterSliderSizePx / 2}px`,
        backgroundColor: (fine && 'color-mix(in srgb, var(--yellow-9) 55%, transparent)') || (color ? 'var(--accent-a11)' : 'var(--gray-a8)'),
        // none beats the root's pan-x / pan-y once the finger is on the cap.
        ...(passThroughTrackTouches && { pointerEvents: 'auto', touchAction: 'none' }),
        ...(fineMode && !prefersReducedMotion && { transition: 'background-color 100ms' }),
        ...(thumbKeyboardFocus && {
            boxShadow: mmcFocusVisibleShadow,
        }),
    }), [
        color, thumbKeyboardFocus, passThroughTrackTouches, meterSliderSizePx, isVertical, fine,
        prefersReducedMotion, fineMode, thumbLengthPx,
    ]);

    const fineLabelStyle = useMemo(() => ({
        fontSize: `${Math.round(meterSliderSizePx * 0.5)}px`,
        lineHeight: 1,
        fontWeight: 'var(--font-weight-medium)',
        color: 'var(--black-a11)',
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        userSelect: 'none',
        ...(isVertical && { writingMode: 'vertical-rl', transform: 'rotate(180deg)' }),
    }), [meterSliderSizePx, isVertical]);


    const slider = (
        <Slider.Root
            ref={rootRef}
            className="mmc-meter-slider"
            data-accent-color={color}
            defaultValue={[0]}
            min={0}
            max={1}
            step={sliderStep}
            value={[sliderDecimal]}
            onValueChange={onValueChangeFinal}
            onValueCommit={onValueCommit}
            onPointerDown={onRootPointerDown}
            onPointerMove={onRootPointerMove}
            onPointerUp={onRootPointerUp}
            onPointerCancel={onRootPointerCancel}
            onContextMenu={onSliderContextMenu}
            style={rootStyleFinal}
            disabled={!isInteractive}
            orientation={orientation}
            dir={dir}
        >
            <Slider.Track style={hasTrackStart ? trackStyleWithStart : trackStyleFinal}>
                {hasTrackStart && (
                    <div
                        className="mmc-meter-slider__track-start"
                        style={trackStartStyle}
                    >
                        { trackStartContent }
                    </div>
                )}
                <div ref={trackBodyRef} style={trackBodyStyle}>
                    {trackBodyOnScreen && meter}
                    {!!meterNotAvailable && (
                        <div style={meterNotAvailableStyle}>{ t('No meter')}</div>
                    )}
                    {!!label && (
                        <div style={trackEndOverlayStyle}>
                            {displayedValue !== undefined
                                && (showValue || valueShowAlways || thumbHover || readOnly) && (
                                <span
                                    ref={displayedValueRef}
                                    data-mmcs-value=""
                                    style={displayedValueInlineStyle}
                                >
                                    {displayedValue}
                                </span>
                            )}
                            <div style={trackLabelStyle}>
                                { label }
                            </div>
                        </div>
                    )}
                    {!label && displayedValue !== undefined
                        && (showValue || valueShowAlways || thumbHover || readOnly) && (
                        <div
                            ref={displayedValueRef}
                            data-mmcs-value=""
                            style={displayedValueStyleFinal}
                        >
                            {displayedValue}
                        </div>
                    )}
                </div>
            </Slider.Track>
            {isInteractive && value !== undefined && (
                <Slider.Thumb
                    className={fineMode
                        ? 'mmc-meter-slider__thumb mmc-meter-slider__thumb--fine-mode'
                        : 'mmc-meter-slider__thumb'}
                    style={thumbStyleFinal}
                    aria-label={ariaLabel}
                    aria-valuenow={displayValue}
                    aria-valuemin={valueMinimum}
                    aria-valuemax={valueMaximum}
                    aria-valuetext={displayedValue}
                    {...(thumbKeyboardFocus ? { 'data-keyboard-focus': '' } : {})}
                    {...(focusRoam ? { 'data-focus-roam': focusRoam } : {})}
                    onPointerDown={onThumbFocusRingPointerDown}
                    onFocus={onThumbFocus}
                    onBlur={onThumbBlur}
                    onKeyDown={onThumbKeyDown}
                    onKeyUp={onThumbKeyUp}
                    onDoubleClick={onResetValueClicked}
                    onMouseEnter={onThumbHover}
                    onMouseLeave={onThumbLeave}
                >
                    {fine && <span aria-hidden style={fineLabelStyle}>{t('Fine')}</span>}
                </Slider.Thumb>
            )}
        </Slider.Root>
    );

    return slider;
};
