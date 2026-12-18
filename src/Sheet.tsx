import React from 'react';
import { AbsoluteFill, Composition, registerRoot } from 'remotion';
import { charTexture, setLook, CharSpec } from './draw';
import * as C from './chars';
const L: [string, CharSpec][] = [['you', C.YOU], ['you mug', { ...C.YOU, propR: 'mug', armR: 1.2, bendR: 60, eyes: 'arc', mouth: 'smile' }], ['greg', C.GREG], ['clerk', C.CLERK], ['boss', { ...C.BOSS, propR: 'telescope', armR: 1.6 }], ['driver', C.DRIVER], ['lady', C.LADY], ['kid', C.KID], ['dad', C.DAD], ['you shock', { ...C.YOU, eyes: 'ring', mouth: 'open', brow: -0.6, armL: 2.2, armR: 2.2, sweat: true }], ['phone', { ...C.KID, propR: 'phone', armR: 1.2 }], ['paper', { ...C.DRIVER, propR: 'paper', armR: 1.2 }]];
const S: React.FC = () => { setLook('locked', false); return <AbsoluteFill style={{ background: '#8FB0C0', flexDirection: 'row', flexWrap: 'wrap' }}>{L.map(([n, s]) => <div key={n} style={{ width: 400 }}><img src={(charTexture(s).image as HTMLCanvasElement).toDataURL()} style={{ width: 400 }} />{n}</div>)}</AbsoluteFill>; };
registerRoot(() => <Composition id="Sheet" component={S} width={1600} height={1650} fps={30} durationInFrames={1} />);
