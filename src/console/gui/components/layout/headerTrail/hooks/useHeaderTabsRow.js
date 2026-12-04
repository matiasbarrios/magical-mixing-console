// Requirements
import { useContext } from 'react';
import { useDevice } from '@magical-mixing/mixers-react';
import { useScreen } from '../../../base/screen';
import { useUiSize } from '../../../theme';
import { HeaderTrailContext } from '../context';


// Constants
const ROW_BELOW_WIDTH = {
    '1': 640,
    '2': 720,
};


// Exported
export const headerTabsRowHeightPx = 40;

export const headerTabsRowHeight = `${headerTabsRowHeightPx}px`;


export const useHeaderTabsRow = () => {
    const { disabled } = useDevice();
    const { width } = useScreen();
    const { textSize } = useUiSize();
    const { headerTrail } = useContext(HeaderTrailContext);

    const rowMode = width < (ROW_BELOW_WIDTH[textSize] ?? ROW_BELOW_WIDTH[1]);

    return {
        rowMode,
        rowShown: rowMode && !disabled && !!headerTrail?.center,
    };
};
