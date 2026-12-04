// Requirements
import { Flex } from '@radix-ui/themes';
import EditButton from './editButton';
import Mute from './mute';


// Exported
export default ({ mgId }) => (
    <Flex align="center" gapX="1" flexShrink="0">
        <EditButton mgId={mgId} />
        <Mute mgId={mgId} />
    </Flex>
);
