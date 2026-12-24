import {Composition} from 'remotion';
import {Reel} from './Reel';
import {DURATION} from './time';
import {Shil} from './shil/Shil';
import {Bhairavi} from './bh/Bhairavi';
// `times` remaps the clock, fractions allowed. scripts/render.mjs uses it to draw several
// shutter positions of the fast moments, and scripts/finish.py averages them: real motion blur.
export const Root = () => (<>
  <Composition id="Reel" component={Reel} width={1080} height={1920} fps={30}
    durationInFrames={DURATION} defaultProps={{dpr: 1, times: null as number[] | null}}
    calculateMetadata={({props}) => ({durationInFrames: (props.times as number[] | null)?.length ?? DURATION})} />
  <Composition id="Shilpgram" component={Shil} width={1080} height={1920} fps={30} durationInFrames={DURATION} defaultProps={{dpr: 1, times: null as number[] | null}}
    calculateMetadata={({props}) => ({durationInFrames: (props.times as number[] | null)?.length ?? DURATION})} />
  <Composition id="Bhairavi" component={Bhairavi} width={1080} height={1920} fps={24} durationInFrames={720} defaultProps={{dpr: 1, times: null as number[] | null}}
    calculateMetadata={({props}) => ({durationInFrames: (props.times as number[] | null)?.length ?? 720})} />
</>);
