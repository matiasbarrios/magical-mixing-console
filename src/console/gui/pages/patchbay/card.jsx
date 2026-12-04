// Requirements
import { useMemo } from 'react';
import { Box, Flex, Text } from '@radix-ui/themes';
import { useCard } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';


// Constants
// Which count of the card a direction is measured against. A Card Input is what comes
// back from the card, a Card Output is what the mixer sends to it.
const COUNT_OF = {
    in: 'inputs',
    out: 'outputs',
};


// Exported
// What to say about channels first to last of the card, one way, or null when there is
// nothing to say: no card concept, the mixer has not answered yet, or the card carries
// them all.
export const useCardNote = (direction, first, last = first) => {
    const { t } = useLanguage();
    const card = useCard();
    const { has, name } = card;
    const count = card[COUNT_OF[direction]];

    return useMemo(() => {
        if (!has || name === undefined || count === undefined) return null;
        if (name === '') return t('No expansion card in the slot');
        if (last <= count) return null;
        if (first <= count) return t('The expansion card carries only part of this run');
        if (first !== last) return t('The expansion card does not carry this run');
        return t('The expansion card does not carry this channel');
    }, [has, name, count, first, last, t]);
};


// How much of channels first to last of the card, one way, the card in the slot carries:
// 'all', 'part' or 'none', and undefined while the mixer has not said or there is no card
// concept. An empty slot carries none.
export const useCardCarries = (direction, first, last = first) => {
    const card = useCard();
    const { has, name } = card;
    const count = card[COUNT_OF[direction]];

    if (!has || name === undefined || count === undefined) return undefined;
    if (last <= count) return 'all';
    if (first <= count) return 'part';
    return 'none';
};


export const CardNote = ({ direction, first, last }) => {
    const note = useCardNote(direction, first, last);

    if (!note) return null;

    return (
        <Text size="1" color="gray" wrap="pretty">
            { note }
        </Text>
    );
};


export const useCardPresent = () => {
    const { has, name } = useCard();
    if (!has || name === undefined) return undefined;
    return name !== '';
};


// The mode is written the way the card names it, from the computer's side: 32 in / 8 out
// is thirty two Card Outputs and eight Card Inputs.
export const CardState = () => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const {
        has, name, inputs, outputs,
    } = useCard();

    if (!has || name === undefined) return null;

    if (!name) return <Text size={textSize} color="gray">{ t('Empty slot') }</Text>;

    const mode = inputs === undefined || outputs === undefined
        ? ''
        : ` · ${outputs} ${t('in')} / ${inputs} ${t('out')}`;

    return (
        <Flex align="center" gapX="2">
            <Text size={textSize} color="gray" wrap="nowrap">{ `${name}${mode}` }</Text>
            <Box
                width="6px"
                height="6px"
                style={{ borderRadius: '50%', background: 'var(--green-9)' }}
            />
        </Flex>
    );
};
