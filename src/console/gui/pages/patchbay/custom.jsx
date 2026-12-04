// Requirements
import {
    createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { usePatchbaySource } from '@magical-mixing/mixers-react';


// Variables
// The Custom points that the runs on screen are set to, by the run that leans on them
const Context = createContext({ leanedOn: new Set(), report: () => {} });


// Exported
export const CustomLeanedOn = ({ children }) => {
    const [byPoint, setByPoint] = useState({});

    const report = useCallback((pointId, pointIds) => setByPoint((b) => {
        if (!pointIds?.length && !b[pointId]) return b;
        return { ...b, [pointId]: pointIds?.length ? pointIds : undefined };
    }), []);

    const leanedOn = useMemo(() => new Set(Object.values(byPoint).filter(Boolean).flat()),
        [byPoint]);

    const state = useMemo(() => ({ leanedOn, report }), [leanedOn, report]);

    return <Context.Provider value={state}>{ children }</Context.Provider>;
};


export const useReportCustom = (pointId) => {
    const { report } = useContext(Context);
    const { value, get } = usePatchbaySource(pointId);
    const pointIds = useMemo(() => get(value)?.pointIds, [get, value]);

    useEffect(() => { report(pointId, pointIds); }, [report, pointId, pointIds]);

    useEffect(() => () => report(pointId, undefined), [report, pointId]);
};


export const useCustomLeanedOn = () => useContext(Context).leanedOn;
