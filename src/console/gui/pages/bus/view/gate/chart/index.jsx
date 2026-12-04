// Requirements
import { Box } from '@radix-ui/themes';
import {
    useCallback, useEffect, useMemo, useRef,
} from 'react';
import {
    useBusGateGainReduction, useBusGateKey, useBusGateMode,
    useBusGateOn, useBusGateRange, useBusGateThreshold, useDevice,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../../../components/language';
import {
    createSettle, settleRedraw, settleStop, settleTo,
} from '../../../../../helpers/settle';
import { createChart } from './chart';
import { createResult, updateResult } from './result';
import { createOrUpdateThreshold } from './threshold';
import { createGainReduction, drawGainReduction } from './gainReduction';
import { createKey, drawKey } from './key';
import { createCenter } from './center';


// Exported
export default ({ busId }) => {
    const { t } = useLanguage();

    const { disabled } = useDevice();

    const { has: onHas, value: on } = useBusGateOn(busId);

    const isOff = useMemo(() => onHas === true && on === false, [onHas, on]);

    const {
        has: gainReductionHas,
        value: gainReductionValue,
    } = useBusGateGainReduction(busId);

    const gainReduction = useMemo(() => (gainReductionHas ? gainReductionValue : 0),
        [gainReductionHas, gainReductionValue]);

    const {
        has: keyHas,
        value: keyValue,
    } = useBusGateKey(busId);

    const key = useMemo(() => (keyHas ? keyValue : 0), [keyHas, keyValue]);

    const {
        has: thresholdHas, value: threshold, set: thresholdSet, minimum, maximum,
    } = useBusGateThreshold(busId);

    const {
        has: modeHas, value: modeId, options: modeOptions,
    } = useBusGateMode(busId);

    const modeOption = useMemo(() => modeOptions.find(o => o.id === modeId),
        [modeOptions, modeId]);

    const mode = useMemo(() => (modeHas && modeOption
        ? modeOption.name : ''), [modeOption, modeHas]);

    const {
        has: rangeHas, value: rangeValue,
    } = useBusGateRange(busId);

    const range = useMemo(() => (rangeHas ? rangeValue : 0),
        [rangeHas, rangeValue]);

    const thresholdLabel = useMemo(() => t('Threshold', undefined, true), [t]);

    const boxRef = useRef(null);
    const chartRef = useRef({});
    const parametersRef = useRef({});
    const levelsRef = useRef(null);

    if (!levelsRef.current) {
        levelsRef.current = createSettle((levels) => {
            const chart = chartRef.current;
            if (!chart?.created) return;
            const parameters = { ...parametersRef.current, ...levels };
            drawGainReduction(chart, parameters);
            drawKey(chart, parameters);
        });
    }

    const onThresholdChanged = useCallback((v) => {
        updateResult(chartRef.current, parametersRef.current);
        createOrUpdateThreshold(chartRef.current, parametersRef
            .current, onThresholdChanged, thresholdLabel);
        thresholdSet(v);
    }, [thresholdSet, thresholdLabel]);

    const createRefs = useCallback(() => {
        if (!boxRef.current) return;
        chartRef.current = createChart(boxRef.current, minimum, maximum);
        createCenter(chartRef.current);
        createResult(chartRef.current, parametersRef.current);
        createGainReduction(chartRef.current);
        createKey(chartRef.current);
        settleRedraw(levelsRef.current);
        createOrUpdateThreshold(chartRef.current, parametersRef
            .current, onThresholdChanged, thresholdLabel);
    }, [minimum, maximum, onThresholdChanged, thresholdLabel]);

    useEffect(() => {
        createRefs();
        return () => {
            settleStop(levelsRef.current);
            chartRef.current = null;
        };
    }, [busId, createRefs]);

    // The box resizes without the window, e.g. when the controls move below.
    useEffect(() => {
        const element = boxRef.current;
        if (!element) return undefined;
        const observer = new ResizeObserver(() => createRefs());
        observer.observe(element);
        return () => observer.disconnect();
    }, [createRefs, thresholdHas]);

    useEffect(() => {
        if (!chartRef.current?.created) return;
        parametersRef.current.mode = mode;
        parametersRef.current.range = range;
        updateResult(chartRef.current, parametersRef.current);
    }, [mode, range]);

    useEffect(() => {
        if (!chartRef.current?.created) return;
        parametersRef.current.disabled = disabled;
        parametersRef.current.threshold = threshold;
        updateResult(chartRef.current, parametersRef.current);
        createOrUpdateThreshold(chartRef.current, parametersRef
            .current, onThresholdChanged, thresholdLabel);
    }, [threshold, onThresholdChanged, thresholdLabel, disabled]);

    useEffect(() => {
        if (!chartRef.current?.created) return;
        parametersRef.current.isOff = isOff;
        settleTo(levelsRef.current, { gainReduction, key });
    }, [gainReduction, key, isOff]);

    if (!thresholdHas) return null;

    return (
        <Box minWidth="100%" maxWidth="100%" height="100%" ref={boxRef} />
    );
};
