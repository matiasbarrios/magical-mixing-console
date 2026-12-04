// Requirements
import { useEffect, useState } from 'react';


// Variables
let observer = null;

const listeners = new Map();


// Internal
const observerGet = () => {
    if (observer || typeof IntersectionObserver === 'undefined') return observer;
    observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            const listener = listeners.get(entry.target);
            if (listener) listener(entry.isIntersecting);
        });
    });
    return observer;
};


// Exported
// Starts as on screen by default, so nothing flickers before the first answer
export const useOnScreen = (ref, initial = true) => {
    const [onScreen, setOnScreen] = useState(() => initial || typeof IntersectionObserver === 'undefined');

    useEffect(() => {
        const element = ref.current;
        const o = observerGet();
        if (!element || !o) return undefined;
        listeners.set(element, setOnScreen);
        o.observe(element);
        return () => {
            o.unobserve(element);
            listeners.delete(element);
        };
    }, [ref]);

    return onScreen;
};
