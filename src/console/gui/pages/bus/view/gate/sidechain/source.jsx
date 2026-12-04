// Requirements
import { useBusGateSidechainSource } from '@magical-mixing/mixers-react';
import { SidechainSourceSelect } from '../../sidechainSource';
import { GATE_INPUTS_WIDTH } from '../../../../../helpers/values';


// Exported
export default ({ busId }) => {
    const source = useBusGateSidechainSource(busId);
    return <SidechainSourceSelect {...source} maxWidth={GATE_INPUTS_WIDTH} />;
};
