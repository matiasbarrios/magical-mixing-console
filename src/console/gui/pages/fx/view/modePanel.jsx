// Requirements
import { useFxInsertMode } from '@magical-mixing/mixers-react';
import Mode from './mode';
import Source from './source';
import Feed from './feed';
import Insert from './insert';
import Type from './type';


// Exported
export default ({ fxId, controlSize = '1' }) => {
    const { has, value } = useFxInsertMode(fxId);
    const insertMode = has && value;

    return (
        <>
            <Mode fxId={fxId} controlSize={controlSize} />
            {has && !insertMode && <Source fxId={fxId} controlSize={controlSize} />}
            {insertMode && <Insert fxId={fxId} controlSize={controlSize} />}
            { /* What the choices above add up to, before the FX's own settings */ }
            <Feed fxId={fxId} controlSize={controlSize} detailed />
            <Type fxId={fxId} label="Which" controlSize={controlSize} />
        </>
    );
};
