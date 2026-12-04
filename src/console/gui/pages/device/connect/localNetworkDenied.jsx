// Requirements
import { motion } from 'motion/react';
import { Button, Flex, Text } from '@radix-ui/themes';
import { useLanguage } from '../../../components/language';


// Exported
export default ({ onOpenSettings }) => {
    const { t } = useLanguage();

    return (
        <motion.div
            key="local-network-denied"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.2 }}
        >
            <Flex direction="column" align="center" gap="3">
                <Text size="2" color="orange" align="center">
                    { t('The app has no access to the local network, so it can\'t find or reach a mixer. Allow it in the app settings.') }
                </Text>
                <Button size="2" variant="soft" onClick={onOpenSettings}>
                    { t('Open settings') }
                </Button>
            </Flex>
        </motion.div>
    );
};
