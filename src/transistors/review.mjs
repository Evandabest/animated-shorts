import {readFileSync, mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';

const timing = JSON.parse(readFileSync('src/transistors/timing.json','utf8'));
const build = 'voice/build/BillionsOfTransistors/v11/assets';
const dir = resolve('out/BillionsOfTransistors/v11',process.argv[2] ?? 'stills');
const subset = new Set(process.argv.slice(3));
mkdirSync(dir,{recursive:true});
const serveUrl = await bundle({entryPoint:resolve('src/transistors/index.ts'),publicDir:resolve(build)});
const configuration = {browserExecutable:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',chromiumOptions:{gl:'angle'}};
const browser = await openBrowser('chrome',configuration);
try {
  const inputProps = {silent:true};
  const composition = await selectComposition({serveUrl,id:'BillionsOfTransistors',inputProps,puppeteerInstance:browser});
  const wanted = timing.shots.filter(shot=>!subset.size || subset.has(shot.id));
  await Promise.all(Array.from({length:2},async (_,worker)=>{
    for(let i=worker; i<wanted.length; i+=2) {
      const shot=wanted[i], frame=Math.round((shot.start+shot.end)*15);
      await renderStill({serveUrl,composition,inputProps,frame,scale:.4,imageFormat:'jpeg',
        output:resolve(dir,String(timing.shots.indexOf(shot)+1).padStart(2,'0')+'-'+shot.id+'.jpg'),puppeteerInstance:browser});
      console.log(shot.id,frame);
    }
  }));
} finally {
  await browser.close({silent:false});
}
