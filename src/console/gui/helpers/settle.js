// Constants
const TIME_MS = 50;

const SETTLED = 0.1;


// Internal
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;


const step = (settle, now) => {
    const elapsed = now - settle.last;
    settle.last = now;
    const k = 1 - Math.exp(-elapsed / TIME_MS);

    let settled = true;
    Object.entries(settle.target).forEach(([name, goal]) => {
        const gap = goal - settle.current[name];
        if (Math.abs(gap) < SETTLED) {
            settle.current[name] = goal;
            return;
        }
        settled = false;
        settle.current[name] += gap * k;
    });

    settle.draw(settle.current);
    settle.frame = settled ? null : requestAnimationFrame(t => step(settle, t));
};


// Exported
export const createSettle = draw => ({
    draw, current: {}, target: {}, frame: null, last: 0,
});


export const settleStop = (settle) => {
    if (settle.frame) cancelAnimationFrame(settle.frame);
    settle.frame = null;
    settle.current = { ...settle.current, ...settle.target };
};


export const settleRedraw = (settle) => {
    settle.draw(settle.current);
};


export const settleTo = (settle, target) => {
    settle.target = { ...target };

    const jump = prefersReducedMotion() || Object.entries(target).some(([name, goal]) => (
        !Number.isFinite(goal) || !Number.isFinite(settle.current[name])));

    if (jump) {
        settleStop(settle);
        settle.current = { ...target };
        settleRedraw(settle);
        return;
    }

    if (settle.frame) return;
    settle.last = performance.now();
    settle.frame = requestAnimationFrame(now => step(settle, now));
};
