// Requirements
import { useMemo, useState } from 'react';
import { useSnippetHas, useSnippetOptions } from '@magical-mixing/mixers-react';
import ListStack from '../../components/layout/list/stack';
import { useLanguage } from '../../components/language';
import ListPageShell from '../../components/layout/list/shell';
import { useListHeaderTrail } from '../../components/layout/headerTrail/hooks/useHeaderTrail';
import TextFieldErasable from '../../components/base/textFieldErasable';
import { ListFilterBar, ListFilterTitle } from '../../components/layout/list/filterBar';
import { ListFilterScope, useListFilterVisibility } from '../../components/layout/list/filterEmpty';
import { useSnippetDefaultName, useSnippetFinalName } from './name';
import ListDeviceRow from './listDeviceRow';


// Internal
const Element = ({ snippetId, filterBy }) => {
    const name = useSnippetFinalName(snippetId);
    const identifier = useSnippetDefaultName(snippetId);

    const hide = useMemo(() => {
        const filterLower = filterBy.toLowerCase();
        return !name.toLowerCase().includes(filterLower)
            && !identifier.toLowerCase().includes(filterLower);
    }, [name, identifier, filterBy]);

    useListFilterVisibility(snippetId, hide);

    if (hide) return null;

    return <ListDeviceRow snippetId={snippetId} />;
};


const Elements = ({ filterBy }) => {
    const { options } = useSnippetOptions();

    return options.map(i => (
        <Element
            key={i.id}
            snippetId={i.id}
            filterBy={filterBy}
        />
    ));
};


const SnippetList = () => {
    const { t } = useLanguage();
    const [filterBy, setFilterBy] = useState('');

    return (
        <ListPageShell>
            <ListFilterBar>
                <ListFilterTitle>
                    <TextFieldErasable
                        variant="surface"
                        placeholder={t('Name')}
                        value={filterBy}
                        set={setFilterBy}
                        debounceTime={250}
                        width="100%"
                    />
                </ListFilterTitle>
            </ListFilterBar>
            <ListFilterScope filterBy={filterBy}>
                <ListStack>
                    <Elements filterBy={filterBy} />
                </ListStack>
            </ListFilterScope>
        </ListPageShell>
    );
};


const List = () => {
    const { t } = useLanguage();

    useListHeaderTrail(t('Snippets'));

    return <SnippetList />;
};


// Exported
export { SnippetList };


export default () => {
    const { has } = useSnippetHas();
    if (!has) return null;
    return <List />;
};
