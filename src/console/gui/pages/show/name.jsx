// Requirements
import {
    useCallback, useEffect, useRef, useState,
} from 'react';
import { useShowName } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { NameEditRow } from '../../components/base/nameEditRow';


// Exported
export const useShowFinalName = () => {
    const { t } = useLanguage();
    const { has, value } = useShowName();

    return (!has || !value) ? t('Show', 'noun') : value;
};


export const NameEdit = ({ onEnter }) => {
    const { t } = useLanguage();
    const { has, value, set } = useShowName();
    const placeholder = useShowFinalName();
    const [editValue, setEditValue] = useState(undefined);
    const synced = useRef(false);

    useEffect(() => {
        if (value !== undefined && !synced.current) {
            setEditValue(value);
            synced.current = true;
        }
    }, [value]);

    const onSet = useCallback((name) => {
        setEditValue(name);
        set(name);
    }, [set]);

    if (!has || value === undefined || editValue === undefined) return null;

    return (
        <NameEditRow
            id="show-name"
            label={t('Name')}
            placeholder={placeholder}
            value={editValue}
            set={onSet}
            onEnter={onEnter}
        />
    );
};
