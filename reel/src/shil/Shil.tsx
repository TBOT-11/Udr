import {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {Bloom, ChromaticAberration, EffectComposer, Noise, ToneMapping, Vignette} from '@react-three/postprocessing';
import {BlendFunction, KernelSize, ToneMappingMode} from 'postprocessing';
import * as THREE from 'three';
import {FontLoader} from 'three/examples/jsm/loaders/FontLoader.js';
import {hit} from '../time';
import {S, SHOTS, World, type Assets} from './World';

const load = async (): Promise<Assets> => {
  const tl = new THREE.TextureLoader(); const tx = async (p: string, mip = true) => {const t = await tl.loadAsync(staticFile('shil/' + p)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (!mip) {t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;} return t;};
  const n: Record<string, string> = {tree_empty: 'tree_empty.jpg', shiva: 'shiva.jpg', jali: 'jali.webp', hills: 'hills.webp', dancer1: 'dancer1.webp', dancer2: 'dancer2.webp'}; [0, 1, 2, 3, 5].forEach((i) => {n['flower' + i] = `flower${i}.webp`;});
  const tex = Object.fromEntries(await Promise.all(Object.entries(n).map(async ([k, v]) => [k, await tx(v)]))); const birds = await Promise.all(Array.from({length: 27}, (_, i) => tx(`bird${String(i).padStart(2, '0')}.webp`)));
  const clips = Object.fromEntries(await Promise.all(SHOTS.map(async (s) => [s.clip, await Promise.all(Array.from({length: s.n}, (_, i) => tx(`clips/${s.clip}_${String(i + 1).padStart(3, '0')}.jpg`, false)))])));
  return {font: new FontLoader().parse(await (await fetch(staticFile('fonts/rozha.json'))).json()), tex, birds, clips};
};
const Stage = ({assets, t, px}: {assets: Assets; t: number; px: number}) => {
  const {gl, scene, camera} = useThree(); const world = useMemo(() => new World(assets, gl, scene), [assets, gl, scene]);
  useLayoutEffect(() => world.update(t, camera as THREE.PerspectiveCamera, px), [world, t, camera, px]); return <primitive object={world.root} />;
};
export const Shil = ({times = null, dpr = 1}: {times?: number[] | null; dpr?: number}) => {
  const {width, height} = useVideoConfig(), f = useCurrentFrame(), t = times ? times[f] : f; const [assets, setAssets] = useState<Assets | null>(null), [h] = useState(() => delayRender('assets', {timeoutInMilliseconds: 100000}));
  useEffect(() => {load().then((a) => {setAssets(a); requestAnimationFrame(() => continueRender(h));}).catch(cancelRender);}, [h]);
  const pop = hit(t, S.wood, 0.3) * 0.5 + hit(t, S.drop, 0.2) + hit(t, S.end, 0.2) * 0.8 + hit(t, S.off + 3, 0.2) * 0.6, art = t < S.flowers || t >= S.home;
  return (
    <AbsoluteFill style={{background: '#04060f'}}>
      {assets && <ThreeCanvas width={width} height={height} dpr={dpr} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} camera={{fov: 40, near: 0.08, far: 300, position: [0, 2, 10]}}>
        <Stage assets={assets} t={t} px={2 * dpr} />
        <EffectComposer multisampling={dpr < 1 || times ? 0 : 4} frameBufferType={THREE.HalfFloatType}>
          <Bloom mipmapBlur luminanceThreshold={art ? 1.2 : 0.95} luminanceSmoothing={0.25} intensity={art ? 0.2 : 0.55} radius={0.72} kernelSize={KernelSize.LARGE} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <ChromaticAberration offset={new THREE.Vector2(0.0005 + pop * 0.003, 0.0002)} radialModulation modulationOffset={0.35} />
          <Vignette offset={0.32} darkness={0.5} />
          <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.08} />
        </EffectComposer>
      </ThreeCanvas>}
    </AbsoluteFill>
  );
};
