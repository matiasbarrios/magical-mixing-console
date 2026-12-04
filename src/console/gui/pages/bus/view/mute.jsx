// Requirements
import { useCallback, useMemo } from 'react';
import { useBusMute, useBusMutedByGroup, useDevice } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../../components/language';
import { LetterIconButton } from '../../../components/base/letterIconButton';


// Exported
export default ({
    busId, dense = false, stopPropagation = false, focusRoam = 'mute',
}) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { has, value, toggle } = useBusMute(busId);
    const { value: mutedByGroup } = useBusMutedByGroup(busId);

    const blinking = !value && mutedByGroup;

    const color = useMemo(() => (value || blinking ? 'red' : 'gray'), [value, blinking]);

    const onClick = useCallback(() => {
        toggle();
    }, [toggle]);

    if (!has) return null;

    return (
        <LetterIconButton
            letter="M"
            color={color}
            disabled={disabled}
            onClick={onClick}
            aria-label={t('Muted')}
            aria-pressed={value}
            dense={dense}
            stopPropagation={stopPropagation}
            focusRoam={focusRoam}
            className={blinking ? 'mmc-muted-by-group' : undefined}
        />
    );
};
