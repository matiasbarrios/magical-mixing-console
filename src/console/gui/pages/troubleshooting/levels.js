// Constants
const LEVEL_FLOOR_DB = -90;

const PAN_HARD = 80;

const GATE_CLOSED_DB = -1;


// Internal
const isLevelAtMinimum = (value, minimum) => {
    if (typeof value !== 'number' || Number.isNaN(value)) return false;
    const floor = typeof minimum === 'number' ? minimum : LEVEL_FLOOR_DB;
    return value <= floor + 0.05;
};


const isPanHard = value => (
    typeof value === 'number' && Math.abs(value) >= PAN_HARD
);


const isGateClosed = value => (
    typeof value === 'number' && value < GATE_CLOSED_DB
);


// The connector types a bus can have of its own on the desk, and the ones that carry a
// stream instead. `usb` is not always the computer: on some models it is the mixer's own
// USB player.
const LOCAL_INPUT_TYPES = ['preamp', 'line', 'auxin'];

const STREAM_INPUT_TYPES = ['usb', 'card'];


// The bus's own connector: the local Input sharing its number. None where the model has
// no such connector, which is also what makes a stream there expected rather than a fault.
const localInputForBus = (bus, inputs) => {
    if (!bus || !inputs?.length) return undefined;
    return inputs.find(input => LOCAL_INPUT_TYPES.includes(input.type)
        && String(input.number) === String(bus.number));
};


const isStreamInput = input => STREAM_INPUT_TYPES.includes(input?.type);


// Exported
export {
    isLevelAtMinimum,
    isPanHard,
    isGateClosed,
    isStreamInput,
    localInputForBus,
};
