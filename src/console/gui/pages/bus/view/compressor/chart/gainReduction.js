// Requirements
import { line } from 'd3';
import { COLORS } from './constants';


// Internal
const getPoints = (chart, parameters) => {
    const { dbMinimum, dbMaximum } = chart;
    const { gainReduction, isOff } = parameters;

    if ([isOff, gainReduction].includes(undefined) || isOff) return [];

    return [
        [dbMinimum, dbMaximum],
        [dbMinimum, gainReduction],
    ];
};


// Exported
export const createGainReduction = (chart) => {
    const { gainReductionContainer, xScale, yScaleLeft } = chart;

    chart.gainReductionLine = line()
        .x(d => xScale(d[0]))
        .y(d => yScaleLeft(d[1]));

    chart.gainReductionPath = gainReductionContainer.append('path')
        .attr('id', 'compLineGainReduction')
        .attr('fill', 'none')
        .attr('stroke', COLORS.gainReduction)
        .attr('stroke-opacity', 0.8)
        .attr('stroke-width', 10);
};


export const drawGainReduction = (chart, parameters) => {
    chart.gainReductionPath.attr('d', chart.gainReductionLine(getPoints(chart, parameters)));
};
