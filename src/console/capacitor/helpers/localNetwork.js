// Requirements
import { UdpSocket } from 'capacitor-udp-socket';


// Exported
export const localNetworkAccess = async () => {
    try {
        const { state } = await UdpSocket.getLocalNetworkAccess();
        return state;
    } catch (error) {
        console.warn(`Local network access unknown: ${error?.message ?? error}`);
        return 'unknown';
    }
};


export const localNetworkSettingsOpen = () => UdpSocket.openSettings();
