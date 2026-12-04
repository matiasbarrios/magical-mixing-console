// Requirements
import { useBusGate } from '@magical-mixing/mixers-react';
import { GATE_INPUTS_WIDTH } from '../../../../helpers/values';
import { ChartControlsLayout } from '../chartControls';
import Envelope from './envelope';
import Sidechain from './sidechain';
import Options from './options';
import Parameters from './parameters';
import {
    PaginationContents, PaginationProvider, PaginationNext, PaginationPrevious,
} from './pagination';
import Chart from './chart';


// Internal
const Gate = ({ busId }) => (
    <ChartControlsLayout
        inputsWidth={GATE_INPUTS_WIDTH}
        chart={<Chart busId={busId} />}
        previous={<PaginationPrevious />}
        next={<PaginationNext />}
        options={<Options busId={busId} />}
        controls={(
            <>
                <PaginationContents tab="Parameters">
                    <Parameters busId={busId} />
                </PaginationContents>
                <PaginationContents tab="Envelope">
                    <Envelope busId={busId} />
                </PaginationContents>
                <PaginationContents tab="Sidechain">
                    <Sidechain busId={busId} />
                </PaginationContents>
            </>
        )}
    />
);


// Exported
export default ({ busId }) => {
    const { has } = useBusGate(busId);
    if (!has) return null;
    return (
        <PaginationProvider busId={busId}>
            <Gate busId={busId} />
        </PaginationProvider>
    );
};
