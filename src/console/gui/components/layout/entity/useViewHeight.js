// Requirements
import { useMemo } from 'react';
import { headerHeight } from '../header';
import { headerTabsRowHeight, useHeaderTabsRow } from '../headerTrail';
import { useFooter, useFooterHeight } from '../footer';
import { layoutPaddingYPx } from '../contentPadding';


export const entityViewShellStyle = viewHeight => ({
    height: viewHeight,
    minWidth: 0,
    width: '100%',
    boxSizing: 'border-box',
});


// Exported
export const useEntityViewHeight = (layoutPaddingY = layoutPaddingYPx) => {
    const { rendered: footerRendered } = useFooter();
    const footerHeight = useFooterHeight();
    const { rowShown: tabsRowShown } = useHeaderTabsRow();

    return useMemo(() => (
        `calc(var(--mmc-viewport-height) - ${headerHeight}${tabsRowShown ? ` - ${headerTabsRowHeight}` : ''}`
        + `${footerRendered ? ` - ${footerHeight}` : ''} - ${layoutPaddingY})`
    ), [tabsRowShown, footerRendered, footerHeight, layoutPaddingY]);
};
