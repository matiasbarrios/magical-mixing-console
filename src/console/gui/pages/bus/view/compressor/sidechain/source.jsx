// Requirements
import { useBusCompressorSidechainSource } from '@magical-mixing/mixers-react';
import { SidechainSourceSelect } from '../../sidechainSource';
import { COMPRESSOR_INPUTS_WIDTH } from '../../../../../helpers/values';


// Exported
export default ({ busId }) => {
    const source = useBusCompressorSidechainSource(busId);
    return <SidechainSourceSelect {...source} maxWidth={COMPRESSOR_INPUTS_WIDTH} />;
};
