// node render.mjs stills <dir> t1,t2,...      full-size PNG checks
// node render.mjs video <out.mkv> [workers] [firstFrame] [endFrame]   lossless-ish picture, 4 sub-frames per frame = real motion blur
import {createRequire} from 'module';import {spawn} from 'child_process';import {fileURLToPath} from 'url';import fs from 'fs';import path from 'path';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright')}catch{pw=require('/opt/node22/lib/node_modules/playwright')}
const here=path.dirname(fileURLToPath(import.meta.url)),FPS=60,SUB=4;
const [mode,out,arg,FROM=0,TO=1104]=process.argv.slice(2);
const open=async()=>{const b=await pw.chromium.launch({args:['--allow-file-access-from-files','--force-color-profile=srgb']});const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});p.on('pageerror',e=>{console.error('PAGE ERROR',e.message);process.exitCode=1});await p.goto('file://'+here+'/index.html');await p.evaluate(()=>window.ready);return[b,p]};
if(mode==='stills'){fs.mkdirSync(out,{recursive:true});const[b,p]=await open();for(const t of arg.split(',').map(Number)){await p.evaluate(t=>seek(t),t);await p.screenshot({path:`${out}/s_${t.toFixed(2).padStart(5,'0')}.png`})}await b.close()}
else{const n=+(arg||4),first=+FROM,total=+TO,per=Math.ceil((total-first)/n);const t0=Date.now();let done=0;
 const parts=await Promise.all(Array.from({length:n},async(_,w)=>{const a=first+w*per,z=Math.min(total,a+per),f=`${out}.part${w}.mkv`;const[b,p]=await open();
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(FPS*SUB),'-c:v','mjpeg','-i','-','-vf',`tmix=frames=${SUB},select='eq(mod(n,${SUB}),${SUB-1})',setpts=N/(${FPS}*TB)`,'-r',String(FPS),'-c:v','ffv1','-pix_fmt','yuv444p',f],{stdio:['pipe','inherit','inherit']});
  for(let i=a;i<z;i++){for(let s=0;s<SUB;s++){await p.evaluate(t=>seek(t),(i+(s/SUB)*.5)/FPS);const buf=await p.screenshot({type:'jpeg',quality:100});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}if(++done%60===0)console.log(done+'/'+total,((Date.now()-t0)/1000|0)+'s')}
  ff.stdin.end();const code=await new Promise(r=>ff.on('close',r));if(code)throw Error('ffmpeg '+code);await b.close();return f}));
 fs.writeFileSync(out+'.txt',parts.map(f=>`file '${path.resolve(f)}'`).join('\n'));
 await new Promise((r,j)=>spawn('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',out+'.txt','-c','copy',out],{stdio:'inherit'}).on('close',c=>c?j(Error('concat')):r()));
 for(const f of parts)fs.unlinkSync(f);fs.unlinkSync(out+'.txt')}
