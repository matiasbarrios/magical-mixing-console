// Exported
// An insert does nothing until the bus switches it on, and nobody assigns one to leave it
// off: assigning it switches it on. Switching it off afterwards is still the bus's to do.
export const turnBusInsertOn = (bus, busId) => {
    if (busId === null || busId === undefined) return;
    const { on } = bus.insert;
    on.has(busId, (has) => { if (has) on.set(busId, true); });
};
