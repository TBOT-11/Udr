import {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Bloom, ChromaticAberration, EffectComposer, Noise, ToneMapping, Vignette} from '@react-three/postprocessing';
import {BlendFunction, KernelSize, ToneMappingMode} from 'postprocessing';
import * as THREE from 'three';
import {hit} from '../time';
import {S, World, type Assets} from './World';

const load = async (): Promise<Assets> => {
  const tl = new THREE.TextureLoader(), tex: Assets['tex'] = {}, asp: Assets['asp'] = {};
  const tx = async (k: string, p: string, srgb: boolean) => {const t = await tl.loadAsync(staticFile('bh/' + p)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; tex[k] = t; asp[k] = t.image.width / t.image.height;};
  await Promise.all([...['open', 'closed', 'ghat', 'KEY', 'back', 'yogi', 'ruby', 'throne', 'hands', 'title'].map((n) => tx(n, n + '.jpg', true)), ...['open', 'ghat', 'KEY', 'back', 'yogi', 'ruby', 'throne', 'hands'].flatMap((n) => [tx(n + '_d', n + '_d.jpg', false), tx(n + '_m', n + '_m.png', false)]), tx('bell_KEY', 'bell_KEY.png', true), tx('bell_back', 'bell_back.png', true), tx('yantra', 'yantra.png', false), tx('yglow', 'yglow.png', false)]);
  return {tex, asp};
};
const Stage = ({assets, t}: {assets: Assets; t: number}) => {const w = useMemo(() => new World(assets), [assets]); useLayoutEffect(() => w.update(t), [w, t]); return <primitive object={w.root} />;};
export const Bhairavi = ({times = null, dpr = 1}: {times?: number[] | null; dpr?: number}) => {
  const {width, height} = useVideoConfig(), f = useCurrentFrame(), t = times ? times[f] : f; const [assets, setAssets] = useState<Assets | null>(null), [h] = useState(() => delayRender('assets', {timeoutInMilliseconds: 100000}));
  useEffect(() => {load().then((a) => {setAssets(a); requestAnimationFrame(() => continueRender(h));}).catch(cancelRender);}, [h]);
  const pop = [S.veil, S.open, S.s1, S.s2, S.s3, S.s4, S.hands].reduce((s, x) => s + hit(t, x, .35), 0);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {assets && <ThreeCanvas orthographic width={width} height={height} dpr={dpr} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} camera={{near: 0.1, far: 100, position: [0, 0, 10]}}>
        <Stage assets={assets} t={t} />
        <EffectComposer multisampling={0} frameBufferType={THREE.HalfFloatType}>
          <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.3} intensity={0.42} radius={0.7} kernelSize={KernelSize.LARGE} />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <ChromaticAberration offset={new THREE.Vector2(0.0003 + pop * 0.0022, 0.0001)} radialModulation modulationOffset={0.4} />
          <Vignette offset={0.34} darkness={0.42} />
          <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.07} />
        </EffectComposer>
      </ThreeCanvas>}
    </AbsoluteFill>
  );
};
