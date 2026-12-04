// Requirements
import { useLayoutEffect, useState } from 'react';
import { useResizeObserver } from '../../../base/resize';


// Constants
const SIDE_GAP_PX = 12;

const MAX_WIDTH_PX = 720;


// Exported
export const useHeaderCenterWidth = (containerRef, leftRef, rightRef) => {
    const { width: containerWidth } = useResizeObserver(containerRef);
    const { width: leftWidth } = useResizeObserver(leftRef);
    const { width: rightWidth } = useResizeObserver(rightRef);
    const [width, setWidth] = useState(0);

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const left = leftRef.current;
        const right = rightRef.current;
        const center = container.clientWidth / 2;
        const leftEnd = left ? left.offsetLeft + left.offsetWidth : 0;
        const rightStart = right ? right.offsetLeft : container.clientWidth;
        const free = 2 * (Math.min(center - leftEnd, rightStart - center) - SIDE_GAP_PX);

        const next = Math.max(0, Math.min(Math.floor(free), MAX_WIDTH_PX));
        setWidth(current => (current === next ? current : next));
    }, [containerRef, leftRef, rightRef, containerWidth, leftWidth, rightWidth]);

    return width;
};
