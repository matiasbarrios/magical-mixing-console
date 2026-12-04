// Requirements
import { Flex, Text } from '@radix-ui/themes';
import { useLayoutEffect, useRef, useState } from 'react';
import { useFxInsertMode } from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import ViewFx from './view/openFx';
import { FxFeed } from './view/feed';
import { useFxTypeName } from './view/type';


// Internal
const ModeLabel = ({ fxId, controlSize }) => {
    const { t } = useLanguage();
    const { has, value } = useFxInsertMode(fxId);

    if (!has) return null;

    return (
        <>
            <Text size={controlSize} color="gray">|</Text>
            <Text size={controlSize} color="gray" wrap="nowrap">
                { value ? t('Inserted in bus') : t('In effect bus') }
            </Text>
        </>
    );
};


const RowMeta = ({ fxId, controlSize, justify }) => {
    const { name: typeName } = useFxTypeName(fxId);

    return (
        <Flex align="center" justify={justify} gapX="2" gapY="1" wrap="wrap" minWidth="0">
            <FxFeed fxId={fxId} controlSize={controlSize} linkToFx insertOffText />
            {typeName && (
                <Text size={controlSize} color="gray" wrap="nowrap">
                    { typeName }
                </Text>
            )}
        </Flex>
    );
};


// Whether the second block has dropped under the first, because the row is too narrow for
// both side by side. Flex wrapping does not say so, so it is measured.
const useWrapped = () => {
    const rowRef = useRef(null);
    const firstRef = useRef(null);
    const secondRef = useRef(null);
    const [wrapped, setWrapped] = useState(false);

    useLayoutEffect(() => {
        const row = rowRef.current;
        if (!row || typeof ResizeObserver === 'undefined') return undefined;
        const measure = () => {
            const first = firstRef.current;
            const second = secondRef.current;
            if (!first || !second) return;
            setWrapped(second.offsetTop > first.offsetTop + (first.offsetHeight / 2));
        };
        const observer = new ResizeObserver(measure);
        observer.observe(row);
        measure();
        return () => observer.disconnect();
    }, []);

    return {
        rowRef, firstRef, secondRef, wrapped,
    };
};


// Exported
export default ({ fxId }) => {
    const { textSize: controlSize } = useUiSize();
    const {
        rowRef, firstRef, secondRef, wrapped,
    } = useWrapped();

    return (
        <Flex
            ref={rowRef}
            align="center"
            gapX="1"
            gapY="1"
            width="100%"
            wrap="wrap"
            minWidth="0"
        >
            <Flex ref={firstRef} flexShrink="0">
                <ViewFx fxId={fxId}>
                    <ModeLabel fxId={fxId} controlSize={controlSize} />
                </ViewFx>
            </Flex>
            <Flex
                ref={secondRef}
                flexGrow="1"
                justify={wrapped ? 'start' : 'end'}
                pl={wrapped ? '5' : '0'}
                minWidth="0"
            >
                <RowMeta fxId={fxId} controlSize={controlSize} justify={wrapped ? 'start' : 'end'} />
            </Flex>
        </Flex>
    );
};
