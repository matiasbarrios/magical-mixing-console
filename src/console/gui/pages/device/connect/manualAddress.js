// Requirements
import { isValidIP, isValidPort } from '../../../helpers/values';


// Constants
const STORAGE_KEY = 'mmc-connect-manual-address';


// Exported
/** The address of the last device reached by typing it in, when there is one. */
export const manualAddressRecall = () => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return null;
        const { ip, port } = JSON.parse(stored);
        // Hand-edited storage, or written by an older version: only a real
        // address is worth putting back in the form.
        if (!isValidIP(ip) || !isValidPort(port)) return null;
        return { ip, port: String(port) };
    } catch {
        return null;
    }
};


export const manualAddressRemember = (ip, port) => {
    if (!isValidIP(ip) || !isValidPort(port)) return;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ip, port: String(port) }));
    } catch {
        // Storage unavailable. The form starts empty next time.
    }
};
