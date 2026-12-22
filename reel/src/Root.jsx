import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Reel } from './Reel.jsx';
import { FPS, DURATION, W, H } from './constants.js';

const RemotionRoot = () => (
  <Composition id="PartyUdaipur" component={Reel} durationInFrames={DURATION} fps={FPS} width={W} height={H} />
);
registerRoot(RemotionRoot);
