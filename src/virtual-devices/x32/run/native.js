// Requirements
import {
    udpMessageSend,
    udpSocketClose,
    udpSocketOpen,
    onUDPMessageReceived,
} from '../../helpers/udp.js';
import { x32Run, x32Stop } from './index.js';


const main = async () => {
    const platform = {
        udpSocketOpen,
        udpSocketClose,
        udpMessageSend,
        onUDPMessageReceived,
    };

    await x32Run({ platform, ip: process.env.VIRTUAL_DESK_IP });

    process.on('SIGINT', async () => {
        await x32Stop();
        process.exit();
    });
};


main();
