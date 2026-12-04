// Requirements
import { DropdownMenu } from '@radix-ui/themes';
import { useNavigate } from 'react-router';
import {
    useAutomixHas, useAutomixOptions, useDevice, useFxHas, useFxOptions,
    useTalkbackHas,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../language';
import { useFxNameTranslated } from '../../../../pages/fx/view/name';


// Internal
const FxName = ({ fx }) => {
    const { disabled } = useDevice();
    const navigate = useNavigate();
    const { name } = useFxNameTranslated(fx.id);
    return (
        <DropdownMenu.Item onSelect={() => navigate(`/fx/${fx.id}`)} disabled={disabled}>
            { name }
        </DropdownMenu.Item>
    );
};

const Fxs = () => {
    const { disabled } = useDevice();
    const navigate = useNavigate();
    const { t } = useLanguage();
    const { has } = useFxHas();
    const { options } = useFxOptions();

    if (!has) return null;

    if (!options.length) return null;
    if (options.length === 1) return <FxName fx={options[0]} />;

    return (
        <DropdownMenu.Item onSelect={() => navigate('/fx/list')} disabled={disabled}>
            { t('FXs') }
        </DropdownMenu.Item>
    );
};


const Talkback = () => {
    const { disabled } = useDevice();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const { has } = useTalkbackHas();

    if (!has) return null;

    return (
        <DropdownMenu.Item onSelect={() => navigate('/talkback')} disabled={disabled}>
            { t('Talkback') }
        </DropdownMenu.Item>
    );
};


const AutomixName = ({ automix }) => {
    const { disabled } = useDevice();
    const navigate = useNavigate();
    return (
        <DropdownMenu.Item onSelect={() => navigate(`/automix/${automix.id}`)} disabled={disabled}>
            { automix.name }
        </DropdownMenu.Item>
    );
};


const Automix = () => {
    const { disabled } = useDevice();
    const navigate = useNavigate();
    const { t } = useLanguage();
    const { has } = useAutomixHas();
    const { options } = useAutomixOptions();

    if (!has) return null;
    if (!options.length) return null;

    if (options.length === 1) return <AutomixName automix={options[0]} />;
    return (
        <DropdownMenu.Item onSelect={() => navigate('/automix/list')} disabled={disabled}>
            { t('Automix') }
        </DropdownMenu.Item>
    );
};


// Exported
export default () => {
    const { has: hasAutomix } = useAutomixHas();
    const { has: hasFx } = useFxHas();
    const { has: hasTalkback } = useTalkbackHas();
    if (!hasAutomix && !hasFx && !hasTalkback) return null;
    return (
        <>
            <Fxs />
            <Talkback />
            <Automix />
        </>
    );
};
