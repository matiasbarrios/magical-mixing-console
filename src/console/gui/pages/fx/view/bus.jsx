// Requirements
import { useFxBus } from '@magical-mixing/mixers-react';
import { Flex } from '@radix-ui/themes';
import { BusIconNameLinkLabeled } from '../../bus/view/name';


// Internal
const FxBuses = ({ busIds, controlSize }) => (
    <Flex align="center" justify="end" gapX="3" width="100%" minWidth="0">
        {busIds.map(busId => (
            <BusIconNameLinkLabeled key={busId} busId={busId} size={controlSize} variant="ghost" tab="fx" />
        ))}
    </Flex>
);


const useBusIds = (fxId) => {
    const { has, value } = useFxBus(fxId);
    if (!has || !Array.isArray(value) || value.length === 0) return null;
    return value;
};


const FxBus = ({ fxId, controlSize = '2' }) => {
    const busIds = useBusIds(fxId);
    if (!busIds) return null;
    return <FxBuses busIds={busIds} controlSize={controlSize} />;
};


export { FxBus };
