// Requirements
import {
    useCallback, useEffect, useMemo, useRef,
} from 'react';
import { useTalkbackLatch, useTalkbackOn } from '@magical-mixing/mixers-react';
import { useAppActive } from './global/appActive';


// Constants
const PRESS_KEYS = [' ', 'Enter'];

const MOMENTARY_STYLE = { touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' };


// Exported
// The desk's latch only shapes its own buttons: a talk switch set over OSC stays where it
// was set. Without latch, letting go has to be sent from here.
export const useTalkbackPress = (talkbackId) => {
    const { has, value, set, toggle } = useTalkbackOn(talkbackId);
    const { value: latch } = useTalkbackLatch(talkbackId);
    const { active } = useAppActive();

    const momentary = latch !== true;
    const holdingRef = useRef(false);
    const setRef = useRef(set);
    setRef.current = set;

    const press = useCallback(() => {
        holdingRef.current = true;
        setRef.current(true);
    }, []);

    const release = useCallback(() => {
        if (!holdingRef.current) return;
        holdingRef.current = false;
        setRef.current(false);
    }, []);

    useEffect(() => release, [release]);

    useEffect(() => {
        if (active === false) release();
    }, [active, release]);

    useEffect(() => {
        if (!momentary) release();
    }, [momentary, release]);

    const handlers = useMemo(() => {
        if (!momentary) return { onClick: () => toggle() };

        return {
            style: MOMENTARY_STYLE,
            onPointerDown: (e) => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                press();
            },
            onPointerUp: release,
            onPointerCancel: release,
            onLostPointerCapture: release,
            onKeyDown: (e) => {
                if (e.repeat || !PRESS_KEYS.includes(e.key)) return;
                e.preventDefault();
                press();
            },
            onKeyUp: (e) => {
                if (PRESS_KEYS.includes(e.key)) release();
            },
            onBlur: release,
            onContextMenu: e => e.preventDefault(),
        };
    }, [momentary, toggle, press, release]);

    return { has, value, handlers };
};
