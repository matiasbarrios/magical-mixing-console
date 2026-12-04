const udpErrorToText = (error) => {
    if (!error) return '';
    if (typeof error === 'string') return error;
    if (error.message) return error.message;
    return String(error);
};


// tinyjs sends only the message, as "EHOSTUNREACH: host is unreachable"
const udpErrorCode = (error) => {
    if (error?.code) return String(error.code).toLowerCase();
    return udpErrorToText(error).match(/^(E[A-Z]+):/)?.[1].toLowerCase() ?? '';
};


const BENIGN_SEARCH_ERROR_CODES = new Set([
    'ehostunreach',
    'enetunreach',
    'enetdown',
    'ehostdown',
]);

const BENIGN_SEARCH_ERROR_PHRASES = [
    'no route to host',
    'network is unreachable',
    'network is down',
    'socket closed',
    'host is down',
];


const isBenignSearchUdpError = (error) => {
    const code = udpErrorCode(error);
    if (BENIGN_SEARCH_ERROR_CODES.has(code)) return true;

    const text = udpErrorToText(error).toLowerCase();
    return BENIGN_SEARCH_ERROR_PHRASES.some(phrase => text.includes(phrase));
};


const formatUdpError = (error, t) => {
    const code = udpErrorCode(error);
    const text = udpErrorToText(error).toLowerCase();

    if (code === 'eacces' || code === 'eperm'
        || text.includes('permission denied') || text.includes('operation not permitted')) {
        return t('The app has no access to the local network, so it can\'t find or reach a mixer. Allow it in the app settings.');
    }

    if (text.includes('unable to bind udp socket')
        || text.includes('udp broadcast is not available')
        || text.includes('multicast')) {
        return t('Can\'t search for mixers on the local network. Check the local network permission, or connect by IP.');
    }

    if (code === 'enetdown' || code === 'ehostdown' || text.includes('network is down') || text.includes('host is down')) {
        return t('Network connection lost. Check your Wi-Fi or cable.');
    }

    if (code === 'ehostunreach' || code === 'enetunreach'
        || text.includes('no route to host') || text.includes('network is unreachable')) {
        return t('Could not reach the mixer on the network. Check that you are on the same network.');
    }

    return t('A network error occurred while communicating with the mixer.');
};


const getUdpErrorMessage = (error, t) => {
    if (isBenignSearchUdpError(error)) return null;
    return formatUdpError(error, t);
};


export default getUdpErrorMessage;
