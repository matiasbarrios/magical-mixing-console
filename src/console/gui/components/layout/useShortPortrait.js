// Requirements
import { isShortPortrait, useScreen } from '../base/screen';
import { headerTabsRowHeightPx, useHeaderTabsRow } from './headerTrail';


// Exported
export const useShortPortrait = () => {
    const screen = useScreen();
    const { rowShown } = useHeaderTabsRow();

    return isShortPortrait(screen, rowShown ? headerTabsRowHeightPx : 0);
};
