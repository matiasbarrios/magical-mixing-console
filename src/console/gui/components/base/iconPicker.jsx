// Requirements
import { useCallback, useMemo, useState } from 'react';
import {
    Button, Dialog, Flex, Grid, Text,
} from '@radix-ui/themes';
import { useDevice } from '@magical-mixing/mixers-react';
import { useLanguage } from '../language';
import { Icon } from '../fallback';
import { useUiSize } from '../theme';
import { ICON_STYLE } from '../../helpers/values';
import ConditionalScrollY from './conditionalScrollY';
import DialogHeader from './dialogHeader';
import TextFieldErasable from './textFieldErasable';


// Constants
const dialogStyle = {
    display: 'flex',
    flexDirection: 'column',
    height: 'min(85dvh, 640px)',
    overflow: 'hidden',
};

const TILE_STYLE = {
    width: '100%',
    height: 'auto',
    minWidth: 0,
    aspectRatio: '1',
    overflow: 'hidden',
    flexDirection: 'column',
    gap: 'var(--space-2)',
    padding: 'var(--space-2)',
    whiteSpace: 'normal',
};

const TILE_NAME_STYLE = {
    display: '-webkit-box',
    WebkitBoxOrient: 'vertical',
    WebkitLineClamp: 2,
    overflow: 'hidden',
    textAlign: 'center',
    overflowWrap: 'anywhere',
};


// Internal
const IconTile = ({
    option, name, selected, onSelect,
}) => {
    const { iconSize } = useUiSize();
    const { disabled } = useDevice();
    const size = Number(iconSize) * 2;

    return (
        <Button
            variant={selected ? 'solid' : 'soft'}
            color="gray"
            disabled={disabled}
            onClick={() => onSelect(option.id)}
            style={TILE_STYLE}
        >
            <Flex align="center" justify="center" width={`${size}px`} height={`${size}px`} flexShrink="0">
                {option.id !== 'none' && <Icon id={option.id} width={size} height={size} />}
            </Flex>
            <Text size="1" style={TILE_NAME_STYLE}>{ name }</Text>
        </Button>
    );
};


// Exported
export const useSortedIconOptions = (options) => {
    const { t } = useLanguage();
    return useMemo(() => {
        const list = options ?? [];
        const none = list.find(o => o.id === 'none');
        const res = list.filter(o => o.id !== 'none');
        res.sort((a, b) => t(a.name).localeCompare(t(b.name)));
        if (none) res.unshift(none);
        return res;
    }, [options, t]);
};


export const useIconName = () => {
    const { t } = useLanguage();
    return useCallback(o => t(o.name), [t]);
};


export const IconButtonLabel = ({ id, name, size = '2' }) => (
    <Flex align="center" gapX="2">
        {id !== 'none' && <Icon id={id} style={ICON_STYLE} />}
        <Text size={size} wrap="nowrap">{ name }</Text>
    </Flex>
);


export const IconPickerDialog = ({
    open, onOpenChange, options, selectValue, onSelect,
}) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const iconName = useIconName();
    const [filterBy, setFilterBy] = useState('');

    const filtered = useMemo(() => {
        const filterLower = filterBy.trim().toLowerCase();
        if (!filterLower) return options;
        return options.filter(o => iconName(o).toLowerCase().includes(filterLower));
    }, [options, filterBy, iconName]);

    const onOpenChangeAndReset = useCallback((v) => {
        if (!v) setFilterBy('');
        onOpenChange(v);
    }, [onOpenChange]);

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChangeAndReset}>
            <Dialog.Content aria-describedby={undefined} maxWidth="440px" style={dialogStyle}>
                <DialogHeader mb="3">
                    { t('Icon') }
                </DialogHeader>
                <Flex mb="3">
                    <TextFieldErasable
                        variant="surface"
                        placeholder={t('Name')}
                        value={filterBy}
                        set={setFilterBy}
                        debounceTime={150}
                        width="100%"
                    />
                </Flex>
                <ConditionalScrollY gapY="0" pb="0">
                    {filtered.length === 0 ? (
                        <Text size={textSize} color="gray" align="center">
                            { t('No results') }
                        </Text>
                    ) : (
                        <Grid columns="repeat(4, minmax(0, 1fr))" gap="2">
                            {filtered.map(o => (
                                <IconTile
                                    key={o.id}
                                    option={o}
                                    name={iconName(o)}
                                    selected={selectValue === o.id}
                                    onSelect={onSelect}
                                />
                            ))}
                        </Grid>
                    )}
                </ConditionalScrollY>
            </Dialog.Content>
        </Dialog.Root>
    );
};
