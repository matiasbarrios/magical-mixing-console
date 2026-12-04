// Requirements
import { Flex } from '@radix-ui/themes';
import { useBusSourceInput } from '@magical-mixing/mixers-react';
import {
    LabelControlTable, LABEL_WIDTH,
} from '../../../../components/base/labelControlTable';
import { useUiSize } from '../../../../components/theme';
import { BusIconNameLinkLabeled } from '../../../bus/view/name';
import { SourceSelect } from '../../../bus/view/source';


// Internal
const RowInner = ({ busId, inputId }) => {
    const { textSize } = useUiSize();
    const { has, value } = useBusSourceInput(busId);

    if (!has || value !== inputId) return null;

    return (
        <LabelControlTable.Row>
            <LabelControlTable.Cell width={LABEL_WIDTH}>
                <BusIconNameLinkLabeled busId={busId} size={textSize} variant="ghost" tab="source" />
            </LabelControlTable.Cell>
            <LabelControlTable.Cell>
                <Flex align="center" justify="end" width="100%" minWidth="0">
                    <SourceSelect busId={busId} />
                </Flex>
            </LabelControlTable.Cell>
        </LabelControlTable.Row>
    );
};


// Exported
export default ({ busId, inputId }) => <RowInner busId={busId} inputId={inputId} />;
