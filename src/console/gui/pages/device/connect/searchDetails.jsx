// Requirements
import {
    Fragment, useCallback, useEffect, useMemo, useState,
} from 'react';
import {
    Button, Flex, Text,
} from '@radix-ui/themes';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';
import { useLanguage } from '../../../components/language';
import { isMobile, platformGet } from '../../../platform';


// Internal
const isLocalhost = ({ localAddress, interfaceName }) => (
    localAddress === '127.0.0.1' || interfaceName === 'lo0'
);

const formatSearchNetwork = (localAddress, broadcastAddress) => {
    const local = localAddress.split('.');
    const broadcast = broadcastAddress.split('.');
    const parts = [];

    for (let i = 0; i < 4; i += 1) {
        if (local[i] === broadcast[i]) {
            parts.push(local[i]);
        } else {
            parts.push('0');
            break;
        }
    }

    return parts.join('.');
};


// Exported
export default ({ blocked = [], onOpenSettings }) => {
    const { t } = useLanguage();
    const [searchInterfaces, setSearchInterfaces] = useState(null);

    const loadSearchInterfaces = useCallback(() => {
        if (isMobile) return;
        const getLAN = platformGet()?.getLANBroadcastAddress;
        if (!getLAN) return;
        setSearchInterfaces(getLAN() ?? []);
    }, []);

    useEffect(() => {
        loadSearchInterfaces();
    }, [loadSearchInterfaces]);

    const searchNetworks = useMemo(() => {
        if (!searchInterfaces) return [];

        return searchInterfaces
            .filter(iface => (
                typeof iface?.localAddress === 'string'
                && typeof iface?.broadcastAddress === 'string'
                && !isLocalhost(iface)
            ))
            .reduce((networks, { localAddress, broadcastAddress }) => {
                const address = formatSearchNetwork(localAddress, broadcastAddress);
                const isBlocked = blocked.includes(localAddress);
                const existing = networks.find(n => n.address === address);
                if (existing) existing.blocked = existing.blocked || isBlocked;
                else networks.push({ address, blocked: isBlocked });
                return networks;
            }, []);
    }, [searchInterfaces, blocked]);

    if (isMobile || searchNetworks.length === 0) return null;

    const label = searchNetworks.length === 1 ? t('Network:') : t('Networks:');
    const someBlocked = searchNetworks.some(n => n.blocked);
    const canOpenSettings = !!platformGet()?.localNetworkSettingsOpen;

    return (
        <Flex direction="column" gap="2">
            <Text size="1" color="gray">
                { `${label} ` }
                { searchNetworks.map(({ address, blocked: isBlocked }, i) => (
                    <Fragment key={address}>
                        { i > 0 && ', ' }
                        { isBlocked ? (
                            <Text color="orange">
                                { `${address} ` }
                                <ExclamationTriangleIcon style={{ verticalAlign: 'middle' }} />
                            </Text>
                        ) : address }
                    </Fragment>
                )) }
            </Text>
            { someBlocked && (
                <Flex align="center" gap="3">
                    <Text size="1" color="orange">
                        { canOpenSettings
                            ? t('Can\'t search on the marked network. Check that the app has Local Network access in System Settings.')
                            : t('Can\'t search on the marked network. Check that a firewall is not blocking the app.') }
                    </Text>
                    { canOpenSettings && (
                        <Button size="1" variant="soft" onClick={onOpenSettings}>
                            { t('Open settings') }
                        </Button>
                    ) }
                </Flex>
            ) }
        </Flex>
    );
};
