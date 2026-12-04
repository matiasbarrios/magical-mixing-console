// Requirements
import { useCallback, useContext, useMemo } from 'react';
import { DeviceContext } from '..';
import { useBusAssignableOutputs } from './busAssignable';
import { useBusOutputAssignmentApply } from './assignment';


// Constants
const OUTPUT = 'output';

const PATCH_OUT_IN = 'patchOutIn';


// Internal
const keyOf = (kind, id) => `${kind}-${id}`;


const parse = (key) => {
    if (typeof key !== 'string') return { kind: null, id: null };
    const at = key.lastIndexOf('-');
    return { kind: key.slice(0, at), id: Number(key.slice(at + 1)) };
};


const busOptionOf = (source, patchOutInId, busId) => source.options(patchOutInId)
    .find(o => o.type === 'bus' && o.busId === busId);


// Exported
// Every place a bus can be sent out to in one step: an Output that picks its own signal,
// and, where there is a Patchbay, a PatchOutIn (Out, P16, Aux) that carries it. Each one
// has a key that says which of the two it is.
export const useBusDestinations = (busId) => {
    const { features: { patchbay: { patchOutIn } } } = useContext(DeviceContext);
    const { outputs, defaultOutputId } = useBusAssignableOutputs(busId);

    const destinations = useMemo(() => {
        if (busId === null || busId === undefined) return [];
        const patched = patchOutIn.options
            .filter(o => busOptionOf(patchOutIn.source, o.id, busId))
            .map(o => ({
                key: keyOf(PATCH_OUT_IN, o.id), kind: PATCH_OUT_IN, id: o.id, type: o.type, number: o.number,
            }));
        const own = outputs.map(o => ({
            key: keyOf(OUTPUT, o.id), kind: OUTPUT, id: o.id, type: o.type, number: o.number,
        }));
        return [...patched, ...own];
    }, [busId, outputs, patchOutIn]);

    // The one already carrying the bus, then the Output it ships on, then the first
    const defaultKey = useMemo(() => {
        const carrying = destinations.find(d => d.kind === PATCH_OUT_IN && (() => {
            const value = patchOutIn.source.read(d.id);
            const option = patchOutIn.source.options(d.id).find(o => o.id === value);
            return option?.type === 'bus' && option.busId === busId;
        })());
        if (carrying) return carrying.key;
        if (defaultOutputId !== null) return keyOf(OUTPUT, defaultOutputId);
        return destinations[0]?.key ?? null;
    }, [busId, defaultOutputId, destinations, patchOutIn]);

    return { destinations, defaultKey };
};


// Sends the bus to one destination and takes it off every other: the wizard sets a bus up
// to be heard in one place.
export const useBusDestinationApply = (busId, key) => {
    const { features: { patchbay: { patchOutIn } } } = useContext(DeviceContext);
    const { kind, id } = parse(key);
    const { apply: applyOutput, ready: outputReady } = useBusOutputAssignmentApply(busId, kind === OUTPUT ? id : null);

    const busOption = kind === PATCH_OUT_IN && busId !== null ? busOptionOf(patchOutIn.source, id, busId) : null;

    const apply = useCallback(() => {
        // Off every PatchOutIn carrying it now, except the one it is going to
        patchOutIn.options.forEach(({ id: other }) => {
            if (kind === PATCH_OUT_IN && other === id) return;
            const options = patchOutIn.source.options(other);
            const current = options.find(o => o.id === patchOutIn.source.read(other));
            const off = options.find(o => o.type === 'off');
            if (current?.type === 'bus' && current.busId === busId && off) {
                patchOutIn.source.set(other, off.id);
            }
        });
        if (kind === OUTPUT) {
            applyOutput();
            return;
        }
        if (busOption) patchOutIn.source.set(id, busOption.id);
    }, [applyOutput, busId, busOption, id, kind, patchOutIn]);

    const ready = kind === OUTPUT ? outputReady : !!busOption;

    return { apply, ready };
};
