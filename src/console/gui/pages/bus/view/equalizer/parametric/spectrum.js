// Requirements
import { color, scaleLinear } from 'd3';
import {
    RTA_DB_MAXIMUM, RTA_DB_MINIMUM, SPECTRUM_LENGTH, TOP_MARGIN, X_AXIS_HEIGHT,
    X_MARGIN, Y_AXIS_LEFT_WIDTH, Y_AXIS_RIGHT_WIDTH,
} from './constants';


// Constants
const COLOR_STEPS = 256;

const INTERVAL_MINIMUM_MS = 16;

const INTERVAL_MAXIMUM_MS = 250;


// Internal
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;


const colorTableBuild = (colorScale) => {
    const table = new Uint8ClampedArray(COLOR_STEPS * 3);
    for (let i = 0; i < COLOR_STEPS; i += 1) {
        const db = RTA_DB_MINIMUM + ((RTA_DB_MAXIMUM - RTA_DB_MINIMUM) * i) / (COLOR_STEPS - 1);
        const { r, g, b } = color(colorScale(db)).rgb();
        table.set([r, g, b], i * 3);
    }
    return table;
};


const colorIndex = (db) => {
    const decimal = (db - RTA_DB_MINIMUM) / (RTA_DB_MAXIMUM - RTA_DB_MINIMUM);
    if (!Number.isFinite(decimal)) return 0;
    return Math.round(Math.max(0, Math.min(1, decimal)) * (COLOR_STEPS - 1));
};


// Exported
export const spectrumColorScale = () => {
    // Define percentages as fractions:
    const greenEnd = 0.5; // 50% → still green
    const yellowStart = 0.8; // 80% → yellow
    const redStart = 0.95; // 95% → red

    // Calculate thresholds dynamically:
    const greenEndValue = RTA_DB_MINIMUM + (RTA_DB_MAXIMUM - RTA_DB_MINIMUM) * greenEnd;
    const yellowStartValue = RTA_DB_MINIMUM + (RTA_DB_MAXIMUM - RTA_DB_MINIMUM) * yellowStart;
    const redStartValue = RTA_DB_MINIMUM + (RTA_DB_MAXIMUM - RTA_DB_MINIMUM) * redStart;

    const colorScale = scaleLinear()
        .domain([RTA_DB_MINIMUM, greenEndValue, yellowStartValue, redStartValue, RTA_DB_MAXIMUM])
        .range([
            '#30A46C', // Green 9
            '#30A46C', // Green 9
            '#FFE629', // Yellow 9
            '#E5484D', // Red 9
            '#E5484D', // Red 9
        ]);

    return colorScale;
};


// A canvas one row taller than the plot: each new row is painted in the hidden top row, then
// the canvas slides down by one row until the next one arrives.
export const createSpectrum = (chart, e) => {
    const { width, height } = chart;
    const plotWidth = width - (X_MARGIN + Y_AXIS_LEFT_WIDTH) - (X_MARGIN + Y_AXIS_RIGHT_WIDTH);
    const plotHeight = height - X_AXIS_HEIGHT - TOP_MARGIN;
    const ratio = window.devicePixelRatio || 1;
    const rowCss = plotHeight / SPECTRUM_LENGTH;
    const rowDevice = Math.max(1, Math.round(rowCss * ratio));

    const clip = document.createElement('div');
    clip.className = 'mmc-spectrum';
    Object.assign(clip.style, {
        position: 'absolute',
        left: `${X_MARGIN + Y_AXIS_LEFT_WIDTH}px`,
        top: `${TOP_MARGIN}px`,
        width: `${plotWidth}px`,
        height: `${plotHeight}px`,
        overflow: 'hidden',
        pointerEvents: 'none',
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(plotWidth * ratio));
    canvas.height = rowDevice * (SPECTRUM_LENGTH + 1);
    Object.assign(canvas.style, {
        position: 'absolute',
        left: 0,
        top: `${-rowCss}px`,
        width: `${plotWidth}px`,
        height: `${plotHeight + rowCss}px`,
        willChange: 'transform',
    });

    clip.appendChild(canvas);
    e.insertBefore(clip, e.firstChild);

    chart.spectrum = {
        canvas,
        context: canvas.getContext('2d'),
        row: document.createElement('canvas'),
        rowDevice,
        rowCss,
        plotWidth,
        colors: colorTableBuild(chart.colorScale),
        interval: 50,
        last: null,
        slide: null,
    };
};


export const addSpectrumRow = (chart, points) => {
    const s = chart.spectrum;
    if (!s || !points?.length) return;
    const {
        canvas, context, row, rowDevice, rowCss, plotWidth, colors,
    } = s;

    if (row.width !== points.length) {
        row.width = points.length;
        row.height = 1;
    }
    const rowContext = row.getContext('2d');
    const pixels = rowContext.createImageData(points.length, 1);
    points.forEach(([, db], i) => {
        const c = colorIndex(db) * 3;
        pixels.data.set([colors[c], colors[c + 1], colors[c + 2], 255], i * 4);
    });
    rowContext.putImageData(pixels, 0, 0);

    // Bands are evenly spaced in log frequency, so one stretched row lands each band in place
    const ratio = canvas.width / plotWidth;
    const left = (chart.xScale(points[0][0]) - chart.xScale.range()[0]) * ratio;
    const step = points.length > 1
        ? ((chart.xScale(points[points.length - 1][0]) - chart.xScale(points[0][0])) * ratio)
            / (points.length - 1)
        : canvas.width;

    context.drawImage(
        canvas, 0, 0, canvas.width, canvas.height - rowDevice,
        0, rowDevice, canvas.width, canvas.height - rowDevice
    );
    context.clearRect(0, 0, canvas.width, rowDevice);
    context.imageSmoothingEnabled = true;
    context.drawImage(
        row, 0, 0, points.length, 1, left, 0, step * points.length, rowDevice
    );

    const now = performance.now();
    if (s.last !== null) {
        const elapsed = Math.max(INTERVAL_MINIMUM_MS, Math.min(INTERVAL_MAXIMUM_MS, now - s.last));
        s.interval = (s.interval * 0.8) + (elapsed * 0.2);
    }
    s.last = now;

    if (s.slide) s.slide.cancel();
    if (prefersReducedMotion() || !canvas.animate) {
        canvas.style.transform = `translateY(${rowCss}px)`;
        return;
    }
    s.slide = canvas.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${rowCss}px)` }],
        { duration: s.interval, easing: 'linear', fill: 'forwards' });
};


export const clearSpectrum = (chart) => {
    const s = chart.spectrum;
    if (!s) return;
    if (s.slide) s.slide.cancel();
    s.slide = null;
    s.last = null;
    s.context.clearRect(0, 0, s.canvas.width, s.canvas.height);
};
