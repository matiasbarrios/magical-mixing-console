// Requirements
import { useMemo } from 'react';
import { useFxBus } from './bus';
import { useFxInsertLeft, useFxInsertOn, useFxInsertRight } from './insert';
import { useFxSourceLeft, useFxSourceRight } from './source';


// Internal
const assigned = side => (side.has && side.value !== null && side.value !== undefined
    ? [side.value]
    : []);

const unique = list => [...new Set(list)];


// Exported
// Where the FX gets its signal from, in one answer for every desk:
// - effectBus: fed by sends, returning into its Effect buses
// - fed: fed by the buses in `sources`, returning into its Effect buses
// - inserted: sitting on the buses in `inserts`
// - silent: set up to be inserted, with no bus holding it, so nothing reaches it
// - notInserted: an FX that can only be inserted, and no bus holds it
export const useFxFeed = (fxId) => {
    const on = useFxInsertOn(fxId);
    const sourceLeft = useFxSourceLeft(fxId);
    const sourceRight = useFxSourceRight(fxId);
    const insertLeft = useFxInsertLeft(fxId);
    const insertRight = useFxInsertRight(fxId);
    const bus = useFxBus(fxId);

    const insertedOn = unique([...assigned(insertLeft), ...assigned(insertRight)]);
    const insertsKey = insertedOn.join(',');
    const insertsKnown = (!insertLeft.has || insertLeft.value !== undefined)
        && (!insertRight.has || insertRight.value !== undefined);

    return useMemo(() => {
        const inserts = insertsKey ? insertsKey.split(',').map(Number) : [];
        const effectBusIds = bus.has && Array.isArray(bus.value) ? bus.value : [];
        const result = (state, extra = {}) => ({
            has: true, state, inserts, sources: [], effectBusIds, ...extra,
        });

        if (on.has) {
            if (on.value === undefined || !insertsKnown) return { has: false };
            if (!on.value) return result('effectBus');
            return result(inserts.length ? 'inserted' : 'silent');
        }

        if (sourceLeft.has || sourceRight.has) {
            const sides = [[sourceLeft, insertLeft], [sourceRight, insertRight]]
                .filter(([source]) => source.has);
            if (sides.some(([source]) => source.value === undefined) || !insertsKnown) {
                return { has: false };
            }
            const optionOf = source => source.options.find(o => o.id === source.value);
            const sources = unique(sides
                .map(([source]) => optionOf(source))
                .filter(o => o?.type === 'bus')
                .map(o => o.busId));
            const insertSides = sides.filter(([source]) => optionOf(source)?.type === 'insert');
            const fromInserts = unique(insertSides.flatMap(([, insert]) => assigned(insert)));
            if (sources.length) return result('fed', { sources, inserts: fromInserts });
            return fromInserts.length
                ? result('inserted', { inserts: fromInserts })
                : result('silent', { inserts: [] });
        }

        if (bus.has === false) {
            if (!insertsKnown) return { has: false };
            return result(inserts.length ? 'inserted' : 'notInserted');
        }

        return { has: false };
    }, [on.has, on.value, sourceLeft, sourceRight, insertLeft, insertRight, insertsKey, insertsKnown,
        bus.has, bus.value]);
};
