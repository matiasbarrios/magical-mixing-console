// Requirements
import { useCallback } from 'react';
import { useDevice } from '@magical-mixing/mixers-react';
import logo from '../../../static/logo.svg';
import { resetFocusForHotkeys } from '../../../helpers/hotkeys/guards';
import { useNavigateHome } from './useNavigateHome';
import { LoadingRing, useLoadingRing } from './loadingRing';


// Constants
const logoStyle = {
    width: '32px',
    height: '32px',
};

const logoButtonStyle = {
    ...logoStyle,
    position: 'relative',
};


// Internal
// Apart from Logo: it redraws every percent while a screen fills.
const LogoRing = () => {
    const { isLoading } = useDevice();
    const { episode, percent } = useLoadingRing(isLoading);

    return (
        <span className={isLoading ? 'mmc-logo-ring mmc-logo-ring-visible' : 'mmc-logo-ring'}>
            <LoadingRing size={14} radius={5} episode={episode} percent={percent} />
        </span>
    );
};


// Exported
// The icon doubles as the sign that values are still coming in. See loading.css.
export const Logo = () => {
    const navigateHome = useNavigateHome();
    const { isLoading } = useDevice();

    const onClick = useCallback(() => {
        navigateHome();
        requestAnimationFrame(resetFocusForHotkeys);
    }, [navigateHome]);

    return (
        <div role="button" tabIndex="0" onClick={onClick} style={logoButtonStyle}>
            <img
                src={logo}
                alt="Logo"
                style={logoStyle}
                className={isLoading ? 'mmc-logo-loading' : undefined}
            />
            <LogoRing />
        </div>
    );
};
