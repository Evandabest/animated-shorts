import React, {useMemo} from 'react';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export type XYZ = [number, number, number];
type Piece = [x: number, y: number, z: number, w: number, h: number, d: number, color?: string];
const ink = '#22223e';
const violet = '#66588d';
const cyan = '#5af0db';
const amber = '#eeaa60';
const teal = '#267b75';
const copper = '#bc6a4b';
const rand = (i: number) => { const k = Math.sin(i * 127.13 + 22.5) * 43758.55; return k - Math.floor(k); };

function texture(kind: 'grain' | 'display' | 'battery' | 'package' | 'die') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = kind === 'display' ? 1024 : 512;
  const c = canvas.getContext('2d')!;
  const w = canvas.width, h = canvas.height;
  if (kind === 'grain') {
    c.fillStyle = '#999';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16000; i++) {
      const v = Math.floor(130 + rand(i + 1) * 53);
      c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      c.fillRect(rand(i * 3) * w, rand(i * 3 + 1) * h, 1 + rand(i * 3 + 2) * 9, 1);
    }
  } else if (kind === 'display') {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#162341');
    bg.addColorStop(.52, '#42387d');
    bg.addColorStop(1, '#100f35');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const y = 425 + i * 12;
      c.beginPath();
      c.moveTo(-10, y + 240);
      c.bezierCurveTo(90, y - 310, w * .55, y + 290, w + 20, y - 230);
      c.strokeStyle = i % 3 === 0 ? '#ffc48e' : '#7ab8ef';
      c.globalAlpha = .15 + i / 65;
      c.lineWidth = 2;
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = '#f4e9ff';
    c.textAlign = 'center';
    c.font = '500 20px system-ui';
    c.fillText('Tuesday, September 12', w / 2, 153);
    c.font = '600 105px system-ui';
    c.fillText('9:41', w / 2, 260);
    c.fillStyle = '#ece2ff';
    c.fillRect(192, 997, 128, 5);
  } else if (kind === 'die') {
    c.fillStyle = '#234653';
    c.fillRect(0, 0, w, h);
    const palettes = ['#bf7867','#caa877','#517e83','#856590','#578771','#a58c73'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) {
      const i = x + y * 6;
      const x0 = 21 + x * 79, y0 = 19 + y * 60;
      c.fillStyle = palettes[Math.floor(rand(i + 31) * palettes.length)];
      c.fillRect(x0, y0, 74, 55);
      c.fillStyle = '#25374d';
      for (let k = 0; k < 11; k++) c.fillRect(x0 + 3, y0 + 3 + k * 4.5, 36 + rand(i * 31 + k) * 31, 1.5);
      c.fillStyle = '#ead7ba';
      for (let k = 0; k < 12; k++) c.fillRect(x0 + 48 + rand(i * 13 + k) * 23, y0 + 5 + k * 4, 1.4, 2);
    }
    c.strokeStyle = '#e9b98e';
    c.lineWidth = 4;
    c.strokeRect(10, 10, 492, 492);
  } else {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, kind === 'battery' ? '#423e59' : '#27263b');
    bg.addColorStop(1, '#151728');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.fillStyle = '#c9bfda';
    c.font = '700 48px system-ui';
    c.fillText(kind === 'battery' ? 'Li-ion' : 'A17 PRO', w / 2, 238);
    c.font = '500 19px monospace';
    c.fillText(kind === 'battery' ? 'RECHARGEABLE BATTERY' : 'APPLICATION PROCESSOR', w / 2, 276);
    c.strokeStyle = '#655972';
    c.strokeRect(27, 27, 458, 458);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = i % 4 ? '#858094' : '#423e59';
      c.fillRect(86 + i * 8.5, 329, 2 + rand(i) * 2, 19);
    }
  }
  const map = new T.CanvasTexture(canvas);
  if (kind !== 'grain') map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function useFilmTextures() {
  return useMemo(() => ({
    grain: texture('grain'), display: texture('display'), battery: texture('battery'),
    package: texture('package'), die: texture('die'),
  }), []);
}
type Textures = ReturnType<typeof useFilmTextures>;

function Box({at, size, color, metal = .28, round = 0, bump, glow = 0}: {
  at: XYZ; size: XYZ; color: string; metal?: number; round?: number; bump?: T.Texture; glow?: number;
}) {
  const geometry = useMemo(() => round ? new RoundedBoxGeometry(...size, 3, round) : undefined,
    [size[0], size[1], size[2], round]);
  return <mesh position={at} geometry={geometry} castShadow receiveShadow>
    {!geometry && <boxGeometry args={size}/>}
    <meshStandardMaterial color={color} roughness={metal > .5 ? .32 : .47} metalness={metal}
      bumpMap={bump} bumpScale={bump ? .022 : 0} emissive={color} emissiveIntensity={glow}/>
  </mesh>;
}

function Plate({at, size, map, glow = 0}: {at: XYZ; size: [number, number]; map: T.Texture; glow?: number}) {
  return <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={size}/>
    <meshStandardMaterial map={map} roughness={.49} emissive="white" emissiveMap={map} emissiveIntensity={glow}/>
  </mesh>;
}

export function Batch({pieces, metal = .35, rough = .46, glow = 0}: {
  pieces: Piece[]; metal?: number; rough?: number; glow?: number;
}) {
  const mesh = useMemo(() => {
    const material = new T.MeshStandardMaterial({roughness: rough, metalness: metal, emissive: '#66ffe3', emissiveIntensity: glow});
    const m = new T.InstancedMesh(new T.BoxGeometry(), material, pieces.length);
    const matrix = new T.Matrix4(), color = new T.Color();
    pieces.forEach(([x,y,z,w,h,d,tint], n) => {
      matrix.makeScale(w,h,d).setPosition(x,y,z);
      m.setMatrixAt(n,matrix);
      m.setColorAt(n,color.set(tint ?? '#ffffff'));
    });
    m.receiveShadow = true;
    return m;
  }, [pieces,metal,rough,glow]);
  return <primitive object={mesh}/>;
}

function Ring({at, radius, tube, color, glow = 0}: {at: XYZ; radius: number; tube: number; color: string; glow?: number}) {
  return <mesh position={at} rotation={[-Math.PI / 2, 0, 0]}>
    <torusGeometry args={[radius,tube,8,48]}/>
    <meshStandardMaterial color={color} roughness={.31} metalness={.65} emissive={color} emissiveIntensity={glow}/>
  </mesh>;
}

function Cylinder({at, radius, height, color, glow = 0}: {at: XYZ; radius: number; height: number; color: string; glow?: number}) {
  return <mesh position={at} receiveShadow castShadow>
    <cylinderGeometry args={[radius,radius,height,56]}/>
    <meshStandardMaterial color={color} roughness={.31} metalness={.61} emissive={color} emissiveIntensity={glow}/>
  </mesh>;
}

const traces: Piece[] = [], components: Piece[] = [];
for (let i = 0; i < 54; i++) {
  const x = -.54 + rand(i * 7) * 1.26, z = -1.86 + rand(i * 7 + 1) * 1.62;
  const len = .08 + rand(i * 7 + 2) * .26;
  traces.push([x,.28,z,.012,.007,len,amber],[x+.07,.28,z+len/2,.15,.007,.011,copper]);
  if (i < 35 && (x < -.13 || z < -1.42 || z > -.69)) {
    components.push([x,.304,z,.075,.055,.066,i%4===0?'#d7c8a2':ink]);
    components.push([x-.039,.297,z,.019,.022,.065,'#cab5a4'],[x+.039,.297,z,.019,.022,.065,'#cab5a4']);
  }
}
const packagePins: Piece[] = [];
for (let i = 0; i < 22; i++) {
  const z = -1.38 + i * .032;
  packagePins.push([.068,.332,z,.073,.022,.016,amber],[.655,.332,z,.073,.022,.016,amber]);
}

export function Handset({mode, lift, maps}: {mode: 'closed'|'opening'|'inside'|'package'; lift: number; maps: Textures}) {
  return <>
    <Box at={[0,.099,0]} size={[2.36,.20,4.76]} color="#79778b" metal={.76} round={.16} bump={maps.grain}/>
    <Box at={[0,.188,0]} size={[2.27,.11,4.66]} color="#232239" round={.13} bump={maps.grain}/>
    <Box at={[-1.168,.206,-1.13]} size={[.07,.061,.26]} color="#b4a4bb" round={.024} metal={.72}/>
    <Box at={[-1.168,.206,-.71]} size={[.07,.061,.47]} color="#b4a4bb" round={.024} metal={.72}/>
    <Box at={[1.168,.206,-.75]} size={[.07,.064,.50]} color="#9f88ab" round={.025} metal={.72}/>
    <Box at={[0,.10,2.38]} size={[.40,.076,.034]} color="#171126" round={.032}/>
    <Box at={[0,.09,2.401]} size={[.25,.014,.025]} color="#a58b96"/>
    {[-1,1].flatMap(side => Array.from({length: 6},(_,i) => <Box key={side+':'+i}
      at={[side*(.44+i*.08),.10,2.372]} size={[.034,.026,.03]} color="#241e3d" round={.01}/>))}
    {mode !== 'closed' && <>
      <Box at={[0,.246,.96]} size={[1.91,.075,2.45]} color="#37324c" round={.08} bump={maps.grain}/>
      <Plate at={[0,.286,.96]} size={[1.73,2.22]} map={maps.battery} glow={.26}/>
      <Box at={[.38,.245,-1.00]} size={[1.04,.067,1.91]} color="#295553" round={.044} bump={maps.grain}/>
      <Box at={[-.43,.241,-1.09]} size={[.62,.06,1.69]} color="#2b5151" round={.03}/>
      <Batch pieces={traces} metal={.65}/>
      <Batch pieces={components}/>
      <Batch pieces={packagePins} metal={.67}/>
      {[[-.66,-1.81],[-.68,-1.27],[-.22,-1.57]].map(([x,z]) => <group key={z}>
        <Box at={[x,.28,z]} size={[.49,.11,.49]} color="#655d75" metal={.65} round={.065}/>
        <Cylinder at={[x,.354,z]} radius={.205} height={.065} color="#3c3f62"/>
        <Ring at={[x,.389,z]} radius={.163} tube={.021} color="#8586ad"/>
        <Cylinder at={[x,.392,z]} radius={.139} height={.024} color="#293662" glow={.18}/>
        <Ring at={[x,.409,z]} radius={.082} tube={.009} color="#5b5da1"/>
      </group>)}
      {[-1,1].flatMap(x => [-1.97,-.28,1.74,2.02].map(z => <group key={x+':'+z}>
        <Cylinder at={[x,.254,z]} radius={.042} height={.039} color="#c5a9a1"/>
        <Box at={[x,.275,z]} size={[.056,.004,.010]} color="#38293e"/>
      </group>))}
      <Box at={[.36,.305,-1.04]} size={[.64,.066,.75]} color="#50425a" round={.036}/>
      <Box at={[.36,.346,-1.04]} size={[.55,.047,.69]} color="#ae7a62" round={.022}/>
      <Plate at={[.36,.371,-1.04]} size={[.52,.64]} map={maps.die} glow={.32}/>
      <group position={[0,mode === 'package' ? lift*.32 : 0,mode === 'package' ? -lift*.59 : 0]}>
        <Box at={[.36,.40,-1.04]} size={[.59,.061,.73]} color={ink} round={.028} bump={maps.grain}/>
        <Plate at={[.36,.433,-1.04]} size={[.55,.69]} map={maps.package} glow={.35}/>
      </group>
      <Box at={[.73,.29,-.04]} size={[.45,.038,.13]} color="#965637" round={.015}/>
      <Box at={[-.44,.271,2.05]} size={[.83,.07,.23]} color="#333445" round={.033}/>
    </>}
    {(mode === 'closed' || mode === 'opening') && <group position={[-1.1,.292,0]} rotation={[0,0,mode === 'opening' ? lift*1.86 : 0]}>
      <Box at={[1.1,0,0]} size={[2.23,.153,4.58]} color="#24253d" round={.12} bump={maps.grain}/>
      <Box at={[1.1,.075,0]} size={[2.09,.035,4.44]} color="#3e3a61" round={.10} metal={.62}/>
      <Plate at={[1.1,.095,0]} size={[2.02,4.31]} map={maps.display} glow={.69}/>
      <Box at={[1.1,.102,-1.95]} size={[.37,.02,.111]} color="#1b142d" round={.045}/>
    </group>}
  </>;
}

const diePieces: Piece[] = [], dieWires: Piece[] = [];
for (let z = 0; z < 12; z++) for (let x = 0; x < 17; x++) {
  const i = x+z*17, a = (x-8)*.338, b = (z-5.5)*.306;
  const tints = ['#754e79','#447b84','#497c77','#936f57','#a56e67','#736181'];
  diePieces.push([a,.128,b,.304,.04,.267,tints[Math.floor(rand(i+51)*6)]]);
  for (let k=0;k<7;k++) dieWires.push([a,.154,b-.12+k*.04,.15+rand(i*13+k)*.12,.011,.009,i%5===0?'#f4b777':'#a5a3c4']);
}
export function Die({maps}: {maps: Textures}) {
  return <>
    <Box at={[0,-.074,0]} size={[6.31,.22,4.23]} color="#4d3962" metal={.55} round={.05} bump={maps.grain}/>
    <Plate at={[0,.043,0]} size={[6.22,4.14]} map={maps.die} glow={.46}/>
    <Box at={[0,.060,0]} size={[5.89,.098,3.83]} color="#475c73" metal={.42} round={.027}/>
    <Batch pieces={diePieces}/>
    <Batch pieces={dieWires} metal={.67}/>
  </>;
}

const wireLevels: Piece[][] = [[],[],[],[]];
const vias: Piece[] = [];
for(let l=0;l<4;l++) {
  const y=.59+l*.60;
  for(let i=-15;i<=15;i++) {
    const color = ['#b28267','#78929b','#b87150','#bd977c'][l];
    const w=.061+(i%3===0?.053:0);
    for(let seg=0;seg<5;seg++) {
      const off=(seg-2)*2.14 + (rand(i*11+seg+l*251)-.5)*.25;
      const len=1.72+rand(i*39+seg+l*245)*.26;
      const row=i*.36;
      wireLevels[l].push(l%2?[row,y,off,w,.11,len,color]:[off,y,row,len,.10,w,color]);
    }
  }
  if(l>0) for(let i=0;i<155;i++) {
    const x=Math.round((rand(i*19+l*71)-.5)*27)*.36;
    const z=Math.round((rand(i*23+l*81)-.5)*27)*.36;
    if(Math.abs(x)<.49 && Math.abs(z)<.61) continue;
    vias.push([x,y-.299,z,.085,.51,.085,i%4?'#a98371':'#f2b582']);
  }
}
const cells: Piece[] = [];
for(let i=-20;i<=20;i++) for(let j=-22;j<=22;j++) {
  cells.push([i*.255,.085,j*.23,.164,.087,.150,(i+j)%4?'#375d77':'#45547a']);
  cells.push([i*.255,.154,j*.23,.06,.092,.167,(i+j)%5?'#786283':'#bb7e6f']);
}
const cutWires = wireLevels.map((layer,i) => layer.flatMap((piece): Piece[] => {
  const [, , z, , , d] = piece;
  const limit = .64 + (3-i)*.39;
  const start = z-d/2;
  if (start >= limit) return [];
  if (z+d/2 <= limit) return [piece];
  return [[piece[0],piece[1],(start+limit)/2,piece[3],piece[4],limit-start,piece[6]]];
}));
const cutVias = vias.filter(([,y,z]) => z < .64+(2.7-y)*.73);
const groundVias = cutVias.filter(([,y]) => y < .95);

export function Routes({separation, level, cutaway}: {separation: number; level: number; cutaway: boolean}) {
  return <>
    <Box at={[0,-.17,0]} size={[12,.35,12]} color="#3b3865"/>
    <Batch pieces={cells}/>
    {(cutaway ? cutWires : wireLevels).map((levelPieces,i) => <group key={i} position={[0,separation*i*.32,0]}>
      {i<=level && <Batch pieces={levelPieces} metal={.64} rough={.36}/>}
    </group>)}
    {separation === 0 && <Batch pieces={cutaway ? (level === 1 ? groundVias : cutVias) : vias} metal={.49}/>}
  </>;
}

const tileFins: Piece[] = [], tileGates: Piece[] = [], tileContacts: Piece[] = [];
for(let i=-10;i<=10;i++) for(let j=-11;j<=11;j++) {
  if (Math.abs(i)<2 && Math.abs(j)<2) continue;
  const x=i*.93,z=j*.8;
  tileFins.push([x,.14,z,.81,.27,.075,teal]);
  tileGates.push([x,.34,z,.17,.35,.37,i%3===0?'#c18969':'#8e719e']);
  for(const dx of [-.30,.30]) tileContacts.push([x+dx,.22,z,.16,.32,.17,'#7882a7']);
}
export function Transistor({progress, state, array}: {progress: number; state: 'plain'|'gate'|'off'|'on'; array: boolean}) {
  const gate = state !== 'plain';
  const powered = state === 'on' && progress > .20;
  const g = powered ? .54 : .08;
  return <>
    <Box at={[0,-.224,0]} size={[array?23:11,.45,array?23:11]} color="#3b426b" metal={.34}/>
    {array && <><Batch pieces={tileFins}/><Batch pieces={tileGates}/><Batch pieces={tileContacts}/></>}
    <Box at={[0,.012,0]} size={[4.25,.085,2.7]} color="#5a5b85" metal={.38} round={.024}/>
    <Box at={[0,.305,0]} size={[3.49,.52,.212]} color={state==='off' ? '#2d8394' : powered ? '#97ffe5' : cyan} metal={.20} round={.035} glow={powered?.82:state==='off'?.025:.12}/>
    {[-1,1].map(side => <group key={side}>
      <Box at={[side*1.37,.31,0]} size={[.78,.47,.68]} color="#397b94" round={.10}/>
      <Box at={[side*1.39,.69,0]} size={[.46,.41,.45]} color="#9c97bb" metal={.75} round={.046}/>
      <Box at={[side*1.39,.925,0]} size={[.56,.088,.55]} color="#ccc1d1" metal={.69} round={.02}/>
    </group>)}
    {gate && <group position={[0,state==='gate' ? 1.48*(1- Math.min(1,progress*2.45))**3 : 0,0]}>
      <Box at={[0,.304,-.173]} size={[.69,.49,.13]} color="#f2b26c" metal={.63} round={.013} glow={g}/>
      <Box at={[0,.304,.173]} size={[.69,.49,.13]} color="#e29758" metal={.63} round={.013} glow={g}/>
      <Box at={[0,.626,0]} size={[.69,.12,.493]} color="#f6b97c" metal={.60} round={.018} glow={g}/>
      <Box at={[0,.842,0]} size={[.26,.32,.26]} color="#db9861" metal={.62} round={.012} glow={g}/>
      <Box at={[0,1.018,0]} size={[.36,.054,.39]} color="#ffd5a6" metal={.59} round={.015} glow={g}/>
    </group>}
    {powered && Array.from({length: 8},(_,i) => {
      const x=-1.6 + ((progress*2.8+i/8)%1)*3.2;
      if (Math.abs(x)<.38) return null;
      return <mesh position={[x,.53,.085]} key={i}><sphereGeometry args={[.047,10,6]}/>
        <meshBasicMaterial color="#adffe5" toneMapped={false}/></mesh>;
    })}
  </>;
}

const dies: Piece[] = [], scribes: Piece[] = [];
for (let i=-11;i<=11;i++) for (let j=-11;j<=11;j++) {
  const x=i*.45,z=j*.47;
  if (Math.hypot(Math.abs(x)+.22,Math.abs(z)+.23)>4.89) continue;
  dies.push([x,.105,z,.416,.022,.425,['#4a7594','#876a9b','#738ca3','#496e83','#b47d99'][Math.floor(rand(i*19+j*71)*5)]]);
  for(let k=0;k<5;k++) scribes.push([x,.120,z-.153+k*.067,.35,.006,.014,k%2?'#ada3b1':'#ba849c']);
}
const etched: Piece[] = [];
for(let i=-12;i<=12;i++) for(let j=-8;j<=8;j++) {
  const x=i*.36,z=j*.37;
  etched.push([x,.125,z,.27,.20,.087,j%2?'#bb8071':'#b79c81']);
  etched.push([x+.08,.155,z+.109,.079,.27,.126,'#745a95']);
}
export function Fab({mode, progress}: {mode: 'exposure'|'etch'|'wafer'; progress: number}) {
  if(mode==='etch') return <>
    <Box at={[0,-.21,0]} size={[10,.43,7]} color="#4d467b" round={.051}/>
    <Batch pieces={etched}/>
    <Box at={[0,.293,-1.42-progress*2.5]} size={[9,.12,2.48]} color="#664a9d" metal={.38} round={.034} glow={.16}/>
    <Box at={[0,.348,-.18-progress*2.5]} size={[8.95,.021,.05]} color="#c198ff" glow={1.18}/>
  </>;
  const exposureZ = -2.6+progress*5.2;
  return <>
    <Cylinder at={[0,-.26,0]} radius={5.48} height={.24} color="#3c4568"/>
    <Cylinder at={[0,-.05,0]} radius={5.08} height={.27} color="#656689"/>
    <Ring at={[0,.091,0]} radius={4.98} tube={.032} color="#af90c3"/>
    <Batch pieces={dies} metal={.54}/>
    <Batch pieces={scribes} metal={.61}/>
    {mode==='exposure' && <>
      <Box at={[0,2.50,exposureZ]} size={[3.2,.55,1.2]} color="#53617f" metal={.67} round={.11}/>
      <Box at={[0,2.19,exposureZ]} size={[2.54,.14,.39]} color="#c09dff" glow={1.75} round={.046}/>
      <Box at={[0,.151,exposureZ]} size={[2.64,.018,.38]} color="#d18cff" glow={1.55}/>
      <mesh position={[0,1.17,exposureZ]}>
        <boxGeometry args={[2.5,2.05,.36]}/>
        <meshBasicMaterial color="#bd6aff" opacity={.16} transparent depthWrite={false} side={T.DoubleSide}/>
      </mesh>
      <pointLight position={[0,.72,exposureZ]} color="#bd78ff" intensity={20} distance={6}/>
    </>}
  </>;
}
