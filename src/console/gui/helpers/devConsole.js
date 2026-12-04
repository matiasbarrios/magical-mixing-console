// Internal
// tinyjs does not pipe the webview console to stdout, and macOS has no CDP endpoint the
// way WebView2 does on Windows. Without this, errors are only visible to whoever has the
// window open with the inspector.
let forwarding = false;


const asText = (p) => {
    if (p instanceof Error) return `${p.message}\n${p.stack ?? ''}`;
    if (typeof p === 'string') return p;
    try {
        return JSON.stringify(p);
    } catch {
        return String(p);
    }
};


// React logs through format strings, so without this the terminal shows "%o %s %s" and
// the values land after it, out of order.
const format = (parts) => {
    const [first, ...rest] = parts;
    if (typeof first !== 'string' || !/%[sdifoOc]/.test(first)) {
        return parts.map(asText).join(' ');
    }
    let i = 0;
    const filled = first.replace(/%[sdifoOc]/g, (token) => {
        if (token === '%c') {
            i += 1;
            return '';
        }
        if (i >= rest.length) return token;
        const value = rest[i];
        i += 1;
        return asText(value);
    });
    return [filled, ...rest.slice(i).map(asText)].join(' ');
};


const send = (level, parts) => {
    if (forwarding) return;
    forwarding = true;
    try {
        const text = format(parts);
        window.tiny?.api?.call('mmc.devLog', { args: [level, text] });
    } catch {
        // No backend behind the page, which is the case on mobile and on the bare dev server
    } finally {
        forwarding = false;
    }
};


// Exported
export const devConsoleForward = () => {
    if (!import.meta.env?.DEV) return;

    ['error', 'warn'].forEach((level) => {
        const original = console[level];
        console[level] = (...parts) => {
            original.apply(console, parts);
            send(level, parts);
        };
    });

    window.addEventListener('error', (e) => {
        send('error', [e.error ?? e.message, `${e.filename}:${e.lineno}:${e.colno}`]);
    });

    window.addEventListener('unhandledrejection', (e) => {
        send('error', ['Unhandled rejection:', e.reason]);
    });
};
