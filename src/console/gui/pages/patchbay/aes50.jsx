// Requirements
import { Box, Flex, Text } from '@radix-ui/themes';
import { useAes50 } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';


// Exported
export const useAes50Connected = (port) => {
    const { has, connected } = useAes50(port);
    return has ? connected : undefined;
};


export const Aes50State = ({ port }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { has, connected, name } = useAes50(port);

    if (!has || connected === undefined) return null;

    if (!connected) return <Text size={textSize} color="gray">{ t('Not connected') }</Text>;

    return (
        <Flex align="center" gapX="2">
            <Text size={textSize} color="gray">{ name }</Text>
            <Box
                width="6px"
                height="6px"
                style={{ borderRadius: '50%', background: 'var(--green-9)' }}
            />
        </Flex>
    );
};
