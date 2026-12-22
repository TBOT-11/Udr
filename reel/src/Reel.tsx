import {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig, cancelRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette, ChromaticAberration, Noise, ToneMapping} from '@react-three/postprocessing';
import {BlendFunction, ToneMappingMode, KernelSize} from 'postprocessing';
import * as THREE from 'three';
import {FontLoader} from 'three/examples/jsm/loaders/FontLoader.js';
import {World, type Assets} from './World';
import {T, hit} from './time';

const pad = (n: number) => String(n).padStart(3, '0');
const load = async (): Promise<Assets> => {
  for (const w of [500, 600, 700]) {const f = new FontFace('InterR', `url(${staticFile(`fonts/inter-latin-${w}-normal.woff2`)})`, {weight: String(w)}); await f.load(); document.fonts.add(f);}
  const tl = new THREE.TextureLoader();
  const tx = async (p: string) => {const t = await tl.loadAsync(staticFile(p)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;};
  const names = {night: 'night.webp', night_bokeh: 'night_bokeh.webp', day_land: 'day_land.webp', day_boat: 'day_boat.webp', air_bg: 'air_bg.jpg', air_fg: 'air_fg.webp', air_tree: 'air_tree.webp'};
  const tex = Object.fromEntries(await Promise.all(Object.entries(names).map(async ([k, v]) => [k, await tx('tex/' + v)])));
  const seq = (n: string, c: number) => Promise.all(Array.from({length: c}, (_, i) => tx(`clips/${n}_${pad(i + 1)}.jpg`)));
  const [roof, drink, dj, fw] = await Promise.all([seq('roof', 40), seq('drink', 40), seq('dj', 40), seq('fw', 150)]);
  const font = new FontLoader().parse(await (await fetch(staticFile('fonts/rozha.json'))).json());
  return {font, tex, clips: {roof, drink, dj, fw}};
};

const Stage = ({assets, t, px}: {assets: Assets; t: number; px: number}) => {
  const {gl, scene, camera} = useThree();
  const world = useMemo(() => {const w = new World(assets, gl, scene); w.fwFrames = assets.clips.fw; return w;}, [assets, gl, scene]);
  useLayoutEffect(() => world.update(t, camera as THREE.PerspectiveCamera, px), [world, t, camera, px]);
  return <primitive object={world.root} />;
};

export const Reel = ({times = null, dpr = 1}: {times?: number[] | null; dpr?: number}) => {
  const {width, height} = useVideoConfig(); const f = useCurrentFrame(); const t = times ? times[f] : f;
  const [assets, setAssets] = useState<Assets | null>(null); const [h] = useState(() => delayRender('assets', {timeoutInMilliseconds: 90000}));
  useEffect(() => {load().then((a) => {setAssets(a); requestAnimationFrame(() => continueRender(h));}).catch(cancelRender);}, [h]);
  const pop = hit(t, T.good, 0.3) + hit(t, T.udaipur, 0.25) + hit(t, T.midnight, 0.2);
  const day = t >= T.italy && t < T.spain;
  return (
    <AbsoluteFill style={{background: '#04060f'}}>
      {assets && (
        <ThreeCanvas width={width} height={height} dpr={dpr} gl={{antialias: false, toneMapping: THREE.NoToneMapping}} camera={{fov: 40, near: 0.1, far: 300, position: [0, 2, 10]}}>
          <Stage assets={assets} t={t} px={2 * dpr} />
          <EffectComposer multisampling={dpr < 1 || times ? 0 : 4} frameBufferType={THREE.HalfFloatType}>
            <Bloom mipmapBlur luminanceThreshold={day ? 1.15 : 0.95} luminanceSmoothing={0.25} intensity={day ? 0.25 : 0.7} radius={0.72} kernelSize={KernelSize.LARGE} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            <ChromaticAberration offset={new THREE.Vector2(0.0006 + pop * 0.003, 0.0002)} radialModulation modulationOffset={0.35} />
            <Vignette offset={0.32} darkness={0.55} />
            <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.09} />
          </EffectComposer>
        </ThreeCanvas>
      )}
    </AbsoluteFill>
  );
};
