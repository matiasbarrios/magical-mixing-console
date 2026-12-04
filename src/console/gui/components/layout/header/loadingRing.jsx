// Requirements
import { useState } from 'react';
import { useDeviceLoadingPercent } from '@magical-mixing/mixers-react';


// Exported
// A new episode remounts the arc, so it starts from its own value instead of sweeping back
// from where the last one ended. Frozen while fading out: the device resets the percentage
// as soon as it goes quiet.
export const useLoadingRing = (shown) => {
    const percent = useDeviceLoadingPercent();
    const [episode, setEpisode] = useState(0);
    const [wasShown, setWasShown] = useState(shown);
    const [lastPercent, setLastPercent] = useState(percent);

    if (shown !== wasShown) {
        setWasShown(shown);
        if (shown) setEpisode(e => e + 1);
    }
    if (shown && percent !== lastPercent) setLastPercent(percent);

    return { episode, percent: shown ? percent : lastPercent };
};


export const LoadingRing = ({
    size, radius, episode, percent,
}) => {
    const center = size / 2;
    const length = 2 * Math.PI * radius;

    // SVG draws a circle from three o'clock; a quarter turn back starts the arc at twelve.
    const transform = `rotate(-90 ${center} ${center})`;

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
            <circle className="mmc-loading-ring-track" cx={center} cy={center} r={radius} />
            <circle
                key={episode}
                className="mmc-loading-ring-arc"
                cx={center}
                cy={center}
                r={radius}
                transform={transform}
                strokeDasharray={length}
                strokeDashoffset={length * (1 - percent / 100)}
            />
        </svg>
    );
};
