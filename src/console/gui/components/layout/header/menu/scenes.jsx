// Requirements
import { useNavigate } from 'react-router';
import { DropdownMenu } from '@radix-ui/themes';
import {
    useDevice, useSceneHas, useShowHas, useSnippetHas,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../language';


// Internal
const Show = () => {
    const { disabled } = useDevice();
    const navigate = useNavigate();
    const { t } = useLanguage();

    return (
        <DropdownMenu.Item onSelect={() => navigate('/show')} disabled={disabled}>
            { t('Show', 'noun') }
        </DropdownMenu.Item>
    );
};


const Snippets = () => {
    const { disabled } = useDevice();
    const navigate = useNavigate();
    const { t } = useLanguage();
    const { has } = useSnippetHas();

    if (!has) return null;

    return (
        <DropdownMenu.Item onSelect={() => navigate('/snippet/list')} disabled={disabled}>
            { t('Snippets') }
        </DropdownMenu.Item>
    );
};


const Scenes = () => {
    const { disabled } = useDevice();
    const navigate = useNavigate();
    const { t } = useLanguage();
    const { has } = useSceneHas();

    return (
        <>
            <DropdownMenu.Item
                onSelect={() => navigate(has ? '/scene/list/device' : '/scene/list/app')}
                disabled={disabled}
            >
                { t('Scenes') }
            </DropdownMenu.Item>
            <Snippets />
        </>
    );
};


// Exported
export default () => {
    const { has: showHas } = useShowHas();

    if (showHas) return <Show />;

    return <Scenes />;
};
