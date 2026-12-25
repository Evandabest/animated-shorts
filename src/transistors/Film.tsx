import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, Audio, Composition, getInputProps, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as T from 'three';
import {LightPost} from '../lightkit';
import {Die, Fab, Handset, Routes, Transistor, useFilmTextures, type XYZ} from './Models';
import settings from '../../brand.json';
import timing from './timing.json';

type Motion = {
  p: XYZ; end: XYZ; look: XYZ; aim?: XYZ; fov: number; aperture: number; roll?: number;
};
const CAMERA: Record<string, Motion> = {
  exterior: {p:[.78,6.86,3.22],end:[.39,5.96,2.65],look:[0,.13,.14],fov:46,aperture:10,roll:-.095},
  glass: {p:[.45,5.95,2.63],end:[.69,2.86,1.43],look:[0,.25,-.17],aim:[.03,.29,-.88],fov:47,aperture:13,roll:-.09},
  inside: {p:[.68,5.25,1.69],end:[.39,4.74,1.24],look:[0,.25,-.36],aim:[.03,.28,-.64],fov:48,aperture:13,roll:.04},
  board: {p:[1.01,3.02,-.04],end:[.57,1.85,-.32],look:[.07,.29,-1.09],aim:[.35,.33,-1.08],fov:47,aperture:15},
  package: {p:[.78,1.64,-.26],end:[.71,1.36,-.54],look:[.35,.37,-1.05],fov:42,aperture:15,roll:-.06},
  die: {p:[1.16,8.54,3.46],end:[.3,7.38,2.48],look:[0,.11,0],fov:62,aperture:11,roll:.10},
  surface: {p:[-.69,4.4,1.51],end:[-.51,1.77,.90],look:[-.33,.14,-.15],aim:[-.41,.14,-.48],fov:51,aperture:13},
  wiring: {p:[1.51,5.62,4.13],end:[1.23,4.32,2.92],look:[-.02,1.73,-.75],fov:56,aperture:14,roll:-.12},
  vias: {p:[1.39,3.14,3.38],end:[1.02,2.65,2.55],look:[.11,1.02,-.41],fov:52,aperture:15},
  under: {p:[.04,1.55,3.03],end:[-.16,1.15,2.14],look:[0,.24,-.84],fov:61,aperture:14,roll:.08},
  fin: {p:[3.54,3.15,5.62],end:[2.62,2.71,5.21],look:[0,.21,0],fov:57,aperture:14,roll:-.09},
  gate: {p:[-3.2,3.15,5.62],end:[-2.48,2.61,5.26],look:[0,.48,0],aim:[0,.25,0],fov:59,aperture:16,roll:.095},
  off: {p:[.13,2.64,6.04],end:[.56,2.49,5.8],look:[0,.25,0],fov:60,aperture:14,roll:.04},
  on: {p:[.56,2.49,5.8],end:[1.03,3.22,6.1],look:[.01,.27,0],fov:60,aperture:14,roll:.04},
  array: {p:[.93,2.28,4.68],end:[1.02,11.6,7.95],look:[0,.45,0],aim:[0,.18,-1.4],fov:63,aperture:11},
  exposure: {p:[3.96,9.43,7.77],end:[1.98,8.18,5.55],look:[0,.38,-.33],fov:62,aperture:12,roll:.10},
  etch: {p:[-1.22,4.01,3.88],end:[-.29,2.31,2.5],look:[0,.21,-.69],aim:[0,.21,-1.2],fov:60,aperture:15},
  layers: {p:[2.07,5.25,4.20],end:[1.29,4.65,3.65],look:[-.1,1.47,-.78],fov:58,aperture:14,roll:-.10},
  wafer: {p:[2.1,14.2,4.02],end:[1.5,13.2,3.63],look:[0,.09,0],fov:65,aperture:10,roll:.04},
  return: {p:[.35,2.75,-.45],end:[.39,5.88,2.09],look:[.34,.31,-1.03],aim:[0,.22,-.17],fov:49,aperture:12},
  end: {p:[.38,5.89,2.1],end:[.73,6.06,2.84],look:[0,.20,-.04],fov:48,aperture:11,roll:-.05},
};

const mix = (x: number, y: number, t: number) => x+(y-x)*t;
const mix3 = (a: XYZ, b: XYZ, t: number): XYZ => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const ease = (x: number) => x*x*(3-2*x);
const bench = new Set(['exterior','glass','inside','board','package','return','end']);
const device = new Set(['fin','gate','off','on','array']);

function StudioScene({shot, u}: {shot: string; u: number}) {
  const map = useFilmTextures();
  const cam = useThree(s => s.camera) as T.PerspectiveCamera;
  const move = CAMERA[shot];
  const progress = .29*u+.71*ease(u);
  const p = mix3(move.p,move.end,progress);
  const look = mix3(move.look,move.aim ?? move.look,progress);
  const stage = bench.has(shot);
  const fab = ['exposure','etch','wafer'].includes(shot);
  const keyColor = fab ? '#e7b5ff' : '#ffbb88';
  const source: XYZ = stage ? [-3.4,3.6,-3.75] : [-4.3,5.2,-4.5];
  const aim = useMemo(() => {
    const node = new T.Object3D();
    node.position.set(0,0,0);
    return node;
  }, []);
  useLayoutEffect(() => {
    cam.position.set(...p);
    cam.up.set(0,1,0);
    cam.fov = move.fov;
    cam.near = .025;
    cam.far = 78;
    cam.lookAt(...look);
    cam.rotateZ((move.roll ?? .02)+u*.035);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }, [cam,p,look,move,u]);
  const ground = stage ? -.027 : -.55;
  return <>
    <color attach="background" args={[stage?'#302248':fab?'#251943':'#222241']}/>
    <fog attach="fog" args={[stage?'#382c55':fab?'#322451':'#2c294c',stage?7.1:7.5,stage?25:32]}/>
    <hemisphereLight args={['#b2a5ff','#674b83',2.28]}/>
    <spotLight position={source} target={aim} color={keyColor} intensity={155} angle={.72} penumbra={.95}
      decay={2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}
      shadow-bias={-.00035} shadow-normalBias={.025}/>
    <primitive object={aim}/>
    <directionalLight position={[4,4,2.8]} color="#9accff" intensity={1.55}/>
    <directionalLight position={[-3,2.5,6]} color="#e6a0cf" intensity={.76}/>
    <mesh position={[0,ground,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[64,64]}/>
      <meshStandardMaterial name={stage?'workbench':''} color={stage?'#5b4776':'#413150'} roughness={.34}
        metalness={.34} bumpMap={map.grain} bumpScale={.035}/>
    </mesh>
    <mesh position={[source[0],.16,source[2]]}>
      <boxGeometry args={[stage?2.65:5.2,.14,.11]}/>
      <meshStandardMaterial color={keyColor} emissive={keyColor} emissiveIntensity={3.1}/>
    </mesh>
    <mesh position={[2.8,.28,-2.7]}>
      <boxGeometry args={[.105,.13,stage?2.23:4.4]}/>
      <meshStandardMaterial color="#84baff" emissive="#6ea7ff" emissiveIntensity={1.6}/>
    </mesh>
    {stage && <>
      <Handset maps={map} mode={shot==='inside'?'opening':shot==='board'?'inside':shot==='package'?'package':shot==='return'?'opening':'closed'}
        lift={shot==='return'?1-ease(u):shot==='inside'?.14+.86*ease(Math.min(1,u*1.5)):ease(Math.min(1,u*1.42))}/>
      <mesh position={[-1.71,.07,.54]} rotation={[0,.16,0]}>
        <boxGeometry args={[.14,.11,2.62]}/>
        <meshStandardMaterial color="#a289b3" metalness={.67} roughness={.28} bumpMap={map.grain} bumpScale={.020}/>
      </mesh>
      <mesh position={[-1.55,.069,2.01]} rotation={[0,.16,0]}>
        <boxGeometry args={[.055,.062,.46]}/>
        <meshStandardMaterial color="#dcae8e" metalness={.7} roughness={.32}/>
      </mesh>
    </>}
    {(shot==='die'||shot==='surface') && <Die maps={map}/>}
    {(shot==='wiring'||shot==='vias'||shot==='under'||shot==='layers') &&
      <Routes separation={shot==='layers'?.75*(1-ease(u)):0} level={shot==='under'?1:3} cutaway={shot==='vias'||shot==='under'}/>}
    {device.has(shot) && <Transistor progress={u} state={shot==='fin'?'plain':shot==='gate'?'gate':shot==='off'?'off':'on'}
      array={shot==='array'}/>}
    {fab && <Fab mode={shot as 'etch'|'wafer'|'exposure'} progress={u}/>}
    <LightPost fd={Math.hypot(p[0]-look[0],p[1]-look[1],p[2]-look[2])} ap={move.aperture}
      bloom={stage?.21:fab?.31:.25} expo={1.16} probe={stage?[0,1.24,0]:undefined}
      pkey={stage?'bench':undefined} floors={stage?['workbench']:[]} floorY={ground}/>
  </>;
}

const {width,height,fps} = settings.format;
const latestShots = [...timing.shots].reverse();
const latestWords = [...timing.words].reverse();
const durationInFrames = Math.ceil(timing.length*fps);

function Film() {
  const frame = useCurrentFrame(), time = frame/fps;
  const shot = latestShots.find(s=>s.start<=time) ?? timing.shots[0];
  const word = latestWords.find(w=>w.s<=time+.012);
  const u = Math.min(1,(time-shot.start)/(shot.end-shot.start));
  const silent = getInputProps().silent === true;
  return <AbsoluteFill style={{background:'#302248'}}>
    <ThreeCanvas width={width} height={height} shadows gl={{alpha:false,antialias:false,toneMapping:T.NoToneMapping,powerPreference:'high-performance'}}>
      <StudioScene shot={shot.id} u={u}/>
    </ThreeCanvas>
    {word && time-word.e < .35 && <div style={{
      position:'absolute', top:1150, left:32, right:32, textAlign:'center', fontFamily:'Arial, Helvetica, sans-serif',
      fontWeight:900, fontSize:66, lineHeight:1.1, color:'#fff', WebkitTextStroke:'11px #000', paintOrder:'stroke fill',
      textShadow:'0 4px 12px #170b25aa', transform:'scale('+(.94+.06*Math.min(1,(time-word.s+.012)/.063))+')',
    }}>{word.w}</div>}
    {!silent && <Audio src={staticFile('mix.wav')}/>}
  </AbsoluteFill>;
}

export function TransistorRoot() {
  return <Composition id="BillionsOfTransistors" component={Film}
    durationInFrames={durationInFrames} fps={fps} width={width} height={height}/>;
}
