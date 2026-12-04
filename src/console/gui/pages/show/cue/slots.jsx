// Requirements
import {
    createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import { ORDER_FIRST_MAXIMUM, orderParts } from './order';


// Variables
const Context = createContext(null);


// Exported
// Which slots hold a cue, reported by each row. Kept in a ref rather than in state: a
// hundred rows answering one after the other would redraw the list a hundred times.
export const CueSlotsProvider = ({ children }) => {
    const slots = useRef(new Map());
    const [full, setFull] = useState(false);

    const settle = useCallback(() => {
        const free = [...slots.current.values()].some(slot => slot.active === false);
        setFull(previous => (previous === !free ? previous : !free));
    }, []);

    const report = useCallback((cueId, active, order) => {
        slots.current.set(cueId, { active, order });
        settle();
    }, [settle]);

    const forget = useCallback((cueId) => {
        slots.current.delete(cueId);
        settle();
    }, [settle]);

    const firstFree = useCallback(() => {
        const free = [...slots.current.entries()]
            .filter(([, slot]) => slot.active === false)
            .map(([cueId]) => cueId)
            .sort((a, b) => a - b);
        return free.length ? free[0] : null;
    }, []);

    // Where a new cue goes by default: after everything there is. Starting every one of
    // them at 1 would have each new cue land on top of the first.
    const nextNumber = useCallback(() => {
        const firsts = [...slots.current.values()]
            .filter(slot => slot.active)
            .map(slot => orderParts(slot.order))
            .filter(Boolean)
            .map(parts => parts[0]);
        const last = firsts.length ? Math.max(...firsts) : 0;
        return [Math.min(last + 1, ORDER_FIRST_MAXIMUM), 0, 0];
    }, []);

    const value = useMemo(() => ({
        report, forget, firstFree, nextNumber, full,
    }), [report, forget, firstFree, nextNumber, full]);

    return (
        <Context.Provider value={value}>
            { children }
        </Context.Provider>
    );
};


export const useCueSlots = () => useContext(Context) ?? {};


export const useCueSlotReport = (cueId, active, order) => {
    const { report, forget } = useCueSlots();

    useEffect(() => {
        if (!report) return undefined;
        report(cueId, active === undefined ? undefined : !!active, order);
        return () => forget(cueId);
    }, [report, forget, cueId, active, order]);
};
