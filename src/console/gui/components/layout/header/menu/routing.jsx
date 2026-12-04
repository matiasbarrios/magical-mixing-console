// Requirements
import { DropdownMenu } from '@radix-ui/themes';
import { useNavigate } from 'react-router';
import {
    useDevice, useInputOptions, useOutputOptions, usePatchbayHas,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../language';
import { useInputNameTranslated } from '../../../../pages/input/view/name';
import { useOutputNameTranslated } from '../../../../pages/output/view/name';


// Internal
const InputName = ({ input }) => {
    const { disabled } = useDevice();
    const navigate = useNavigate();
    const { name } = useInputNameTranslated(input.id);
    return (
        <DropdownMenu.Item onSelect={() => navigate(`/input/${input.id}`)} disabled={disabled}>
            { name }
        </DropdownMenu.Item>
    );
};


const Inputs = () => {
    const { disabled } = useDevice();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const { options } = useInputOptions();

    if (!options.length) return null;

    if (options.length === 1) return <InputName input={options[0]} />;

    return (
        <DropdownMenu.Item onSelect={() => navigate('/input/list')} disabled={disabled}>
            { t('Inputs') }
        </DropdownMenu.Item>
    );
};


const OutputName = ({ output }) => {
    const { disabled } = useDevice();
    const navigate = useNavigate();
    const { name } = useOutputNameTranslated(output.id);
    return (
        <DropdownMenu.Item onSelect={() => navigate('/output/list')} disabled={disabled}>
            { name }
        </DropdownMenu.Item>
    );
};


const Outputs = () => {
    const { disabled } = useDevice();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const { options } = useOutputOptions();

    if (!options.length) return null;

    if (options.length === 1) return <OutputName output={options[0]} />;

    return (
        <DropdownMenu.Item onSelect={() => navigate('/output/list')} disabled={disabled}>
            { t('Outputs') }
        </DropdownMenu.Item>
    );
};


const Patchbay = () => {
    const { disabled } = useDevice();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const { has } = usePatchbayHas();

    if (!has) return null;

    return (
        <DropdownMenu.Item onSelect={() => navigate('/patchbay')} disabled={disabled}>
            { t('Patchbay') }
        </DropdownMenu.Item>
    );
};


// Exported
export default () => (
    <>
        <Patchbay />
        <Inputs />
        <Outputs />
    </>
);
