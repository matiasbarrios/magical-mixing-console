// Requirements
import { useCallback, useState } from 'react';
import { Button, Text } from '@radix-ui/themes';
import { useDevice } from '@magical-mixing/mixers-react';
import { useUiSize } from '../../components/theme';
import { noPointerDown } from '../../helpers/behaviour';
import { useShowFinalName } from './name';
import Edit from './edit';


// Constants
const buttonStyle = {
    height: 'auto',
    minHeight: 'var(--base-button-height)',
    fontWeight: 'var(--font-weight-regular)',
    margin: 0,
    minWidth: 0,
};


// Exported
export default ({ color = 'gray' }) => {
    const { disabled } = useDevice();
    const { textSize } = useUiSize();
    const name = useShowFinalName();

    const [open, setOpen] = useState(false);
    const openEdit = useCallback(() => setOpen(true), []);

    return (
        <>
            <Button
                size={textSize}
                variant="ghost"
                color={color}
                disabled={disabled}
                aria-label={name}
                onPointerDown={noPointerDown}
                onClick={openEdit}
                style={buttonStyle}
            >
                <Text size={textSize} color={color} truncate>
                    { name }
                </Text>
            </Button>
            {!!open && <Edit open={open} onOpenChange={setOpen} />}
        </>
    );
};
