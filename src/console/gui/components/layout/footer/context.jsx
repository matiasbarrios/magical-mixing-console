// Requirements
import {
    createContext, useCallback, useContext, useEffect, useMemo,
    useState,
} from 'react';
import {
    useBusFromOptions, useBusOptions, useBusToOn, useDcaOptions, useDcaSolo, useTalkbackHas,
    useTalkbackOn, useTalkbackOptions,
} from '@magical-mixing/mixers-react';
import { useDeviceSettings } from '../../global/settings';


// Variables
const Context = createContext({});


// Internal
const BusToSolo = ({ busId, soloId, setBusFromOn }) => {
    const { has, value: on } = useBusToOn(busId, soloId);
    useEffect(() => {
        setBusFromOn(busId, has && on);
    }, [has, on, setBusFromOn, busId]);
    return null;
};


const DcaSoloOn = ({ dcaId, setDcaOn }) => {
    const { has, value: on } = useDcaSolo(dcaId);
    useEffect(() => {
        setDcaOn(dcaId, has && on);
    }, [has, on, setDcaOn, dcaId]);
    return null;
};


const TalkbackPathOn = ({ talkbackId, setTalkbackPathOn }) => {
    const { has, value: on } = useTalkbackOn(talkbackId);
    useEffect(() => {
        setTalkbackPathOn(talkbackId, has && on);
    }, [has, on, setTalkbackPathOn, talkbackId]);
    return null;
};


// Exported
export const FooterProvider = ({ children }) => {
    const [shown, setShown] = useDeviceSettings('footer-shown', false);
    const [mgShown, setMgShown] = useDeviceSettings('footer-mute-groups', 'auto');
    const [talkbackShown, setTalkbackShown] = useDeviceSettings('footer-talkback', true);
    const { has: talkbackHas } = useTalkbackHas();
    const { options: talkbackOptions } = useTalkbackOptions();

    const { soloOne } = useBusOptions();
    const { options: busesFrom } = useBusFromOptions(soloOne?.id);

    const emptyObject = useMemo(() => ({}), []);
    const [busesFromOn, setBusesFromOn] = useState(emptyObject);
    const { options: dcas } = useDcaOptions();
    const [dcasOn, setDcasOn] = useState(emptyObject);
    const soloOn = useMemo(() => [...Object.values(busesFromOn), ...Object.values(dcasOn)]
        .some(on => !!on), [busesFromOn, dcasOn]);

    const setBusFromOn = useCallback((busId, on) => {
        setBusesFromOn(prev => ({ ...prev, [busId]: on }));
    }, []);

    const setDcaOn = useCallback((dcaId, on) => {
        setDcasOn(prev => ({ ...prev, [dcaId]: on }));
    }, []);

    const emptyObject3 = useMemo(() => ({}), []);
    const [talkbackPathsOn, setTalkbackPathsOn] = useState(emptyObject3);
    const talkbackActive = useMemo(() => Object.values(talkbackPathsOn).some(on => !!on),
        [talkbackPathsOn]);

    const setTalkbackPathOn = useCallback((talkbackId, on) => {
        setTalkbackPathsOn(prev => ({ ...prev, [talkbackId]: on }));
    }, []);

    const emptyObject2 = useMemo(() => ({}), []);
    const [overrideWithAction, setOverrideWithAction] = useState(emptyObject2);

    const talkbackOn = useMemo(() => (!!talkbackHas && !!talkbackShown) || talkbackActive,
        [talkbackHas, talkbackShown, talkbackActive]);

    const state = useMemo(() => ({
        shown,
        setShown,
        soloOn,
        mgShown,
        setMgShown,
        talkbackShown,
        setTalkbackShown,
        talkbackOn,
        talkbackActive,
        overrideWithAction,
        setOverrideWithAction,
    }), [shown, setShown, soloOn, mgShown, setMgShown, talkbackShown, setTalkbackShown,
        talkbackOn, talkbackActive, overrideWithAction, setOverrideWithAction]);

    return (
        <Context.Provider value={state}>
            {busesFrom.map(bus => (
                <BusToSolo
                    key={bus.id}
                    busId={bus.id}
                    soloId={soloOne?.id}
                    setBusFromOn={setBusFromOn}
                />
            ))}
            {dcas.map(dca => (
                <DcaSoloOn key={dca.id} dcaId={dca.id} setDcaOn={setDcaOn} />
            ))}
            {talkbackOptions.map(o => (
                <TalkbackPathOn
                    key={o.id}
                    talkbackId={o.id}
                    setTalkbackPathOn={setTalkbackPathOn}
                />
            ))}
            {children}
        </Context.Provider>
    );
};


export const useFooter = () => {
    const {
        shown, setShown, soloOn, mgShown, setMgShown,
        talkbackShown, setTalkbackShown, talkbackOn, talkbackActive,
        overrideWithAction, setOverrideWithAction,
    } = useContext(Context);

    const toggle = useCallback(() => { setShown(!shown); }, [shown, setShown]);
    const mgToggle = useCallback(() => { setMgShown(!mgShown); }, [mgShown, setMgShown]);
    const talkbackToggle = useCallback(() => { setTalkbackShown(!talkbackShown); },
        [talkbackShown, setTalkbackShown]);

    const rendered = useMemo(() => shown || soloOn || talkbackActive
        || !!overrideWithAction?.action, [shown, soloOn, talkbackActive, overrideWithAction]);

    return {
        shown,
        toggle,
        soloOn,
        mgShown,
        mgToggle,
        talkbackShown,
        talkbackToggle,
        talkbackOn,
        talkbackActive,
        overrideWithAction,
        setOverrideWithAction,
        rendered,
    };
};
