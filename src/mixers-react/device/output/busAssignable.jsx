// Requirements
import { useContext, useEffect, useMemo, useState } from 'react';
import { DeviceContext } from '..';
import { hasGet } from '../../helpers/feature';


// Internal
const isAssignedToBus = (source, outputId, sourceId, busId) => {
    if (sourceId === undefined) return false;
    const assigned = source.options(outputId).find(o => o.id === sourceId);
    return assigned?.type === 'bus' && assigned?.busId === busId;
};


// Exported
export const useBusAssignableOutputs = (busId) => {
    const { features: { output: { source, options } } } = useContext(DeviceContext);

    const outputs = useMemo(() => {
        if (busId === null || busId === undefined) return [];
        // Only an Output that picks its signal itself can be assigned a bus. One fed through
        // the Patchbay gets it from a PatchOutIn.
        return options.filter((output) => {
            if (output.feed && output.feed !== 'own') return false;
            const sourceOptions = source.options(output.id);
            return sourceOptions.some(o => o.type === 'bus' && o.busId === busId);
        });
    }, [busId, options, source]);

    const defaultOutputId = useMemo(() => {
        const match = outputs.find((output) => {
            const def = source.defaultOption(output.id);
            return def?.type === 'bus' && def.busId === busId;
        });
        return match?.id ?? null;
    }, [busId, outputs, source]);

    return { outputs, defaultOutputId };
};


export const useBusAddableOutputs = (busId) => {
    const { features: { output: { source } } } = useContext(DeviceContext);
    const { outputs: assignable } = useBusAssignableOutputs(busId);
    const [assignedById, setAssignedById] = useState({});

    useEffect(() => {
        if (!assignable.length) {
            setAssignedById({});
            return () => {};
        }

        const assigned = {};
        const sync = () => setAssignedById({ ...assigned });

        const unlisteners = assignable.map(output => hasGet(source,
            [output.id],
            (has) => {
                if (!has) {
                    delete assigned[output.id];
                    sync();
                }
            },
            (sourceId) => {
                if (isAssignedToBus(source, output.id, sourceId, busId)) {
                    assigned[output.id] = true;
                } else {
                    delete assigned[output.id];
                }
                sync();
            }));

        return () => unlisteners.forEach(u => u());
    }, [assignable, busId, source]);

    const outputs = useMemo(() => assignable.filter(o => !assignedById[o.id]),
        [assignable, assignedById]);

    const types = useMemo(() => [...new Set(outputs.map(o => o.type))], [outputs]);

    return { outputs, types };
};
