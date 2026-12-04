// Requirements
import { useBusCompressor } from '@magical-mixing/mixers-react';
import { COMPRESSOR_INPUTS_WIDTH } from '../../../../helpers/values';
import { ChartControlsLayout } from '../chartControls';
import Envelope from './envelope';
import Sidechain from './sidechain';
import Options from './options';
import Parameters from './parameters';
import {
    PaginationContents, PaginationProvider, PaginationNext, PaginationPrevious,
} from './pagination';
import Chart from './chart';
import ParametersTwo from './parameterstwo';


// Internal
const Compressor = ({ busId }) => (
    <ChartControlsLayout
        inputsWidth={COMPRESSOR_INPUTS_WIDTH}
        chart={<Chart busId={busId} />}
        previous={<PaginationPrevious />}
        next={<PaginationNext />}
        options={<Options busId={busId} />}
        controls={(
            <>
                <PaginationContents tab="Parameters">
                    <Parameters busId={busId} />
                </PaginationContents>
                <PaginationContents tab="ParametersTwo">
                    <ParametersTwo busId={busId} />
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
    const { has } = useBusCompressor(busId);
    if (!has) return null;
    return (
        <PaginationProvider busId={busId}>
            <Compressor busId={busId} />
        </PaginationProvider>
    );
};
