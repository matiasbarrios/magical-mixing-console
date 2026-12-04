// Pictures from the X32 set. The id is the option name the driver publishes,
// so choosing one writes that picture to the console.


// Requirements
import KickBack from './kickBack';
import KickFront from './kickFront';
import SnareTop from './snareTop';
import SnareBottom from './snareBottom';
import HighTom from './highTom';
import MidTom from './midTom';
import FloorTom from './floorTom';
import HiHat from './hiHat';
import Ride from './ride';
import DrumKit from './drumKit';
import Cowbell from './cowbell';
import Bongos from './bongos';
import Congas from './congas';
import Tambourine from './tambourine';
import Vibraphone from './vibraphone';
import ElectricBass from './electricBass';
import AcousticBass from './acousticBass';
import Contrabass from './contrabass';
import LesPaul from './lesPaul';
import Ibanez from './ibanez';
import Washburn from './washburn';
import AcousticGuitar from './acousticGuitar';
import BassAmp from './bassAmp';
import GuitarAmp from './guitarAmp';
import AmpCabinet from './ampCabinet';
import Piano from './piano';
import Organ from './organ';
import Harpsichord from './harpsichord';
import Keyboard from './keyboard';
import Synthesizer1 from './synthesizer1';
import Synthesizer2 from './synthesizer2';
import Synthesizer3 from './synthesizer3';
import Keytar from './keytar';
import Trumpet from './trumpet';
import Trombone from './trombone';
import Saxophone from './saxophone';
import Clarinet from './clarinet';
import Violin from './violin';
import Cello from './cello';
import MaleVocal from './maleVocal';
import FemaleVocal from './femaleVocal';
import Choir from './choir';
import HandSign from './handSign';
import TalkA from './talkA';
import TalkB from './talkB';
import LargeDiaphragmMic from './largeDiaphragmMic';
import CondenserMicLeft from './condenserMicLeft';
import CondenserMicRight from './condenserMicRight';
import HandheldMic from './handheldMic';
import WirelessMic from './wirelessMic';
import PodiumMic from './podiumMic';
import HeadsetMic from './headsetMic';
import XlrJack from './xlrJack';
import TrsPlug from './trsPlug';
import TrsPlugLeft from './trsPlugLeft';
import TrsPlugRight from './trsPlugRight';
import RcaPlugLeft from './rcaPlugLeft';
import RcaPlugRight from './rcaPlugRight';
import ReelToReel from './reelToReel';
import Fx from './fx';
import Computer from './computer';
import MonitorWedge from './monitorWedge';
import LeftSpeaker from './leftSpeaker';
import RightSpeaker from './rightSpeaker';
import SpeakerArray from './speakerArray';
import SpeakerOnAPole from './speakerOnAPole';
import AmpRack from './ampRack';
import Controls from './controls';
import Faders from './faders';
import MixBus from './mixBus';
import Matrix from './matrix';
import Routing from './routing';
import Smiley from './smiley';


// Exported
export const x32IconComponents = {
    'x32-kick-back': KickBack,
    'x32-kick-front': KickFront,
    'x32-snare-top': SnareTop,
    'x32-snare-bottom': SnareBottom,
    'x32-high-tom': HighTom,
    'x32-mid-tom': MidTom,
    'x32-floor-tom': FloorTom,
    'x32-hi-hat': HiHat,
    'x32-ride': Ride,
    'x32-drum-kit': DrumKit,
    'x32-cowbell': Cowbell,
    'x32-bongos': Bongos,
    'x32-congas': Congas,
    'x32-tambourine': Tambourine,
    'x32-vibraphone': Vibraphone,
    'x32-electric-bass': ElectricBass,
    'x32-acoustic-bass': AcousticBass,
    'x32-contrabass': Contrabass,
    'x32-les-paul': LesPaul,
    'x32-ibanez': Ibanez,
    'x32-washburn': Washburn,
    'x32-acoustic-guitar': AcousticGuitar,
    'x32-bass-amp': BassAmp,
    'x32-guitar-amp': GuitarAmp,
    'x32-amp-cabinet': AmpCabinet,
    'x32-piano': Piano,
    'x32-organ': Organ,
    'x32-harpsichord': Harpsichord,
    'x32-keyboard': Keyboard,
    'x32-synthesizer-1': Synthesizer1,
    'x32-synthesizer-2': Synthesizer2,
    'x32-synthesizer-3': Synthesizer3,
    'x32-keytar': Keytar,
    'x32-trumpet': Trumpet,
    'x32-trombone': Trombone,
    'x32-saxophone': Saxophone,
    'x32-clarinet': Clarinet,
    'x32-violin': Violin,
    'x32-cello': Cello,
    'x32-male-vocal': MaleVocal,
    'x32-female-vocal': FemaleVocal,
    'x32-choir': Choir,
    'x32-hand-sign': HandSign,
    'x32-talk-a': TalkA,
    'x32-talk-b': TalkB,
    'x32-large-diaphragm-mic': LargeDiaphragmMic,
    'x32-condenser-mic-left': CondenserMicLeft,
    'x32-condenser-mic-right': CondenserMicRight,
    'x32-handheld-mic': HandheldMic,
    'x32-wireless-mic': WirelessMic,
    'x32-podium-mic': PodiumMic,
    'x32-headset-mic': HeadsetMic,
    'x32-xlr': XlrJack,
    'x32-trs': TrsPlug,
    'x32-trs-left': TrsPlugLeft,
    'x32-trs-right': TrsPlugRight,
    'x32-rca-left': RcaPlugLeft,
    'x32-rca-right': RcaPlugRight,
    'x32-reel-to-reel': ReelToReel,
    'x32-fx': Fx,
    'x32-computer': Computer,
    'x32-monitor-wedge': MonitorWedge,
    'x32-left-speaker': LeftSpeaker,
    'x32-right-speaker': RightSpeaker,
    'x32-speaker-array': SpeakerArray,
    'x32-speaker-on-a-pole': SpeakerOnAPole,
    'x32-amp-rack': AmpRack,
    'x32-controls': Controls,
    'x32-faders': Faders,
    'x32-mix-bus': MixBus,
    'x32-matrix': Matrix,
    'x32-routing': Routing,
    'x32-smiley': Smiley,
};


export const x32IconOptions = [
    { id: 'x32-kick-back', name: 'Kick back' },
    { id: 'x32-kick-front', name: 'Kick front' },
    { id: 'x32-snare-top', name: 'Snare top' },
    { id: 'x32-snare-bottom', name: 'Snare bottom' },
    { id: 'x32-high-tom', name: 'High tom' },
    { id: 'x32-mid-tom', name: 'Mid tom' },
    { id: 'x32-floor-tom', name: 'Floor tom' },
    { id: 'x32-hi-hat', name: 'Hi-hat' },
    { id: 'x32-ride', name: 'Ride' },
    { id: 'x32-drum-kit', name: 'Drum kit' },
    { id: 'x32-cowbell', name: 'Cowbell' },
    { id: 'x32-bongos', name: 'Bongos' },
    { id: 'x32-congas', name: 'Congas' },
    { id: 'x32-tambourine', name: 'Tambourine' },
    { id: 'x32-vibraphone', name: 'Vibraphone' },
    { id: 'x32-electric-bass', name: 'Electric bass' },
    { id: 'x32-acoustic-bass', name: 'Acoustic bass' },
    { id: 'x32-contrabass', name: 'Contrabass' },
    { id: 'x32-les-paul', name: 'Les Paul' },
    { id: 'x32-ibanez', name: 'Ibanez' },
    { id: 'x32-washburn', name: 'Washburn' },
    { id: 'x32-acoustic-guitar', name: 'Acoustic guitar' },
    { id: 'x32-bass-amp', name: 'Bass amp' },
    { id: 'x32-guitar-amp', name: 'Guitar amp' },
    { id: 'x32-amp-cabinet', name: 'Amp cabinet' },
    { id: 'x32-piano', name: 'Piano' },
    { id: 'x32-organ', name: 'Organ' },
    { id: 'x32-harpsichord', name: 'Harpsichord' },
    { id: 'x32-keyboard', name: 'Keyboard' },
    { id: 'x32-synthesizer-1', name: 'Synthesizer 1' },
    { id: 'x32-synthesizer-2', name: 'Synthesizer 2' },
    { id: 'x32-synthesizer-3', name: 'Synthesizer 3' },
    { id: 'x32-keytar', name: 'Keytar' },
    { id: 'x32-trumpet', name: 'Trumpet' },
    { id: 'x32-trombone', name: 'Trombone' },
    { id: 'x32-saxophone', name: 'Saxophone' },
    { id: 'x32-clarinet', name: 'Clarinet' },
    { id: 'x32-violin', name: 'Violin' },
    { id: 'x32-cello', name: 'Cello' },
    { id: 'x32-male-vocal', name: 'Male vocal' },
    { id: 'x32-female-vocal', name: 'Female vocal' },
    { id: 'x32-choir', name: 'Choir' },
    { id: 'x32-hand-sign', name: 'Hand sign' },
    { id: 'x32-talk-a', name: 'Talk A' },
    { id: 'x32-talk-b', name: 'Talk B' },
    { id: 'x32-large-diaphragm-mic', name: 'Large diaphragm mic' },
    { id: 'x32-condenser-mic-left', name: 'Condenser mic left' },
    { id: 'x32-condenser-mic-right', name: 'Condenser mic right' },
    { id: 'x32-handheld-mic', name: 'Handheld mic' },
    { id: 'x32-wireless-mic', name: 'Wireless mic' },
    { id: 'x32-podium-mic', name: 'Podium mic' },
    { id: 'x32-headset-mic', name: 'Headset mic' },
    { id: 'x32-xlr', name: 'XLR' },
    { id: 'x32-trs', name: 'TRS' },
    { id: 'x32-trs-left', name: 'TRS left' },
    { id: 'x32-trs-right', name: 'TRS right' },
    { id: 'x32-rca-left', name: 'RCA left' },
    { id: 'x32-rca-right', name: 'RCA right' },
    { id: 'x32-reel-to-reel', name: 'Reel to reel' },
    { id: 'x32-fx', name: 'FX' },
    { id: 'x32-computer', name: 'Computer' },
    { id: 'x32-monitor-wedge', name: 'Monitor wedge' },
    { id: 'x32-left-speaker', name: 'Left speaker' },
    { id: 'x32-right-speaker', name: 'Right speaker' },
    { id: 'x32-speaker-array', name: 'Speaker array' },
    { id: 'x32-speaker-on-a-pole', name: 'Speaker on a pole' },
    { id: 'x32-amp-rack', name: 'Amp rack' },
    { id: 'x32-controls', name: 'Controls' },
    { id: 'x32-faders', name: 'Faders' },
    { id: 'x32-mix-bus', name: 'Mix bus' },
    { id: 'x32-matrix', name: 'Matrix' },
    { id: 'x32-routing', name: 'Routing' },
    { id: 'x32-smiley', name: 'Smiley' },
];
