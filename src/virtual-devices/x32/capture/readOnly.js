// The X32 reads an address sent with no arguments and writes one sent with any, so silence
// on the arguments is what makes a message safe. These few take arguments and still only
// ask for something.
//
// /-action, /add, /copy, /delete, /load, /rename and /save act on the desk even with no
// arguments, so they are refused outright.


// Requirements
import { oscFromBuffer } from '@magical-mixing/mixers';


// Constants
const ASKS_WITH_ARGUMENTS = new Set([
    '/node',
    '/showdump',
    '/meters',
    '/subscribe',
    '/formatsubscribe',
    '/batchsubscribe',
    '/renew',
    '/unsubscribe',
]);

const ACTS_ALWAYS = ['/-action', '/add', '/copy', '/delete', '/load', '/rename', '/save'];


// Exported
export const isRead = (address, args) => {
    if (typeof address !== 'string' || !address.startsWith('/')) return false;
    if (ACTS_ALWAYS.some(root => address === root || address.startsWith(`${root}/`))) return false;
    return !args?.length || ASKS_WITH_ARGUMENTS.has(address);
};


// A bundle, or anything that does not decode, is refused: it cannot be shown to be a read.
export const isReadBuffer = (buffer) => {
    try {
        const message = oscFromBuffer(buffer);
        if (message?.packets) return false;
        return isRead(message?.address, message?.args);
    } catch {
        return false;
    }
};


export const describeBuffer = (buffer) => {
    try {
        const message = oscFromBuffer(buffer);
        const args = (message?.args ?? []).map(a => (a && typeof a === 'object' && 'value' in a ? a.value : a));
        return `${message?.address ?? '(bundle)'} ${JSON.stringify(args)}`;
    } catch {
        return `(undecodable, ${buffer.length} bytes)`;
    }
};
