// Requirements
import { useCallback, useMemo } from 'react';
import { Flex, Text } from '@radix-ui/themes';
import {
    useDevice, useTalkbackDim, useTalkbackLatch, useTalkbackLevel,
} from '@magical-mixing/mixers-react';
import { useLanguage } from '../../components/language';
import { useUiSize } from '../../components/theme';
import { useTalkbackPress } from '../../components/talkbackPress';
import { ActiveToggleButton } from '../../components/base/activeToggleButton';
import {
    Label, LabelControlTable, LABEL_CONTROL_CLASS, LABEL_WIDTH,
} from '../../components/base/labelControlTable';
import { MeterSlider } from '../../components/base/meterSlider';
import { decimalToMinus90To10, minus90To10ToDecimal } from '../../helpers/values';
import Destinations from './destinations';


// Internal
const Row = ({ label, children }) => (
    <LabelControlTable.Row>
        <LabelControlTable.Cell width={LABEL_WIDTH}>
            <Label wrap="pretty">
                { label }
            </Label>
        </LabelControlTable.Cell>
        <LabelControlTable.Cell>
            <Flex align="center" justify="end" width="100%" minWidth="0">
                { children }
            </Flex>
        </LabelControlTable.Cell>
    </LabelControlTable.Row>
);


const SwitchRow = ({ label, has, value, toggle }) => {
    const onClick = useCallback(() => toggle(), [toggle]);
    if (!has) return null;
    return (
        <Row label={label}>
            <ActiveToggleButton active={!!value} onClick={onClick} labels="onOff" />
        </Row>
    );
};


const Level = ({ talkbackId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const {
        has, value, set, minimum, maximum,
    } = useTalkbackLevel(talkbackId);

    const doReset = useCallback(() => { set(0); }, [set]);

    if (!has) return null;

    return (
        <Row label={t('Level')}>
            <MeterSlider
                value={value}
                set={set}
                minimum={minimum}
                maximum={maximum}
                valueToDecimal={minus90To10ToDecimal}
                decimalToValue={decimalToMinus90To10}
                onResetValueClicked={doReset}
                ariaLabel={t('Level')}
                disabled={disabled}
                valueShowAlways
            />
        </Row>
    );
};


// Exported
export default ({ talkbackId, name }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const { disabled } = useDevice();

    const on = useTalkbackPress(talkbackId);
    const latch = useTalkbackLatch(talkbackId);
    const dim = useTalkbackDim(talkbackId);

    const title = useMemo(() => `${t('Talkback')} ${name}`, [t, name]);

    return (
        <Flex direction="column" gapY="3" width="100%" minWidth="0">
            <Flex align="center" justify="between" gapX="2" width="100%">
                <Text size={textSize} weight="medium">
                    { title }
                </Text>
                {on.has && (
                    <ActiveToggleButton
                        active={!!on.value}
                        disabled={disabled}
                        labels="onOff"
                        {...on.handlers}
                    />
                )}
            </Flex>
            <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
                <Level talkbackId={talkbackId} />
                <SwitchRow label={t('Latch')} {...latch} />
                <SwitchRow label={t('Dim the monitor while talking')} {...dim} />
                <Row label={t('Destinations')}>
                    <Destinations talkbackId={talkbackId} />
                </Row>
            </LabelControlTable.List>
        </Flex>
    );
};
