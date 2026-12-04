// Requirements
import { isMobile, platformGet } from '../platform';


// Exported
export const openExternalUrl = async (url) => {
    const openExternal = !isMobile && platformGet()?.openExternal;
    if (openExternal) {
        await openExternal(url);
        return;
    }

    if (isMobile) {
        await platformGet().openBrowserUrl(url);
        return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
};
