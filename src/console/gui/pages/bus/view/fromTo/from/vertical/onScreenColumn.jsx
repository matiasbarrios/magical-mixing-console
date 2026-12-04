// Requirements
import {
    createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import { Flex } from '@radix-ui/themes';
import { useOnScreen } from '../../../../../../helpers/onScreen';
import { focusRoamWithin } from '../../../../../../helpers/hotkeys/focusRoam';


// Variables
const OnScreenColumnsContext = createContext(null);


// Internal
const roamIdsOf = element => [...element.querySelectorAll('[data-focus-roam]')]
    .map(el => el.dataset.focusRoam);


// Exported
export const OnScreenColumnsScope = ({ children }) => {
    const reportsRef = useRef(new Map());
    const [roamIds, setRoamIds] = useState([]);

    const report = useCallback((id, ids) => {
        if (ids) reportsRef.current.set(id, ids);
        else reportsRef.current.delete(id);
        const next = [...new Set([...reportsRef.current.values()].flat())].sort();
        setRoamIds(prev => (prev.join() === next.join() ? prev : next));
    }, []);

    const value = useMemo(() => ({ report, roamIds }), [report, roamIds]);

    return (
        <OnScreenColumnsContext.Provider value={value}>
            {children}
        </OnScreenColumnsContext.Provider>
    );
};


// Kept once seen. The stand-ins let the focus hotkeys reach columns not mounted yet.
export const OnScreenColumn = ({ id, width, children }) => {
    const ref = useRef(null);
    const onScreen = useOnScreen(ref, false);
    const [seen, setSeen] = useState(false);
    const [pendingFocus, setPendingFocus] = useState(null);
    const { report, roamIds } = useContext(OnScreenColumnsContext);

    const mounted = seen || onScreen;

    useEffect(() => {
        if (onScreen) setSeen(true);
    }, [onScreen]);

    useLayoutEffect(() => {
        if (mounted) report(id, roamIdsOf(ref.current));
    });

    useEffect(() => () => report(id, null), [id, report]);

    useLayoutEffect(() => {
        if (!mounted || !pendingFocus) return;
        setPendingFocus(null);
        focusRoamWithin(ref.current, pendingFocus.roamId, pendingFocus.from);
    }, [mounted, pendingFocus]);

    const onFocus = useCallback((e) => {
        if (mounted) return;
        setPendingFocus({ roamId: e.target.dataset.focusRoam, from: e.relatedTarget });
        setSeen(true);
    }, [mounted]);

    return (
        <Flex
            ref={ref}
            flexShrink="0"
            width={width}
            minWidth={width}
            height="100%"
            onFocus={onFocus}
        >
            {mounted ? children : roamIds.map(roamId => (
                <span key={roamId} data-focus-roam={roamId} tabIndex={-1} />
            ))}
        </Flex>
    );
};
