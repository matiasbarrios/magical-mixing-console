// Requirements
import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '@radix-ui/themes';
import { useDevice } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../components/language';
import { useUiSize } from '../../../components/theme';
import { useDeviceSettings } from '../../../components/global/settings';
import { useInputNameTranslated } from './name';


// Constants
// Where the Input view keeps its open tab, so a link can send somebody to a given one
const INPUT_VIEW_TAB_KEY = 'input-view-tab';


// Exported
const ViewInput = ({ inputId, mx = '1.5', tab }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const { name } = useInputNameTranslated(inputId);
    const navigate = useNavigate();
    const [, setTab] = useDeviceSettings(INPUT_VIEW_TAB_KEY, 'buses');

    const onViewClick = useCallback((e) => {
        e.stopPropagation();
        if (tab) setTab(tab);
        navigate(`/input/${inputId}`);
    }, [navigate, inputId, tab, setTab]);

    if (!name) return null;

    return (
        <Button
            size={textSize}
            variant="ghost"
            color="gray"
            disabled={disabled}
            onClick={onViewClick}
            aria-label={t('View input')}
            className="mmc-btn-nowrap"
            mx={mx}
        >
            { name }
        </Button>
    );
};


export { INPUT_VIEW_TAB_KEY };


export default ViewInput;
