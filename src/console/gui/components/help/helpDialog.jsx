// Requirements
import {
    useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import {
    Box, Dialog, Flex, Heading, Text,
} from '@radix-ui/themes';
import { useLanguage } from '../language';
import { useUiSize } from '../theme';
import ConditionalScrollY from '../base/conditionalScrollY';
import DialogHeader from '../base/dialogHeader';


// Constants
const dialogStyle = {
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '85dvh',
    overflow: 'hidden',
};


const SECTIONS = [
    { id: 'overview', title: 'The big picture' },
    { id: 'bus', title: 'What is a bus?' },
    { id: 'input', title: 'What is an input?' },
    { id: 'output', title: 'What is an output?' },
    { id: 'patchbay', title: 'What is the patchbay?' },
    { id: 'signal-flow', title: 'Signal flow' },
    { id: 'from-to', title: 'Reception and Sends' },
    { id: 'fx-effect', title: 'FX and Effect bus' },
    { id: 'show', title: 'Scenes and the show' },
    { id: 'more', title: 'Other concepts' },
];


// Internal
const Callout = ({ children }) => (
    <Box className="mmc-help-callout">
        { children }
    </Box>
);


const Flow = ({ children }) => (
    <Box asChild className="mmc-help-flow">
        <pre>{ children }</pre>
    </Box>
);


const Section = ({ id, title, children, setRef }) => (
    <Box id={id} ref={setRef} className="mmc-help-section">
        <Heading as="h2" size="3" mb="2">
            { title }
        </Heading>
        { children }
    </Box>
);


const HelpContent = ({ t, textSize, setSectionRef }) => (
    <>
        <Section
            id="help-overview"
            setRef={setSectionRef('overview')}
            title={t('The big picture')}
        >
            <Text as="p" size={textSize} color="gray">
                { t('A digital mixer takes audio sources, mixes them on buses, processes them, and sends the result to physical outputs. MMC organizes the desk as separate related entities — they are not interchangeable.') }
            </Text>
            <Callout>
                <Text size={textSize}>
                    { t('The most common confusion: an input is not a bus, and a bus is not an output. They are three distinct steps in the signal chain.') }
                </Text>
            </Callout>
        </Section>

        <Section id="help-bus" setRef={setSectionRef('bus')} title={t('What is a bus?')}>
            <Text as="p" size={textSize} color="gray">
                { t('A bus is a mix channel — where you do almost all your work: level, pan, mute, EQ, compressor, sends, and more.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('Each bus has a type:') }
            </Text>
            <Box asChild mt="2" className="mmc-help-list">
                <ul>
                    <li><Text size={textSize} color="gray">{ t('Channel: input channel, fed by its source.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Line: line return, fed by its source.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Aux bus: submix.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Effect return: return from an effects processor.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Matrix: a mix of aux buses and the main, for extra outputs (X32 only).') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Main: main L/R mix.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Monitor: the solo and monitor path.') }</Text></li>
                </ul>
            </Box>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('Not every type has every feature: gate and automix are for channels only, and where a bus can send depends on its type.') }
            </Text>
        </Section>

        <Section id="help-input" setRef={setSectionRef('input')} title={t('What is an input?')}>
            <Text as="p" size={textSize} color="gray">
                { t('An input is where audio really enters the mixer: a preamp, a line in, a USB channel, a stage box socket over AES50, an expansion card channel. It has its own settings, such as gain and phantom power.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('Each bus chooses what feeds it on the bus screen (Source). The input screen shows the reverse view: which buses end up hearing this input.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('On mixers with a patchbay, the patchbay decides which input sits behind each source.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('The same input can feed several buses at once.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('An input can also feed an output directly, without going through a bus — configured from the input screen (Outputs) or by choosing the input as an output source.') }
            </Text>
            <Callout>
                <Text size={textSize}>
                    { t('Input = where audio comes from. Bus = where you mix it. They are different things linked by assignment.') }
                </Text>
            </Callout>
        </Section>

        <Section id="help-output" setRef={setSectionRef('output')} title={t('What is an output?')}>
            <Text as="p" size={textSize} color="gray">
                { t('An output is where audio really leaves the mixer: a connector or a stream, such as the main L/R, the headphones, the XLR or analog outputs, USB, ultranet (P16 personal monitors), AES50 stage boxes, the expansion card, AES/EBU or the recording out.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('Each output has one source (a bus, FX return, USB input, or direct input) and a level. A single bus can feed multiple outputs at once. Buses send to outputs — not the other way around.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('On mixers with a patchbay, a bus is sent to an Out, P16 or Aux, and the patchbay decides which outputs each of those reaches.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('There, the output screen shows what reaches each output, but you change it in the patchbay. A few outputs still pick their own source, such as AES/EBU and the recording out.') }
            </Text>
        </Section>

        <Section id="help-patchbay" setRef={setSectionRef('patchbay')} title={t('What is the patchbay?')}>
            <Text as="p" size={textSize} color="gray">
                { t('The patchbay connects what enters and leaves the mixer to its inner points. The X32 has one; on the X Air, each bus and each output picks its own source.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('It has two sides:') }
            </Text>
            <Box asChild mt="2" className="mmc-help-list">
                <ul>
                    <li><Text size={textSize} color="gray">{ t('In: an input (Local In, AES50, Card, Aux In…) is patched to an In or Aux point, and a channel picks that point as its source.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Out: a bus is sent to an Out, P16 or Aux point, and the patchbay decides which outputs (XLR out, AES50 out, Card out…) each one reaches.') }</Text></li>
                </ul>
            </Box>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('The patchbay can also send an input straight to an output, without a bus in between.') }
            </Text>
            <Callout>
                <Text size={textSize}>
                    { t('Changing the patchbay does not change a channel\'s source: the channel still listens to In 1, but In 1 now brings a different input.') }
                </Text>
            </Callout>
        </Section>

        <Section id="help-signal-flow" setRef={setSectionRef('signal-flow')} title={t('Signal flow')}>
            <Text as="p" size={textSize} color="gray">
                { t('Typical live path:') }
            </Text>
            <Flow>{ t('Microphone → Input (preamp) → Channel bus → Main bus → Output (main L/R)') }</Flow>
            <Text as="p" size={textSize} color="gray" mt="3">
                { t('Monitor aux example:') }
            </Text>
            <Flow>{ t('Input USB → Channel bus → Output (analog output)') }</Flow>
            <Text as="p" size={textSize} color="gray" mt="3">
                { t('Ultranet (P16) example:') }
            </Text>
            <Flow>{ t('Channel bus → Aux bus → Output (ultranet / P16)') }</Flow>
            <Text as="p" size={textSize} color="gray" mt="3">
                { t('Direct input example:') }
            </Text>
            <Flow>{ t('Input USB → Output (analog output)') }</Flow>
            <Text as="p" size={textSize} color="gray" mt="3">
                { t('Effects example:') }
            </Text>
            <Flow>{ t('Channel bus → FX processor → Effect bus → Main bus → Output') }</Flow>
            <Text as="p" size={textSize} color="gray" mt="3">
                { t('Patchbay example:') }
            </Text>
            <Flow>{ t('Input 1 → Patchbay (In 1) → Channel bus → Aux bus → Patchbay (Out 1) → Output 1') }</Flow>
        </Section>

        <Section id="help-from-to" setRef={setSectionRef('from-to')} title={t('Reception and Sends')}>
            <Text as="p" size={textSize} color="gray">
                { t('On every bus screen, MMC shows two mirror views of routing between buses — the Sends and Reception tabs:') }
            </Text>
            <Text as="p" size={textSize} weight="medium" mt="3">
                { t('Reception') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="1">
                { t('"What sends into this bus?" The inverse view: all buses with an active send to the current bus. DCAs also appear here.') }
            </Text>
            <Text as="p" size={textSize} weight="medium" mt="3">
                { t('Sends') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="1">
                { t('"Where does this bus send?" Configure sends to aux buses, effects, main, and monitor.') }
            </Text>
            <Callout>
                <Text size={textSize}>
                    { t('Buses can also send into other buses, but which routes exist depends on bus type — not every bus can receive from every other. MMC only shows valid paths for each bus.') }
                </Text>
            </Callout>
        </Section>

        <Section id="help-fx-effect" setRef={setSectionRef('fx-effect')} title={t('FX and Effect bus')}>
            <Callout>
                <Text size={textSize}>
                    { t('They are two different things in the same chain: FX processes the audio; the Effect bus is the mix channel where that processed audio returns to the mix.') }
                </Text>
            </Callout>
            <Text as="p" size={textSize} color="gray" mt="3">
                { t('FX is the effects processor — reverb, delay, and so on. There you choose the effect type and its parameters (decay, mix, feedback…). It is not a mix channel: it is the engine that processes the signal.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('The Effect bus is a return channel. It is a normal mix channel — fader, pan, mute, sends to main and aux — carrying the already processed signal back into the mix.') }
            </Text>
            <Text as="p" size={textSize} color="gray" mt="3">
                { t('On X Air desks they come in matched pairs — one FX processor per Effect bus:') }
            </Text>
            <Flow>{ t('FX 1  ↔  Effect bus 1 (FX rtn 1)\nFX 2  ↔  Effect bus 2\n…') }</Flow>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('On X32 desks FX 1–4 are stereo, and each one returns into two Effect buses, its left and right halves. FX 5–8 can only be inserted, so they return into none:') }
            </Text>
            <Flow>{ t('FX 1  →  Effect bus 1L + 1R\nFX 2  →  Effect bus 2L + 2R\n…\nFX 5–8  →  inserted only') }</Flow>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('They are not interchangeable: configuring FX 1 does not change FX 3, and raising the Effect bus 2 fader does not change the reverb parameters.') }
            </Text>
            <Flow>{ t('Channel bus → send → FX processor → Effect bus → Main bus → Output\n         (dry)              (wet return)') }</Flow>
            <Text as="p" size={textSize} color="gray" mt="2">
                { t('The channel send drives signal into the FX. The Effect bus is where the processed signal leaves for the rest of the desk.') }
            </Text>
            <Text as="p" size={textSize} weight="medium" mt="3">
                { t('Where to find each in MMC:') }
            </Text>
            <Box asChild mt="2" className="mmc-help-list">
                <ul>
                    <li><Text size={textSize} color="gray">{ t('Change effect type or parameters → FX (menu → FXs)') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Ride the effect level in the mix, pan it, send it to main → Effect bus (menu → Buses → Effect)') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Send more signal from a vocal into the effect → Channel bus → Sends (send to FX)') }</Text></li>
                </ul>
            </Box>
            <Callout>
                <Text size={textSize}>
                    { t('"I want more reverb on the vocal" can mean three different things: more send from the channel, more level on the Effect bus, or different parameters on the FX. Three controls on three different screens.') }
                </Text>
            </Callout>
        </Section>

        <Section id="help-show" setRef={setSectionRef('show')} title={t('Scenes and the show')}>
            <Box asChild className="mmc-help-list">
                <ul>
                    <li><Text size={textSize} color="gray">{ t('Scene: snapshot of mixer state (on the device or saved in the app).') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Show: the file the X32 works from, with everything prepared for one event. It holds the scenes, snippets and cues, and limits what any scene may change when recalled.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Snippet: a partial scene. It changes only the parts of the mixer it names and leaves the rest alone.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Cue: one step in the running order of a show. It points at a scene, a snippet, or both, and recalls them when fired.') }</Text></li>
                </ul>
            </Box>
        </Section>

        <Section id="help-more" setRef={setSectionRef('more')} title={t('Other concepts')}>
            <Text as="p" size={textSize} color="gray">
                { t('Other concepts you will see in the menu:') }
            </Text>
            <Box asChild mt="2" className="mmc-help-list">
                <ul>
                    <li><Text size={textSize} color="gray">{ t('DCA: level group — moves several faders together without mixing audio.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Mute group: mutes several buses at once.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Automix: rides the level of the channels assigned to it, for open microphones. A channel joins one automix group at most.') }</Text></li>
                    <li><Text size={textSize} color="gray">{ t('Talkback: speak from the desk to the stage through a microphone, on two paths that each reach their own buses (X32 only).') }</Text></li>
                </ul>
            </Box>
        </Section>
    </>
);


// Exported
export default ({ open, onOpenChange }) => {
    const { t } = useLanguage();
    const { textSize } = useUiSize();
    const scrollRef = useRef(null);
    const sectionRefs = useRef({});
    const [activeSection, setActiveSection] = useState(SECTIONS[0].id);

    const sectionTitle = useCallback((id) => {
        const section = SECTIONS.find(s => s.id === id);
        return section ? t(section.title) : id;
    }, [t]);

    const setSectionRef = useCallback(id => (el) => {
        sectionRefs.current[id] = el;
    }, []);

    const scrollToSection = useCallback((id) => {
        const el = sectionRefs.current[id];
        const container = scrollRef.current;
        if (!el || !container) return;
        setActiveSection(id);
        container.scrollTo({
            top: el.offsetTop - container.offsetTop,
            behavior: 'smooth',
        });
    }, []);

    useEffect(() => {
        if (!open) {
            setActiveSection(SECTIONS[0].id);
            if (scrollRef.current) scrollRef.current.scrollTop = 0;
        }
    }, [open]);

    const toc = useMemo(() => SECTIONS.map(({ id }) => (
        <button
            key={id}
            type="button"
            className="mmc-help-toc-link"
            data-active={activeSection === id}
            onClick={() => scrollToSection(id)}
        >
            { sectionTitle(id) }
        </button>
    )), [activeSection, scrollToSection, sectionTitle]);

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Content
                aria-describedby={undefined}
                maxWidth="720px"
                className="mmc-help-dialog"
                style={dialogStyle}
            >
                <DialogHeader mb="3">
                    { t('Help!') }
                </DialogHeader>
                <Flex className="mmc-help-body" flexGrow="1" minHeight="0" width="100%">
                    <Box className="mmc-help-toc" aria-label={t('Contents')}>
                        { toc }
                    </Box>
                    <ConditionalScrollY
                        ref={scrollRef}
                        className="mmc-help-content"
                        gapY="0"
                        pb="0"
                    >
                        <HelpContent
                            t={t}
                            textSize={textSize}
                            setSectionRef={setSectionRef}
                        />
                    </ConditionalScrollY>
                </Flex>
            </Dialog.Content>
        </Dialog.Root>
    );
};
