// Requirements
import { useMemo } from 'react';
import X18 from '../../static/devices/X18.png';
import XR18 from '../../static/devices/XR18.png';
import MR18 from '../../static/devices/MR18.png';
import XR16 from '../../static/devices/XR16.png';
import XR12 from '../../static/devices/XR12.png';
import MR12 from '../../static/devices/MR12.png';
import X32 from '../../static/devices/X32.png';
import X32Compact from '../../static/devices/X32-COMPACT.png';
import X32Producer from '../../static/devices/X32-PRODUCER.png';
import X32Rack from '../../static/devices/X32-RACK.png';
import X32Core from '../../static/devices/X32-CORE.png';
import M32 from '../../static/devices/M32.png';
import M32R from '../../static/devices/M32R.png';
import M32C from '../../static/devices/M32C.png';


// Constants
const srcFromModel = {
    X18,
    XR18,
    MR18,
    X18V2: X18,
    XR18V2: XR18,
    MR18V2: MR18,
    XR16,
    XR16V2: XR16,
    XR12,
    MR12,
    XR12V2: XR12,
    MR12V2: MR12,

    // The X32 driver reports only these names, hyphens included: `modelResolve` already
    // collapses every alias and unknown variant onto one of them, so `M32 LIVE` arrives
    // here as `M32` and needs no entry of its own.
    X32,
    'X32-COMPACT': X32Compact,
    'X32-PRODUCER': X32Producer,
    'X32-RACK': X32Rack,
    'X32-CORE': X32Core,
    M32,
    M32R,
    M32C,
};


// Exported
export default ({ model, style }) => {
    const src = useMemo(() => srcFromModel[model], [model]);
    if (!src) return null;
    return <img style={style} src={src} alt={model} />;
};
