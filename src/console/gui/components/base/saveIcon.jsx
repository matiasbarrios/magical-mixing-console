// Requirements
import { ICON_STYLE } from '../../helpers/values';


// Exported
export default ({ style, ...props }) => (
    <svg
        viewBox="0 0 15 15"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
        aria-hidden
        style={{ ...ICON_STYLE, ...style }}
        {...props}
    >
        <path d="M2.5 2.5H10.5L12.5 4.5V12.5H2.5Z" />
        <path d="M4.5 2.5V5.5H9.5V2.5" />
        <path d="M4.5 12.5V8.5H10.5V12.5" />
    </svg>
);
