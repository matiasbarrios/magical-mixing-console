import { describe, expect, it } from 'vitest';
import { appScenePathUpgrade } from '@magical-mixing/mixers-react/device/scene/capturePaths.js';


describe('app scene path upgrade', () => {
    // A scene saved before bus.input became bus.source has to keep loading what it captured
    it('turns a bus input path into its source path', () => {
        expect(appScenePathUpgrade('bus.input(3).id')).toBe('bus.source(3).id');
        expect(appScenePathUpgrade('bus.input(3).trim(5)')).toBe('bus.source(3).trim(5)');
    });

    it('leaves every other path alone', () => {
        expect(appScenePathUpgrade('bus.source(3).id')).toBe('bus.source(3).id');
        expect(appScenePathUpgrade('input.gain(3)')).toBe('input.gain(3)');
        expect(appScenePathUpgrade('bus.compressor(4).sidechain.source'))
            .toBe('bus.compressor(4).sidechain.source');
    });
});
