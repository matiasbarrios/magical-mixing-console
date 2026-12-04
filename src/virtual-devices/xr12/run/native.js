// Requirements
import {
    udpMessageSend,
    udpSocketClose,
    udpSocketOpen,
    onUDPMessageReceived,
} from '../../helpers/udp.js';
import { xr12Run, xr12Stop } from './index.js';


const main = async () => {
    const platform = {
        udpSocketOpen,
        udpSocketClose,
        udpMessageSend,
        onUDPMessageReceived,
    };

    await xr12Run({ platform, ip: process.env.VIRTUAL_DESK_IP });

    process.on('SIGINT', async () => {
        await xr12Stop();
        process.exit();
    });
};


main();
