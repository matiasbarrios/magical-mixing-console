// Requirements
import { line } from 'd3';
import { COLORS } from './constants';


// Internal
const getPoints = (chart, parameters) => {
    const { dbMinimum } = chart;
    const {
        key, gainReduction, makeupGain, isOff,
    } = parameters;

    if ([isOff, key, gainReduction, makeupGain].includes(undefined) || isOff) return [];

    const outputGain = key + gainReduction + makeupGain;
    return [
        [key, dbMinimum],
        [key, outputGain],
        [dbMinimum, outputGain],
    ];
};


// Exported
export const createKey = (chart) => {
    const { keyContainer, xScale, yScaleLeft } = chart;

    chart.keyLine = line()
        .x(d => xScale(d[0]))
        .y(d => yScaleLeft(d[1]));

    chart.keyPath = keyContainer.append('path')
        .attr('id', 'compLineKey')
        .attr('fill', 'none')
        .attr('stroke', COLORS.key)
        .attr('stroke-opacity', 0.8)
        .attr('stroke-width', 2);
};


export const drawKey = (chart, parameters) => {
    chart.keyPath.attr('d', chart.keyLine(getPoints(chart, parameters)));
};
