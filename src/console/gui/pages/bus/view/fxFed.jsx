// Requirements
import { useDevice } from '@magical-mixing/mixers-react';
import { Flex } from '@radix-ui/themes';
import { Fragment } from 'react';
import { useLanguage } from '../../../components/language';
import Link from '../../../components/base/link';
import {
    Label, LabelControlTable, LABEL_CONTROL_CLASS, LABEL_WIDTH,
} from '../../../components/base/labelControlTable';
import { useUiSize } from '../../../components/theme';
import Feed from '../../fx/view/feed';
import { useFxNameTranslated } from '../../fx/view/name';


// Internal
const FxRow = ({ fxId }) => {
    const { t } = useLanguage();
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const { name } = useFxNameTranslated(fxId);

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <Label>
                    { t('FX') }
                </Label>
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <Link size={textSize} variant="ghost" color="gray" to={`/fx/${fxId}`} disabled={disabled}>
                        { name }
                    </Link>
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


// Exported
export default ({ fxIds }) => (
    <LabelControlTable.List className={LABEL_CONTROL_CLASS}>
        {fxIds.map(fxId => (
            <Fragment key={fxId}>
                <FxRow fxId={fxId} />
                <Feed fxId={fxId} />
            </Fragment>
        ))}
    </LabelControlTable.List>
);
