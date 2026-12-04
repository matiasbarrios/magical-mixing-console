// A cue's number has three parts so a show can be written 1, then 1.2, then 1.2.3. The
// parts are what orders the list and what indents it; the driver hands them over as text
// and takes them back the same way.


// Constants
const PART_MAXIMUM = 9;

const FIRST_MAXIMUM = 500;

const PARTS = 3;


// Exported
export const orderParts = (value) => {
    const parts = `${value ?? ''}`.split('.');
    if (parts.length !== PARTS) return null;
    const numbers = parts.map(p => (/^\d+$/.test(p) ? Number(p) : NaN));
    if (numbers.some(n => !Number.isInteger(n))) return null;
    return numbers;
};


export const orderText = parts => parts.join('.');


// What the desk shows: the parts that say nothing are left off, so 1.0.0 reads as 1.
export const orderLabel = (value) => {
    const parts = orderParts(value);
    if (!parts) return '';
    const kept = [...parts];
    while (kept.length > 1 && kept[kept.length - 1] === 0) kept.pop();
    return kept.join('.');
};


// How deep the cue sits. A cue numbered 2.1.0 hangs under 2, and 2.1.1 under that.
export const orderLevel = (value) => {
    const parts = orderParts(value);
    if (!parts) return 0;
    if (parts[2] !== 0) return 2;
    if (parts[1] !== 0) return 1;
    return 0;
};


// One number the list can sort on. The rows are laid out by it rather than by slot,
// because the slot is where a cue is stored and the number is where it runs.
export const orderSort = (value) => {
    const parts = orderParts(value);
    if (!parts) return 0;
    return (parts[0] * 100) + (parts[1] * 10) + parts[2];
};


export const orderIsValid = (parts) => {
    if (!Array.isArray(parts) || parts.length !== PARTS) return false;
    if (parts.some(n => !Number.isInteger(n) || n < 0)) return false;
    if (parts[0] > FIRST_MAXIMUM) return false;
    if (parts[0] === FIRST_MAXIMUM && (parts[1] || parts[2])) return false;
    if (parts[1] > PART_MAXIMUM || parts[2] > PART_MAXIMUM) return false;
    return parts[0] !== 0 || parts[1] !== 0 || parts[2] !== 0;
};


export const ORDER_PART_MAXIMUM = PART_MAXIMUM;


export const ORDER_FIRST_MAXIMUM = FIRST_MAXIMUM;
