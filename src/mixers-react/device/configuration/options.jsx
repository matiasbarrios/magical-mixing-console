// Requirements
import { useContext, useMemo } from 'react';
import { DeviceContext } from '..';
import { useHasGetSet } from '../../helpers/hasGetSet';


// Exported
export const useConfigurationOptions = () => {
    const { features: { configuration: { categories, options } } } = useContext(DeviceContext);

    return { categories, options };
};


export const useConfigurationOption = (optionId) => {
    const { features: { configuration } } = useContext(DeviceContext);

    const { options: configurationOptions } = useConfigurationOptions();
    const o = useMemo(() => configurationOptions
        .find(c => c.optionId === optionId), [configurationOptions, optionId]);
    const option = useMemo(() => configuration[o.categoryId][o
        .categoryOptionId], [o, configuration]);

    const [has, value, set] = useHasGetSet(option);

    const name = useMemo(() => option?.name, [option]);
    const type = useMemo(() => option?.type, [option]);
    const minLength = useMemo(() => option?.minLength, [option]);
    const maxLength = useMemo(() => option?.maxLength, [option]);
    const minimum = useMemo(() => option?.minimum, [option]);
    const maximum = useMemo(() => option?.maximum, [option]);
    const step = useMemo(() => option?.step, [option]);
    const unit = useMemo(() => option?.unit, [option]);
    const options = useMemo(() => option?.options, [option]);
    const hideIf = useMemo(() => option?.hideIf, [option]);
    const isValid = useMemo(() => option?.isValid, [option]);

    return {
        has, value, set, name, type, minLength, maxLength, minimum, maximum, step, unit, options,
        hideIf, isValid,
    };
};
