// Requirements
import {
    useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { useSnippetName, useSnippetOptions } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { NameEditRow } from '../../components/base/nameEditRow';


// Exported
export const useSnippetDefaultName = (snippetId) => {
    const { t } = useLanguage();
    const { get } = useSnippetOptions();
    const d = useMemo(() => get(snippetId), [get, snippetId]);
    return `${t('Snippet')} ${d?.number ?? ''}`.trim();
};


export const useSnippetFinalName = (snippetId) => {
    const { has, value } = useSnippetName(snippetId);
    const defaultName = useSnippetDefaultName(snippetId);

    return (!has || !value) ? defaultName : value;
};


export const NameEdit = ({ snippetId, onEnter }) => {
    const { t } = useLanguage();
    const { has, value, set } = useSnippetName(snippetId);
    const placeholder = useSnippetFinalName(snippetId);
    const [editValue, setEditValue] = useState(undefined);
    const synced = useRef(false);

    useEffect(() => {
        synced.current = false;
        setEditValue(undefined);
    }, [snippetId]);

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
            id="scene-name"
            label={t('Name')}
            placeholder={placeholder}
            value={editValue}
            set={onSet}
            onEnter={onEnter}
        />
    );
};
