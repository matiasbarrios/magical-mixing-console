// Requirements
import { area, line } from 'd3';
import { COLORS, FREQUENCY_MAX, X_AXIS_HEIGHT } from './constants';


// Constants
const RISE_MS = 30;

const FALL_MS = 60;

const SETTLED_DB = 0.1;


// Internal
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;


const draw = (chart) => {
    const { rtaContainer, rtaCurrent } = chart;
    rtaContainer.select('#rta_line').attr('d', chart.rtaLine(rtaCurrent));
    rtaContainer.select('#rta_area').attr('d', chart.rtaArea(rtaCurrent));
};


// Each band rises fast and falls slowly toward the last value heard, the way an analyser does
const step = (chart, now) => {
    const elapsed = now - chart.rtaFrameLast;
    chart.rtaFrameLast = now;
    const rise = 1 - Math.exp(-elapsed / RISE_MS);
    const fall = 1 - Math.exp(-elapsed / FALL_MS);

    let settled = true;
    chart.rtaCurrent.forEach((band, i) => {
        const goal = chart.rtaTarget[i][1];
        const gap = goal - band[1];
        if (Math.abs(gap) < SETTLED_DB) {
            band[1] = goal;
            return;
        }
        settled = false;
        band[1] += gap * (gap > 0 ? rise : fall);
    });

    draw(chart);
    chart.rtaFrame = settled ? null : requestAnimationFrame(t => step(chart, t));
};


// Exported
export const createRTA = (chart) => {
    const {
        rtaContainer, height,
        xScale, yScaleRight, lineCurve,
    } = chart;

    const points = [];

    chart.rtaLine = line()
        .x(d => xScale(d[0]))
        .y(d => yScaleRight(d[1]))
        .curve(lineCurve);

    chart.rtaArea = area()
        .x(d => xScale(d[0]))
        .y0(height - X_AXIS_HEIGHT)
        .y1(d => yScaleRight(d[1]))
        .curve(lineCurve);

    rtaContainer.selectAll('#rta_line')
        .data([points])
        .enter()
        .append('path')
        .attr('id', 'rta_line')
        .attr('fill', 'none')
        .attr('stroke', COLORS.rtaLine)
        .attr('stroke-opacity', 0.3)
        .attr('stroke-width', 2)
        .attr('d', chart.rtaLine);

    const areaPath = rtaContainer.selectAll('#rta_area')
        .data([points])
        .enter()
        .append('path');
    areaPath.attr('id', 'rta_area')
        .attr('fill', COLORS.rtaLine)
        .attr('fill-opacity', 0.15)
        .attr('stroke-width', 0)
        .attr('d', chart.rtaArea);
};


export const updateRTA = (chart, points) => {
    const target = points.map(([frequency, db]) => [frequency, db]);
    if (target.length && target[target.length - 1][0] < FREQUENCY_MAX) {
        target.push([FREQUENCY_MAX, target[target.length - 1][1]]);
    }

    const sameBands = chart.rtaCurrent?.length === target.length
        && target.every(([frequency], i) => chart.rtaCurrent[i][0] === frequency);

    chart.rtaTarget = target;

    if (!target.length || !sameBands || prefersReducedMotion()) {
        if (chart.rtaFrame) cancelAnimationFrame(chart.rtaFrame);
        chart.rtaFrame = null;
        chart.rtaCurrent = target.map(([frequency, db]) => [frequency, db]);
        draw(chart);
        return;
    }

    if (chart.rtaFrame) return;
    chart.rtaFrameLast = performance.now();
    chart.rtaFrame = requestAnimationFrame(now => step(chart, now));
};
