// Requirements
import { Flex, IconButton } from '@radix-ui/themes';
import {
    useDevice, useOutputOptions, useOutputPolarity, useOutputReset,
} from '@magical-mixing/mixers-react';
import { RESET_ROAM_ID, focusRoamAttrs } from '../../../helpers/hotkeys/focusRoam';
import ResetIcon from '../../../components/base/resetIcon';
import { useLanguage } from '../../../components/language';
import { useUiSize } from '../../../components/theme';
import { Alert } from '../../../components/base/alert';
import {
    Label, LabelControlTable, LABEL_CONTROL_CLASS, LABEL_WIDTH,
} from '../../../components/base/labelControlTable';
import { CardNote } from '../../patchbay/card';
import { OutputArriving } from '../../patchbay/chain';
import { SourceViewSelect } from './source';
import { TapViewSelect } from './tap';
import { PolarityToggle } from './polarity';


// Internal
const SourceRow = ({ outputId }) => {
    const { t } = useLanguage();

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('Source') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <SourceViewSelect outputId={outputId} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


const FedRow = ({ outputId }) => {
    const { t } = useLanguage();

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('Source') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" gapX="2" width="100%" minWidth="0" wrap="wrap">
                    <OutputArriving outputId={outputId} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


const TapRow = ({ outputId }) => {
    const { t } = useLanguage();

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('Tap') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <TapViewSelect outputId={outputId} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


const PolarityRow = ({ outputId }) => {
    const { t } = useLanguage();
    const polarity = useOutputPolarity(outputId);

    if (!polarity.has) return null;

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('Polarity') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <PolarityToggle {...polarity} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


const ResetOutput = ({ outputId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const { reset } = useOutputReset(outputId);

    return (
        <Alert onAccept={reset} accept={t('Reset')}>
            {doOpen => (
                <IconButton
                    variant="soft"
                    color="gray"
                    size={textSize}
                    radius="full"
                    onClick={doOpen}
                    disabled={disabled}
                    aria-label={t('Reset')}
                    {...focusRoamAttrs(RESET_ROAM_ID)}
                >
                    <ResetIcon />
                </IconButton>
            )}
        </Alert>
    );
};


// Exported
export default ({ outputId }) => {
    const { get } = useOutputOptions();
    const output = get(outputId);
    const own = !output?.feed || output.feed === 'own';

    if (!own) {
        return (
            <Flex direction="column" gapY="3" width="100%">
                {output.type === 'card' && (
                    <CardNote direction="out" first={Number(output.number)} />
                )}
                <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
                    <FedRow outputId={outputId} />
                </LabelControlTable.List>
            </Flex>
        );
    }

    return (
        <>
            <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
                <SourceRow outputId={outputId} />
                <TapRow outputId={outputId} />
                <PolarityRow outputId={outputId} />
            </LabelControlTable.List>
            <Flex align="center" justify="end" gap="1">
                <ResetOutput outputId={outputId} />
            </Flex>
        </>
    );
};
