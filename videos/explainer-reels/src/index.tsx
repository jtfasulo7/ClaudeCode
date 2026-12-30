import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Captions, loadWords} from './Captions';
import {Mold, words} from './Mold';
import {Water} from './Water';
import {Door} from './Door';
import {DoorMore, PARTS} from './DoorMore';
import {Nyos, NYOS} from './Nyos';
import {Voice, VOICE} from './Voice';
import {Mint, MINT} from './Mint';
import {Prune, PRUNE} from './Prune';
import {Veto, VETO} from './Veto';
import {Octane, OCTANE} from './Octane';
import {Fridge, FRIDGE} from './Fridge';
import {Phone, PHONE} from './Phone';
import {Bluetooth, BLUETOOTH} from './Bluetooth';
import {Charger, CHARGER} from './Charger';
import {Shock, SHOCK} from './Shock';
import {Lies, LIES} from './Lies';
import {Avatar} from './Avatar';
import {Cover, CoverPlate, MovieNight, NIGHTS, ProfileMock} from './Cover';
import {words as water} from './water/times';
import {SheriffTest} from './sheriff/Sheriff';
import {Peephole, PEEP} from './horror/Peephole';

const FPS = 30, size = {width: 1080, height: 1920, fps: FPS}, frames = (w: typeof words, tail: number) => Math.ceil((w[w.length - 1].e + tail) * FPS);
registerRoot(() => (
  <>
    <Composition id="Mold" component={Mold} {...size} durationInFrames={frames(words, 1.3)} />
    <Composition id="Water" component={Water} {...size} durationInFrames={frames(water, 1.3)} defaultProps={{blur: 1, layer: 'all' as const}} />
    <Composition id="Door" component={Door} {...size} durationInFrames={Math.ceil(52.05 * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Door2" component={DoorMore} {...size} durationInFrames={Math.ceil(PARTS[2].total * FPS)} defaultProps={{part: 2 as const, blur: 1}} />
    <Composition id="Door3" component={DoorMore} {...size} durationInFrames={Math.ceil(PARTS[3].total * FPS)} defaultProps={{part: 3 as const, blur: 1}} />
    <Composition id="Nyos" component={Nyos} {...size} durationInFrames={Math.ceil(NYOS.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Voice" component={Voice} {...size} durationInFrames={Math.ceil(VOICE.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Avatar" component={Avatar} width={1080} height={1080} fps={30} durationInFrames={4} />
    <Composition id="CoverPlate" component={CoverPlate} {...size} durationInFrames={6} />
    <Composition id="Cover" component={Cover} {...size} durationInFrames={12} />
    <Composition id="MovieNight" component={MovieNight} {...size} durationInFrames={NIGHTS.length} />
    <Composition id="ProfileMock" component={ProfileMock} {...size} durationInFrames={2} />
    <Composition id="Mint" component={Mint} {...size} durationInFrames={Math.ceil(MINT.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Prune" component={Prune} {...size} durationInFrames={Math.ceil(PRUNE.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Veto" component={Veto} {...size} durationInFrames={Math.ceil(VETO.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Octane" component={Octane} {...size} durationInFrames={Math.ceil(OCTANE.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Fridge" component={Fridge} {...size} durationInFrames={Math.ceil(FRIDGE.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Phone" component={Phone} {...size} durationInFrames={Math.ceil(PHONE.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Bluetooth" component={Bluetooth} {...size} durationInFrames={Math.ceil(BLUETOOTH.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Charger" component={Charger} {...size} durationInFrames={Math.ceil(CHARGER.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Shock" component={Shock} {...size} durationInFrames={Math.ceil(SHOCK.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Lies" component={Lies} {...size} durationInFrames={Math.round(LIES.total * FPS)} defaultProps={{blur: 1}} />
    <Composition id="Peephole" component={Peephole} {...size} durationInFrames={PEEP.seconds * FPS} defaultProps={{}} />
    <Composition id="PeepholeMan" component={Peephole} {...size} durationInFrames={150} defaultProps={{debug: 'man' as const}} />
    <Composition id="PeepholePoses" component={Peephole} {...size} durationInFrames={30} defaultProps={{debug: 'poses' as const}} />
    <Composition id="SheriffAerial" component={SheriffTest} {...size} durationInFrames={510} defaultProps={{shot: 'aerial' as const}} />
    <Composition id="SheriffBodycam" component={SheriffTest} {...size} durationInFrames={600} defaultProps={{shot: 'bodycam' as const}} />
    <Composition id="SheriffRoom" component={SheriffTest} {...size} durationInFrames={270} defaultProps={{shot: 'room' as const}} />
    <Composition id="SheriffPorch" component={SheriffTest} {...size} durationInFrames={348} defaultProps={{shot: 'porch' as const}} />
    <Composition id="SheriffDrive" component={SheriffTest} {...size} durationInFrames={240} defaultProps={{shot: 'drive' as const}} />
    <Composition id="SheriffDash" component={SheriffTest} {...size} durationInFrames={630} defaultProps={{shot: 'dash' as const}} />
    <Composition id="SheriffRim" component={SheriffTest} {...size} durationInFrames={480} defaultProps={{shot: 'rim' as const}} />
    <Composition id="SheriffHill" component={SheriffTest} {...size} durationInFrames={180} defaultProps={{shot: 'hill' as const}} />
    <Composition id="Captions" component={Captions} {...size} durationInFrames={1} calculateMetadata={loadWords} defaultProps={{reel: 'chernobyl', accent: '#ffb020', words: []}} />
  </>
));
