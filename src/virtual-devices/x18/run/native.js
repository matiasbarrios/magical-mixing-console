// Requirements
import {
    udpMessageSend,
    udpSocketClose,
    udpSocketOpen,
    onUDPMessageReceived,
} from '../../helpers/udp.js';
import { x18Run, x18Stop } from './index.js';


const main = async () => {
    const platform = {
        udpSocketOpen,
        udpSocketClose,
        udpMessageSend,
        onUDPMessageReceived,
    };

    await x18Run({ platform, ip: process.env.VIRTUAL_DESK_IP });

    process.on('SIGINT', async () => {
        await x18Stop();
        process.exit();
    });
};


main();
