// Node VM integration checks; SDK, DOM, Canvas and WebAudio are controlled doubles.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const documentPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'v5', 'index.html'));
const root = path.dirname(documentPath);
const html = fs.readFileSync(documentPath,'utf8');
// index.html runs the engine, then each data/chN.js, then the inline RYW.start(); the VM runs them in the same order.
const scripts = [...html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)].map(m=>m[1]?{file:'v5/'+m[1],code:fs.readFileSync(path.join(root,m[1]),'utf8')}:{file:'v5/index.html',code:m[2]});
assert(scripts.length>=3&&scripts.some(s=>s.file==='v5/data/ch1.js'),'index.html loads data/ch1.js');
// R627: the prologue room shows a fan (R625), so the walkable own room has the same drawn fan.
{const ch1=scripts.find(s=>s.file==='v5/data/ch1.js').code,room=ch1.slice(ch1.indexOf('maps.room='),ch1.indexOf('maps.room=')+1500);assert(/object\('fan','fan'/.test(room),'the own room has a fan');assert(html.includes("if(o.kind==='fan')drawRoomFan(o.x*TILE,o.foot)"),'a fan object is drawn with drawRoomFan');}
// R636: pond ripples were one straight light dash per tile at the same place, so they lined up like the road's centre line. Each tile now has a small wave set at one of three places.
{const g=(html.match(/if\(tile==='~'\)\{[^}]*\}/)||[''])[0];assert(g,'ground() draws pond tiles');assert(!g.includes("'#a5c4bd'"),'the old straight light dash is gone');assert((g.match(/'#8fb3b2'/g)||[]).length===3,'each pond tile draws a three-step wave');assert(/%3\*5/.test(g)&&/%3\*6/.test(g),'the wave place changes with the tile');}
// R634: the prologue room has a cross window, so the walkable own room has one on its wall too (only that room), with the same night sky (#152e46) and moon.
{assert(/function drawRoomWindow\(x,y\)\{/.test(html),'the room window is drawn by drawRoomWindow');assert(html.includes('if(m.window)drawRoomWindow(m.window[0],m.window[1]);'),'a map with window draws it');{const c=scripts.find(s=>s.file==='v5/data/ch1.js').code;assert(/maps\.room=\{[^\n]*window:\[334,16\]/.test(c),'the own room has the window');assert((c.match(/window:\[/g)||[]).length===1,'only the own room has a window');}assert(/function drawRoomWindow\(x,y\)\{[^}]*'#152e46'[^}]*'#efdcae'/.test(html),'the room window shows the prologue night sky and moon');}
// R650: the prologue close-up and the walkable own room show the same wall clock (interior 14), round rug (11) and potted plant (13).
{const f=(html.match(/function drawRoomScene\(\)\{.*/)||[''])[0];assert(f,'drawRoomScene() is in index.html');const c=scripts.find(s=>s.file==='v5/data/ch1.js').code,room=(c.match(/maps\.room=\{[\s\S]*?portals:/)||[''])[0];for(const [n,i] of [['clock',14],['rug',11],['plant',13]]){assert(new RegExp("object\\('"+n+"','interior',"+i+",").test(room),'the own room has the '+n);assert(f.includes("sprite('interior',"+i+","),'the prologue room draws the '+n);}assert(f.indexOf("sprite('interior',11,")<f.indexOf("sprite('ryosei'"),'the rug is drawn under the hero');}
// R652: the prologue close-up has the own room's bookshelf (interior 2) on the wall right of the window, and neither the window, the desk nor the TV covers it (alpha boxes of the 230x231 frames, measured from v5/assets/interior).
{const f=(html.match(/function drawRoomScene\(\)\{.*/)||[''])[0],c=scripts.find(s=>s.file==='v5/data/ch1.js').code,room=(c.match(/maps\.room=\{[\s\S]*?portals:/)||[''])[0];assert(/object\('shelf','interior',2,/.test(room),'the own room has the shelf');const sp=i=>{const m=f.match(new RegExp("sprite\\('interior',"+i+",(\\d+),(\\d+),(\\d+),(\\d+)\\)"));assert(m,'the prologue room draws interior '+i);return m.slice(1).map(Number);},inset={1:[14,35,214,226],2:[35,24,193,226],3:[31,51,198,226]},box=i=>{const [x,y,w,h]=sp(i),s=Math.min(w/230,h/231),l=x-115*s,t=y-231*s,b=inset[i];return [l+b[0]*s,t+b[1]*s,l+b[2]*s,t+b[3]*s];},hit=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];const shelf=box(2),win=(f.match(/rect\((\d+),(\d+),(\d+),(\d+),'#152e46'\)/)||[]).slice(1).map(Number);assert(win.length===4,'the prologue room has its window');assert(!hit(shelf,[win[0],win[1],win[0]+win[2],win[1]+win[3]]),'the window does not cover the shelf');assert(!hit(shelf,box(1)),'the desk does not cover the shelf');assert(!hit(shelf,box(3)),'the TV does not cover the shelf');assert(shelf[0]>win[0]+win[2],'the shelf stands right of the window, as in the own room');assert(shelf[2]<=540,'the shelf stays inside the 540px stage');}
// R775: the prologue close-up window had no frame and looked like a flat navy board; it has a frame (#3f5552, like drawRoomWindow) around the glass and a wooden sill under it, and the frame stays left of the bookshelf (x 430).
{const f=(html.match(/function drawRoomScene\(\)\{.*/)||[''])[0],num=re=>(f.match(re)||[]).slice(1).map(Number);const win=num(/rect\((\d+),(\d+),(\d+),(\d+),'#152e46'\)/),fr=num(/rect\((\d+),(\d+),(\d+),(\d+),'#3f5552'\)/),sill=num(/rect\((\d+),(\d+),(\d+),(\d+),'#9a7652'\)/);assert(win.length===4&&fr.length===4,'the prologue window has a frame');assert(f.indexOf("'#3f5552'")<f.indexOf("'#152e46'"),'the frame is drawn under the glass');assert(fr[0]<win[0]&&fr[1]<win[1]&&fr[0]+fr[2]>win[0]+win[2]&&fr[1]+fr[3]>win[1]+win[3],'the frame shows on every side of the glass');assert(sill.length===4&&sill[1]<=fr[1]+fr[3]&&sill[1]+sill[3]>fr[1]+fr[3]&&sill[0]<fr[0]&&sill[0]+sill[2]>fr[0]+fr[2],'a sill sits under the frame and is wider than it');assert(Math.max(fr[0]+fr[2],sill[0]+sill[2])<430,'the frame and sill stay left of the bookshelf');assert(sill[1]+sill[3]<283,'the sill stays above the desk top');}
// R782: the walkable own room's window has the same wooden sill as the prologue close-up (R775), under the frame and above the skirting (wall ends at y 96).
{const s=(html.match(/function drawRoomWindow\(x,y\)\{.*/)||[''])[0];const m=s.match(/rect\(x-(\d+),y\+(\d+),(\d+),(\d+),'#9a7652'\)/);assert(m,'the room window has a wooden sill');const [l,top,w,h]=m.slice(1).map(Number);assert(l>=32&&w-l>=32,'the sill is as wide as the frame');assert(top>=64&&top<=72,'the sill sits at the bottom of the frame');assert(16+top+h+2<=96,'the sill stays on the wall above the skirting');assert(s.includes("'#5e4630'"),'the sill has the same dark edge as the prologue sill');}
// R783: the phone band repaints at once when the screen, map, talk box or window changes, not only every 6th frame, so it never keeps the old scene's colour after a battle.
{const s=(html.match(/function drawBackdrop\(\)\{.*/)||[''])[0];assert(/const key=g\.screen\+'\|'\+g\.map/.test(s),'drawBackdrop keys on the screen and map');assert(/\$\('dialogue'\)\.hidden/.test(s.slice(0,260))&&/\$\('modal'\)\.hidden/.test(s.slice(0,260)),'drawBackdrop keys on the talk box and window');assert(s.includes('++backdropFrame%6&&key===backdropKey'),'drawBackdrop skips frames only while nothing changed');}
// R634: ground() draws the room window, so the tests that lift ground() out of index.html bring drawRoomWindow() along (its moon goes through rect()).
function roomWindowSrc(){const s=(html.match(/function drawRoomWindow\(x,y\)\{.*/)||[''])[0];assert(s,'drawRoomWindow() is in index.html');return 'function ellipse(x,y,rx,ry,c){rect(x-rx,y-ry,rx*2,ry*2,c);}\n'+s+'\n';}
const result=[];
// R605: fillRect records these plate colours by name (one Map lookup instead of five string checks per rectangle).
const FILL_TAGS=new Map([['#0b1f3ce0','summonplate'],['#1f2a44e6','plate'],['#244b49ee','tag'],['#98a27f','paving'],['#e7d29f','exitplate'],['#4f7fa6','calmtv'],['#2b2a2a','calmeye'],['#d9837a','calmnose']]);
// R605: each script is compiled once (vm.Script) and run in every runtime's new context, instead of compiling 600KB again for each of the ~340 runtimes.
// Decode the shipped RGBA PNGs so collision tests use actual alpha, not rectangles.
const decoded=new Map();
function pngPixels(file){
 if(decoded.has(file))return decoded.get(file);
 const b=fs.readFileSync(file),width=b.readUInt32BE(16),height=b.readUInt32BE(20);
 assert.equal(b[24],8);assert.equal(b[25],6);const chunks=[];
 for(let at=8;at<b.length;){const len=b.readUInt32BE(at),type=b.toString('ascii',at+4,at+8);if(type==='IDAT')chunks.push(b.subarray(at+8,at+8+len));at+=12+len;}
 const raw=require('node:zlib').inflateSync(Buffer.concat(chunks)),stride=width*4,data=Buffer.alloc(stride*height);
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;};
 for(let y=0;y<height;y++){const mode=raw[y*(stride+1)];for(let x=0;x<stride;x++){const a=x>=4?data[y*stride+x-4]:0,b=y?data[(y-1)*stride+x]:0,c=y&&x>=4?data[(y-1)*stride+x-4]:0;data[y*stride+x]=(raw[y*(stride+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][mode])&255;}}
 decoded.set(file,{data});return {data};
}

// R851: scanAlpha() finds the band's left and right edges column by column (it stops at the first opaque column from each side) instead of reading every pixel of the band; the band and top stay the same as the full row-by-row scan on the shipped PNGs.
{const src=(html.match(/function scanAlpha\(img,entry\)\{.*/)||[''])[0];assert(src,'scanAlpha() is in index.html');assert(src.includes('col=x=>{for(let y=from;y<=bottom;y++)'),'scanAlpha reads the band column by column');
 const files=['props','interior','buildings','npc','npc2','neon','summons'].flatMap(d=>fs.existsSync(path.join(root,'assets',d))?fs.readdirSync(path.join(root,'assets',d)).filter(f=>/\.png$/.test(f)).slice(0,12).map(f=>path.join(root,'assets',d,f)):[]);let checked=0;
 for(const file of files){const b=fs.readFileSync(file);if(b[24]!==8||b[25]!==6)continue;const w=b.readUInt32BE(16),h=b.readUInt32BE(20),data=pngPixels(file).data;
  const scan=new Function('document',src+'\nreturn scanAlpha;')({createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data})})})});const entry={};scan({naturalWidth:w,naturalHeight:h},entry);
  const solid=(x,y)=>data[(y*w+x)*4+3]>80;let bottom=-1,top=-1;for(let y=h-1;y>=0&&bottom<0;y--)for(let x=0;x<w;x++)if(solid(x,y)){bottom=y;break;}for(let y=0;y<h&&top<0;y++)for(let x=0;x<w;x++)if(solid(x,y)){top=y;break;}
  let left=w,right=0;const from=Math.max(0,bottom-Math.max(8,Math.floor(h*.16)));for(let y=from;y<=bottom;y++)for(let x=0;x<w;x++)if(solid(x,y)){left=Math.min(left,x);right=Math.max(right,x);}
  const want={};if(bottom>=0&&right>=left)want.band={left:left/w,right:(right+1)/w,top:from/h,bottom:(bottom+1)/h};if(top>=0)want.top=top/h;assert.deepEqual(entry,want,'scanAlpha gives the same band as the full scan: '+path.relative(root,file));checked++;}
 assert(checked>=30,'scanAlpha was compared on '+checked+' PNGs');}
result.push('R851: 絵の足元の帯を列ごとに調べても、全部の点を調べた時と同じ帯になる PASS');
// R852: frameFor() reuses the 'row_col' names it made once, and the battle waves use a sin/cos table per x and per row; both give the same frames and the same wave heights as before.
{const fk=(html.match(/const FRAME_KEYS=\[\];function frameKey\(cols,index\)\{.*/)||[''])[0];assert(fk,'frameKey() is in index.html');const frameKey=new Function(fk+'\nreturn frameKey;')();
 for(const cols of [1,2,3,4,5,6,8])for(const i of [0,1,2,3,5,7,8,11,15,23,24,63,'3','10',1.5,undefined])assert.equal(frameKey(cols,i),Math.floor(i/cols)+'_'+i%cols,'frameKey gives the old name for '+cols+'/'+i);
 const b=(html.match(/function drawBattle\(\)\{.*/)||[''])[0];assert(b.includes('yy=y+(WAVE_SIN[i]*ca+WAVE_COS[i]*sa)*17'),'the battle waves use the sin/cos table');assert(/const WAVE_SIN=\[\],WAVE_COS=\[\];for\(let x=0;x<=W;x\+=12\)\{WAVE_SIN\.push\(Math\.sin\(x\/75\)\);WAVE_COS\.push\(Math\.cos\(x\/75\)\);\}/.test(html),'the table holds sin and cos of x/75 for every 12px');
 let worst=0;for(const t of [0,16,1234.5,98765,3600000])for(let y=0;y<960+24;y+=12){const a=t/650+y/60,sa=Math.sin(a),ca=Math.cos(a);for(let x=0;x<=540;x+=12)worst=Math.max(worst,Math.abs((Math.sin(x/75)*ca+Math.cos(x/75)*sa)*17-Math.sin(x/75+t/650+y/60)*17));}
 assert(worst<1e-6,'the waves stay where they were (largest gap '+worst+'px)');}
result.push('R852: フレームの名前と戦いの波の高さが、速くした後も前と同じ PASS');
async function runtime({saved=new Map(),missing=false,brokenStorage=false,seed=7,sdk=false,holdLoad=false,loadError=false,rawSave='',holdSave=false,initialPause=false,missingFiles=[],omitWords=false,omitProto=false,omitOutGame=false,search='',capacitor=null,musicLedger,musicDurations={}}={}) {
  const sources=[];const listeners = {}, els = new Map(), draws=[], imageLog=[], imageAlpha=[], imageX=[], requests=[], canvasCalls=[], windowListeners={}, calls=[], saves=[], audio=[];
  const host={enabled:false}; let resolveLoad, rejectLoad, resolveSave;
  const loadPromise=new Promise((resolve,reject)=>{resolveLoad=resolve;rejectLoad=reject});
  // Draw calls are not recorded: a long simulated walk issues millions of them.
  const noop=()=>{};
  // R605: the context is a plain object (fast own-property reads and writes); any other name falls through to a Proxy prototype that answers noop, as the old Proxy did.
  const context2d = Object.setPrototypeOf({getImageData:()=>pngPixels(root+'/'+(draws[draws.length-1][0].src??draws[draws.length-1][0].from)),createRadialGradient(...a){canvasCalls.push(['radial',...a]);if(canvasCalls.length>4000)canvasCalls.splice(0,2000);return {addColorStop(){}};},createLinearGradient:()=>({addColorStop(){}}),measureText(t){return {width:String(t).length*(parseFloat(this.font)||10)};},fillRect(...a){const k=FILL_TAGS.get(this.fillStyle);if(k){canvasCalls.push([k,...a]);if(k!=='summonplate'&&canvasCalls.length>4000)canvasCalls.splice(0,2000);}},strokeText(...a){canvasCalls.push(['strokeText',...a]);if(canvasCalls.length>4000)canvasCalls.splice(0,2000);},fillText(...a){canvasCalls.push(['fillText',...a]);if(/^[↑↓]$|^(うえへ|したへ|そとへ)$/.test(a[0]))canvasCalls.push(['signcolor',a[0],this.fillStyle]);if(/^[↑↓←→]$|^(うえへ|したへ|そとへ|上へ|下へ|外へ|こうえん|公園|ミナモ)$/.test(a[0]))canvasCalls.push(['signfont',a[0],this.font,this.fillStyle]);if(canvasCalls.length>4000)canvasCalls.splice(0,2000);},drawImage(...a){draws[0]=a;const src=a[0]?.src??a[0]?.from;/* R785: a frame cleaned on load is a canvas that keeps its file in .from */if(/numberperson|\/props\/|\/buildings\/|\/enemies\/|\/bugking\/|\/ryosei\//.test(String(src))){canvasCalls.push(['drawImage',src,...a.slice(1)]);if(canvasCalls.length>4000)canvasCalls.splice(0,2000);}imageLog.push(a[0].src??a[0].from);imageAlpha.push(this.globalAlpha??1);if(imageAlpha.length>4000)imageAlpha.splice(0,2000);imageX.push(a[1]);if(imageX.length>4000)imageX.splice(0,2000);if(imageLog.length>4000)imageLog.splice(0,2000);},moveTo(...a){if(this.fillStyle==='#1f2a44e6')canvasCalls.push(['platemove',...a]);},lineTo(...a){if(this.fillStyle==='#1f2a44e6')canvasCalls.push(['plateline',...a]);}}, new Proxy({}, {get(){return noop}}));
  class El {
    constructor(id=''){this.id=id;this.style={};this.dataset={};this.listeners={};this.hidden=false;this.disabled=false;this.textContent='';this.children=[];this.tagName='DIV';this.value=id==='name-input'?'ソラ':'';this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x),toggle:(x,on)=>on?this.classes.add(x):this.classes.delete(x)};}
    addEventListener(n,f){(this.listeners[n]??=[]).push(f)}
    getContext(){return context2d}
    replaceChildren(){this.children=[]}
    appendChild(el){if(el.parentNode)el.parentNode.children=el.parentNode.children.filter(c=>c!==el);el.parentNode=this;this.children.push(el);return el}
    getBoundingClientRect(){const s=Math.min(sandbox.window.innerWidth/540,sandbox.window.innerHeight/960);return {left:(sandbox.window.innerWidth-540*s)/2,top:(sandbox.window.innerHeight-960*s)/2,width:540*s,height:960*s}}
    setPointerCapture(){}
    setAttribute(n,v){(this.attrs??={})[n]=String(v)}
    getAttribute(n){return this.attrs?.[n]??null}
    focus(){document.activeElement=this}
    select(){}
    contains(el){return this.children.includes(el)}
    closest(selector){if(selector==='[data-cmd]')return this.dataset.cmd?this:null;if(selector==='button,input')return ['BUTTON','INPUT'].includes(this.tagName)?this:null;return this}
    click(){this.onclick?.({target:this})}
  }
  for(const match of html.matchAll(/<([a-z]+)[^>]*?id="([^"]+)"/g)){const e=new El(match[2]);e.tagName=match[1].toUpperCase();els.set(match[2],e);}
  const buttons=['attack','create','summon','item','run'].map(cmd=>{const e=new El(cmd);e.tagName='BUTTON';e.dataset.cmd=cmd;return e;});
  els.get('commands').children=buttons;
  // Command buttons rely on the click bubbling to #commands, as in the browser.
  for(const b of buttons)b.click=()=>els.get('commands').onclick?.({target:b});
  els.get('title-actions').children=[els.get('start-btn'),els.get('continue-btn')];
  els.get('ending-card').children=[els.get('ending-title'),els.get('ending-links')];
  els.get('modal').hidden=true;els.get('dialogue').hidden=true;els.get('continue-btn').disabled=true;
  let rafs=[], now=0, rafId=0;
  const document={hidden:false,activeElement:null,getElementById:id=>{assert(els.has(id),id);return els.get(id)},querySelectorAll:sel=>sel==='.screen'?[...els.values()].filter(e=>e.id.startsWith('screen-')):buttons,createElement:tag=>{const e=new El();e.tagName=tag.toUpperCase();return e;},addEventListener(n,f){(listeners[n]??=[]).push(f)}};
  const storage={getItem(k){if(brokenStorage)throw Error('storage unavailable');return saved.get(k)||null},setItem(k,v){if(brokenStorage)throw Error('storage unavailable');saved.set(k,v)}};
  const imageSrcs=[];
  class Image {set src(s){this._src=s;imageSrcs.push(s);this.complete=true;if(missingFiles.some(f=>s.endsWith('/'+f))){queueMicrotask(()=>this.onerror?.());return;}let bytes;try{bytes=fs.readFileSync(root+'/'+s)}catch{}this.naturalWidth=bytes?bytes.readUInt32BE(16):200;this.naturalHeight=bytes?bytes.readUInt32BE(20):200;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
  const sandbox={Math:Object.create(Math),innerWidth:390,innerHeight:844,document,Image,URLSearchParams,location:{search:'?seed='+seed+search},localStorage:storage,performance:{now:()=>now},requestAnimationFrame:f=>{const id=++rafId;rafs.push({id,f});return id},cancelAnimationFrame:id=>{rafs=rafs.filter(r=>r.id!==id)},console,queueMicrotask,fetch:async url=>{
    // SPEC_V9_MUSIC: the ledger defaults to the shipped data/music.json; a test passes its own ledger (null = missing) and fake decoded lengths.
    if(url==='data/music.json'){requests.push(url);if(musicLedger===undefined)return {ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/'+url,'utf8'))};return musicLedger?{ok:true,json:async()=>musicLedger}:{ok:false};}
    if(url.startsWith('assets/music/')){requests.push(url);return {ok:url in musicDurations,arrayBuffer:async()=>({url})};}
    assert(url.startsWith('assets/')); requests.push(url);
    let path=root+'/'+url;
    if(missing)return {ok:true,json:async()=>[]};
    return {ok:fs.existsSync(path),json:async()=>JSON.parse(fs.readFileSync(path,'utf8'))};
  }};
  class AudioContext {
    constructor(){this.currentTime=0;this.destination={};this.gains=[];audio.push(this)}
    decodeAudioData(bytes,ok,fail){const d=musicDurations[bytes.url];if(!(d>0)){fail?.(Error('decode'));return Promise.reject(Error('decode'));}const b={duration:d,url:bytes.url};ok?.(b);return Promise.resolve(b);}
    createBufferSource(){const s={loop:false,connect(){},start(t,offset,dur){s.started={t,offset,dur}},stop(t){s.stopped=t}};sources.push(s);return s;}
    createGain(){const gain={value:1,setValueAtTime(v){this.value=v},exponentialRampToValueAtTime(){},linearRampToValueAtTime(v,t){this.ramp=[v,t]}};this.gains.push(gain);return {gain,connect(){}}}
    createOscillator(){calls.push('tone');return {frequency:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},start(){},stop(){}}}
    suspend(){this.state='suspended';return Promise.resolve()}
    resume(){this.state='running';return Promise.resolve()}
  }
  sandbox.window={Capacitor:capacitor,innerWidth:390,innerHeight:844,AudioContext,OfflineAudioContext:class{decodeAudioData(...a){return AudioContext.prototype.decodeAudioData.apply(this,a)}},addEventListener(n,f){windowListeners[n]=f}};
  if(sdk) sandbox.window.ytgame={
    game:{
      firstFrameReady(){calls.push('first')},
      gameReady(){assert(calls.includes('first'));assert.equal(sandbox.window.__v5.screen,'title');assert.equal(els.get('loading').hidden,true);calls.push('ready')},
      loadData(){calls.push('load');return holdLoad?loadPromise:loadError?Promise.reject(Error('load failed')):Promise.resolve(rawSave)},
      saveData(data){calls.push('save');saves.push(JSON.parse(data));return holdSave?new Promise(resolve=>{resolveSave=resolve}):Promise.resolve()}
    },
    system:{onPause(cb){host.pause=cb;if(initialPause)cb()},onResume(cb){host.resume=cb},
      isAudioEnabled(){return host.enabled},onAudioEnabledChange(cb){host.audio=cb}}
  };
  for(const s of scripts){if((omitWords&&s.file==='v5/data/words.js')||(omitProto&&s.file==='v5/js/proto.js')||(omitOutGame&&s.file==='v5/js/outgame.js'))continue;if(sandbox.window.RYW)sandbox.RYW=sandbox.window.RYW;(s.script??=new vm.Script(s.code,{filename:s.file})).runInNewContext(sandbox);}
  // The side-scrolling boss battle needs a real browser (tools/test_shooter.cjs and the smoke cover it); here a double records each start.
  const shooterRuns=[];assert(sandbox.window.RYW.Shooter,'index.html loads js/shooter.js after the engine');
  sandbox.window.RYW.Shooter.start=cfg=>{const h={cfg,stopped:false,stop(){h.stopped=true;}};shooterRuns.push(h);return h;};
  const protoRuns=[];if(!omitProto){assert(sandbox.window.RYW.Proto,'index.html loads js/proto.js');sandbox.window.RYW.Proto.open=cfg=>{protoRuns.push(cfg);return {close(){}};};}
  await new Promise(setImmediate);await new Promise(setImmediate);
  const hasLoop=()=>rafs.some(r=>r.f.name==='loop');
  if(!holdLoad && !initialPause)assert(hasLoop(),'boot complete');
  function tick(ms=16){for(let i=0;i<Math.ceil(ms/16);i++){now+=16;const run=rafs;rafs=[];for(const r of run)r.f(now);}}
  function click(id,target){const e=els.get(id); const event={target:target||e,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){this.stop=true}};for(const f of listeners.click||[])f(event);if(event.stop||e.disabled)return;for(const f of e.listeners.click||[])f(event);if(e.onclick)e.onclick(event)}
  const g=sandbox.window.__v5;
  function cmd(command){click('commands',buttons.find(e=>e.dataset.cmd===command));}
  // Every distinct dialogue box is counted once; `counting` lets optional detours stay out of the required-line total.
  const seen=new Set();let lineTotal=0,counting=true;
  function dialogue(){let limit=120;while(g.dialogue&&limit-->0){if(!seen.has(g.dialogue)){seen.add(g.dialogue);if(counting)lineTotal+=g.dialogue.lines.length;}click('dialogue');}assert(limit>0,'dialogue finishes');}
  function visibility(hidden){document.hidden=hidden;for(const f of listeners.visibilitychange||[])f();}
  function start(mode='kids'){click('start-btn');assert.equal(g.modal,'mode-select');button(mode==='adult'?'おとなモード':'こどもモード');assert.equal(g.screen,'prologue');dialogue();assert.equal(g.screen,'naming');els.get('name-input').value='テストソラ';click('naming-confirm');dialogue();assert.equal(g.screen,'battle');tick(300);}
  function resize(w,h){sandbox.window.innerWidth=w;sandbox.window.innerHeight=h;sandbox.innerWidth=w;sandbox.innerHeight=h;windowListeners.resize()}
  // R320: adult menus say 「戻る」 where kids menus say 「もどる」; button('もどる') finds either back button. R322: button('はじめる') finds 「始める」 too.
  function button(text){const b=els.get('modal-buttons').children.find(b=>b.textContent.includes(text)||text==='もどる'&&b.textContent==='戻る'||text==='はじめる'&&b.textContent==='始める');assert(b,'button '+text);assert(!b.disabled,'button enabled '+text);b.onclick();}
  function key(key,up=false,target=els.get('stage')){for(const f of listeners[up?'keyup':'keydown']||[])f({key,target,preventDefault(){},repeat:false});}
  return {win:sandbox.window,imageSrcs,RYW:sandbox.window.RYW,setRandom:f=>sandbox.Math.random=f,g,els,cmd,button,key,click,tick,shooterRuns,protoRuns,dialogue,visibility,start,saved,requests,draws,imageLog,imageAlpha,imageX,canvasCalls,calls,saves,audio,sources,host,listeners,resize,
    active:()=>document.activeElement,lines:()=>lineTotal,setCounting:v=>{counting=v},now:()=>now,
    setMissingArt:value=>{missing=value},resolveLoad,rejectLoad,resolveSave:()=>resolveSave(),hasFrame:hasLoop};
}
const settle=()=>new Promise(setImmediate);
const TILE=48;
// R343: in おとな mode the floor and town signs are drawn in kanji; こども keeps the kana written in the map data.
const SIGN_ADULT={'そとへ':'外へ','うえへ':'上へ','したへ':'下へ','ちず':'地図','こうえん':'公園'};
// R345: おとな mode draws the ネオン number signs 「じゅんい 86」 as 「順位 86」; NUM gives the words a runtime draws for a number person.
const NUM=(r,o)=>r.g.state.mode==='adult'?o.sign.replace(/^(ランク [0-9]+)い$/,'$1位'):o.sign;
const A=w=>SIGN_ADULT[w]||w,signText=(mode,w)=>mode!=='こどもモード'&&SIGN_ADULT[w]||w,signHalfOf=w=>[...w].length*12;
// Plays one ordinary battle to the end: summon when hurt, otherwise "create".
function fight(t){let guard=40;while(t.g.screen==='battle'&&guard--){if(t.g.battle.locked||t.g.battle.over){t.tick(400);continue;}if(t.g.hp.hp<25&&t.g.battery>=15){t.cmd('summon');t.button('ナオスライム');}else {t.cmd('create');t.button('くりかえし');}t.tick(3000);}assert(guard>0,'battle ends');}
function talk(t,map,x,y,dir=3){t.g.debugWarp(map,x,y);t.g.debugFace(dir);t.tick(16);const tonesBefore=t.calls.length;t.click('talk-btn');assert(t.g.dialogue,'talk at '+map+' '+x+','+y);assert(t.calls.length>tonesBefore,'はなす plays a sound '+map+' '+x+','+y);t.tick(16);assert(t.els.get('talk-btn').hidden,'はなす is hidden while the dialogue window is open');return t.g.dialogue.lines.map(l=>l[1]).join('\n');}
function walkUp(t,ms=200){t.key('ArrowUp');t.tick(ms);t.key('ArrowUp',true);}
(async()=>{
 const t=await runtime();t.tick();for(const [name,count] of Object.entries({hero_walk:16,hero_ride:16,npc:16,enemies:9,summons:9,buildings:9,props:16,interior:16,hikaku_throne:1,numberperson:4}))assert.equal(t.g.assets[name],count,'loaded '+name);
 t.start();let zakoBattles=0;
 assert.equal(t.g.summons[0],'nao');assert.equal(t.g.hp.hp,30);assert.equal(t.active().dataset.cmd,'summon','tutorial opens on しょうかん');
 // F07: no escape from the tutorial, and no turn spent.
 t.cmd('run');assert.equal(t.g.screen,'battle');assert(t.g.battle.log.includes('にげられない'));assert(!t.g.battle.locked);
 t.cmd('summon');assert.equal(t.g.modal,'summon');t.button('ナオスライム');assert.equal(t.g.battery,85);assert(t.g.battle.cast);
 // F13: the summon holds on screen; the heal lands at 0.9 s and the turn returns at 2.1 s (+0.7 s enemy).
 t.tick(600);assert(t.g.battle.cast);assert.equal(t.g.hp.hp,30);t.tick(400);assert.equal(t.g.hp.hp,60);t.tick(700);assert(t.g.battle.cast);t.tick(500);assert(!t.g.battle.cast);t.tick(800);assert(!t.g.battle.locked);
 assert.equal(t.active().dataset.cmd,'summon','focus returns to the last command');
 t.cmd('attack');t.tick(900);t.cmd('attack');t.tick(2800);t.dialogue();assert.equal(t.g.screen,'field');assert(t.g.state.flags.tutorial);assert.equal(t.g.questStep,'zako');
 assert(t.g.quest.endsWith('↓'),'room quest points to the exit: '+t.g.quest);
 result.push('Title → prologue → naming → Naoslime tutorial (no escape, summon hold timing) → bedroom PASS');
 t.key('ArrowDown');t.tick(1200);t.key('ArrowDown',true);assert.equal(t.g.map,'town');
 t.setCounting(false);
 assert(talk(t,'town',4.5,26.3).includes('ぎゅうにゅう'));t.dialogue();
 // F14: the shop is shut and the police only ask before three noises are quiet.
 t.g.debugWarp('town',22,8.7);t.tick(1300);walkUp(t);assert.equal(t.g.map,'town');assert(t.g.dialogue&&t.g.dialogue.lines[1][1].includes('こうばんに あずけた'));t.dialogue();
 assert(talk(t,'town',9.5,20.5).includes('しずめたら'));t.dialogue();assert(!t.g.state.flags.key);
 t.setCounting(true);
 // Real contact encounter with a wandering noise.
 const crow=t.g.enemyPos('c1');t.g.debugWarp('town',crow.x/TILE,crow.y/TILE+1.4);t.tick(1300);t.key('ArrowUp');t.tick(400);t.key('ArrowUp',true);assert.equal(t.g.screen,'battle');zakoBattles++;
 fight(t);t.dialogue();assert.equal(t.g.screen,'field');assert.equal(t.g.state.flags.zakoWins,1);assert(t.g.quest.startsWith('まちの ノイズを しずめよう 1/3'),t.g.quest);
 result.push('Walking portal, locked shop, police request, contact encounter and real victory PASS');
 for(const type of ['popup','vending']){t.g.debugStartBattle(type,'balance-'+type);zakoBattles++;fight(t);t.dialogue();}
 assert.equal(t.g.state.flags.zakoWins,3);assert.equal(t.g.questStep,'key');
 const give=talk(t,'town',9.5,20.5);assert(give.includes('カギを もらった'));t.dialogue();assert(t.g.state.flags.key);assert.equal(t.g.questStep,'battery');
 // Store: walk in, the register opens the shop, buy the battery and a charge.
 t.g.debugWarp('town',22,24.7);t.tick(1300);walkUp(t,180);assert.equal(t.g.map,'store');
 assert(talk(t,'store',5,5.6).includes('パスワード'));t.dialogue();assert.equal(t.g.modal,'shop');t.tick(300);
 const cash=t.g.state.money;t.button('モバイルバッテリー');assert.equal(t.g.state.items.battery,1);assert.equal(t.g.state.money,cash-75);
 if(t.g.battery<100){t.button(t.g.state.mode==='kids'?'じゅうでん':'充電');assert.equal(t.g.battery,100);assert.equal(t.g.state.money,cash-105);}t.button('ありがとう');assert.equal(t.g.questStep,'recruit');
 result.push('3 ordinary wins → police key → store register, battery purchase (75) and paid charge (30) PASS');
 t.g.debugWarp('town',22,8.7);t.tick(1300);walkUp(t);assert.equal(t.g.map,'electric');assert(t.g.dialogue.lines[0][1].includes('あけた'));t.dialogue();
 const before=t.g.battery;assert(talk(t,'electric',8,8.0).includes('つないだ'));t.dialogue();t.tick(16);assert(!t.els.get('talk-btn').hidden,'はなす shows again once the dialogue closes');assert(t.g.summons.includes('code'));assert.equal(t.g.state.items.battery,0);assert.equal(t.g.battery,before,'recruiting no longer refills the battery');
 // BUG KING (SPEC_V6.md 4): the talk, the kickboard lifts, then the side-scrolling battle opens with the hero's weapons.
 t.g.debugWarp('electric',5,5.8);t.g.debugFace(3);t.click('talk-btn');assert(t.g.dialogue.lines.some(l=>l[1].includes('むりだ')));t.dialogue();
 assert(t.g.lift,'the kickboard lifts after the talk');assert.equal(t.g.screen,'field');assert(!t.g.battle,'no command battle for the boss');
 {const hero=t.g.lift;t.tick(400);assert(t.g.lift&&t.g.lift.type==='bugking'&&hero);}
 t.key('Escape');assert(!t.g.modal,'the menu stays closed while lifting');
 t.tick(1000);assert(!t.g.modal,'no debugmode owned: the apply-only screen is skipped');assert.equal(t.g.screen,'shooter');assert(!t.g.lift);assert.equal(t.shooterRuns.length,1);
 {const c=t.shooterRuns[0].cfg;assert.equal(c.boss,'bugking');assert.equal(c.hearts,3);assert(Array.isArray(c.weapons)&&!c.weapons.includes('fuku'));assert(Array.isArray(c.options)&&c.options.length<=3);assert.equal(c.lines.bursts[50],'TODO: エラー処理');assert.equal(c.platform,t.g.platform);
  // Lose → まちに もどる: back on the field in front of the TV pile, healed, with Sora's line.
  t.g.debugDamage(10);c.onLose('town');assert.equal(t.g.screen,'field');assert.equal(t.g.map,'town');assert.equal(t.g.hp.hp,t.g.hp.maxHp);assert(t.g.dialogue.lines[0][1].includes('もどった'));t.dialogue();assert.equal(c.lines.intro[0],'ソラ','no second むりだ line');}
 t.g.debugWarp('electric',5,5.8);t.g.debugFace(3);{assert(!t.g.state.bosses.includes('bugking'));}
 t.tick(400);t.click('talk-btn');t.dialogue();t.tick(1400);assert(!t.g.modal);assert.equal(t.shooterRuns.length,2,'talking again opens the battle again');
 t.shooterRuns[1].cfg.onLose('retry');assert(!t.g.modal);assert.equal(t.g.screen,'shooter');assert.equal(t.shooterRuns.length,3,'すぐ やりなおす starts without the apply-only screen');
 {const exp=t.g.state.exp,lv=t.g.level,money=t.g.state.money;t.shooterRuns[2].cfg.onWin({boss:'bugking',seconds:150,hearts:2,maxHearts:3,hurts:1});
  assert(t.g.state.bosses.includes('bugking'));assert(t.g.level>lv||t.g.state.exp!==exp);assert.equal(t.g.state.money,money+t.g.GAME_DATA.enemies.bugking.money);}
 // F15: the town comes back first, then the closing lines. R19: then Sora and RYOSEI make a tiny game at home (the key item for chapter 2).
 assert.equal(t.g.screen,'field');assert.equal(t.g.map,'town');assert(!t.g.dialogue);t.tick(2100);assert(t.g.dialogue);assert(t.g.dialogue.lines.some(l=>l[1].includes('ノイズに のまれてる')));t.dialogue();
 assert.equal(t.g.screen,'field','no chapter card before the bus');assert.equal(t.g.map,'room','the game is made on the home PC');
 for(let i=0;i<20&&!t.g.dialogue;i++)t.tick(200);assert(t.g.dialogue.lines.some(l=>l[1].includes('ジャンプ')));t.dialogue();assert.equal(t.protoRuns.length,1);assert.equal(t.protoRuns[0].mode,'lesson');assert(!t.g.state.flags.gameMade);t.protoRuns[0].onDone({...t.protoRuns[0].state,jump:9});for(let i=0;i<20&&!t.g.dialogue;i++)t.tick(200);
 assert(t.g.dialogue.lines.some(l=>l[1].includes('ゲームが できた')));t.dialogue();assert.equal(t.g.state.items.firstgame,1);assert(t.g.state.flags.gameMade);assert.equal(t.g.questStep,'cleared');await settle();assert.equal(JSON.parse(t.saved.get('ryoseiworld-rpg-v5')).items.firstgame,1,'the game is saved');
 // The key item: listed under どうぐ with its words, not sold at the store, not usable in battle.
 t.tick(300);t.click('menu-btn');t.button('アイテム');{const b=t.els.get('modal-buttons').children.find(x=>x.textContent==='はじめて つくった ゲーム');assert(b,'key item listed');b.onclick();assert.equal(t.g.modal,'firstgame');t.button('しらべる');assert(t.els.get('modal-title').textContent.includes('v1'));assert(t.els.get('modal-copy').textContent.includes('ピコッ'));t.button('もどる');t.button('もどる');assert.equal(t.g.modal,'items');assert.equal(t.g.state.items.firstgame,1,'reading does not use it');t.button('もどる');t.key('Escape');}
 assert(!Object.values(t.g.GAME_DATA.items).filter(v=>!v.key).some(v=>v.name==='はじめて つくった ゲーム'));
 // The bus stop by the police box: the first ride ends chapter 1 and opens chapter 2 in ミナモちょう.
 t.tick(300);assert(talk(t,'town',12,16.9).includes('バスに のった'));while(t.g.dialogue)t.dialogue();assert.equal(t.g.screen,'ending');assert(t.els.get('ending-heading').textContent.includes('2しょう'));assert(t.els.get('ending-heading').textContent.includes('ミナモちょう'));
 const tonesAtEnding=t.calls.length;t.tick(2500);const tonesAfterJingle=t.calls.length;t.tick(3000);assert.equal(t.calls.length,tonesAfterJingle,'ending goes quiet after one jingle');assert(tonesAfterJingle>=tonesAtEnding);
 t.key('z');assert.equal(t.g.screen,'field');assert.equal(t.g.chapter,2);assert.equal(t.g.map,'minamo');await settle();
 // Back and forth by bus: the town stop and the ミナモちょう stop both list the two towns.
 const bus=(map,x,y)=>{t.g.debugWarp(map,x,y);t.g.debugFace(3);t.tick(400);t.click('talk-btn');t.tick(400);};
 bus('minamo',12.4,31.3);assert.equal(t.g.questStep,'zako','chapter 2 has its own quest');assert.equal(t.g.modal,'event');assert(t.els.get('modal-buttons').children.find(b=>b.textContent.includes('ミナモちょう')).disabled,'the stop you are at cannot be picked');t.button('ヒダマリちょう');assert.equal(t.g.map,'town');
 // Back in ヒダマリちょう during chapter 2 the town stays quiet: no noises walk and the room TV keeps its cleared line.
 {const before=t.g.state.flags.zakoWins;t.g.debugWarp('town',19,21.6);t.tick(1500);assert(!t.g.battle,'no street noise in a cleared town');assert.equal(t.g.state.flags.zakoWins,before);assert(talk(t,'room',8.5,8.6).includes('ねこの とくしゅう'));t.dialogue();}
 t.tick(1300);bus('town',12,16.9);assert.equal(t.g.modal,'event','the bus asks where to go');t.button('ミナモちょう');assert.equal(t.g.map,'minamo');assert.equal(t.g.chapter,2);
 t.click('menu-btn');t.button('セーブ');while(t.g.dialogue)t.dialogue();await settle();
 assert(zakoBattles>=3);assert(t.lines()>=40,'required dialogue lines: '+t.lines());
 result.push(`Code Dragon via battery → BUG KING talk → kickboard lifts → shooter (lose: town / retry, then win) → town clears → first game at home (key item) → bus → 2しょう card (Z) → ミナモちょう, bus both ways; required lines ${t.lines()}, ordinary battles ${zakoBattles} PASS`);
 const reloaded=await runtime({saved:t.saved});reloaded.tick();assert(!reloaded.els.get('continue-btn').disabled);assert.equal(reloaded.active().id,'continue-btn');
 // FUN16: the title caption must name where つづきから actually resumes, not always chapter 1's town.
 assert.equal(reloaded.els.get('title-caption').textContent,'つづきは 2しょう　ミナモちょう','title caption should show the saved chapter, not the chapter 1 default');
 // FUN24: the title screen must tempt a returning player toward the challenge mode / word-note review they already unlocked.
 assert(!reloaded.els.get('title-hint').hidden,'a save that already beat BUG KING shows a title hint');assert(reloaded.els.get('title-hint').textContent.includes('チャレンジ'),'challenge is unlocked after chapter 1 boss');
 const freshNoSave=await runtime();freshNoSave.tick();assert(freshNoSave.els.get('title-hint').hidden,'no save: no hint to show');
 // R105: the hint line must not push the buttons up onto the town art; with the hint the block keeps its top (the road), without it the bottom anchor stays.
 assert(reloaded.els.get('title-actions').classes.has('with-hint'),'R105: the hint pins the buttons to the road');assert(!freshNoSave.els.get('title-actions').classes.has('with-hint'),'R105: no hint, no pin');
 {const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','v5','index.html'),'utf8');const m=html.match(/\.title-actions\.with-hint\{top:(\d+)px;bottom:auto;gap:(\d+)px\}/),bottom=+(html.match(/\.title-actions\{[^}]*bottom:(\d+)px/)||[])[1];assert(m&&bottom,'R105: pinned title-actions rule');const top=+m[1],gap=+m[2];
  // Without the hint the block is two 58px buttons + caption (24px*1.65+4) with 18px gaps, ending at bottom:115px; the pinned top sits on the road (y>=620) a little above that.
  // Even if a wider font wraps the hint to three lines, the block still ends on the screen.
  const plainTop=960-bottom-(58+18+58+18+24*1.65+4),hint3=24*1.65*3+4;assert(top>=620&&top<=plainTop+2,'R105: pinned top '+top+' stays on the road (plain top '+plainTop+')');assert(top+58+gap+58+gap+24*1.65+4+gap+hint3<=960,'R105: a three-line hint still fits on the screen');}
 // R91: with a save, つづきから is the bright button (はじめから only asks before wiping); without one, はじめから is.
 assert(reloaded.els.get('continue-btn').classes.has('primary')&&!reloaded.els.get('start-btn').classes.has('primary'),'a save makes つづきから the bright button');assert(freshNoSave.els.get('start-btn').classes.has('primary')&&!freshNoSave.els.get('continue-btn').classes.has('primary'),'no save: はじめから stays the bright button');
 reloaded.key('Enter');assert.equal(reloaded.g.map,'minamo');assert.equal(reloaded.g.chapter,2);assert.equal(reloaded.g.state.items.firstgame,1);assert(reloaded.g.state.bosses.includes('bugking'));assert(reloaded.g.summons.includes('code'));for(const k of ['chapter','map','x','y','level','exp','money','battery','items','summons','bosses'])assert.equal(JSON.stringify(reloaded.g.state[k]),JSON.stringify(JSON.parse(t.saved.get('ryoseiworld-rpg-v5'))[k]),'saved '+k);
 result.push('Reload → Enter on the focused つづきから restores map, position, level, battery, money, items, summons and cleared boss; title caption names the saved chapter PASS');
 // Drum roll rescue keeps the exact original 45 ms tick.
 reloaded.g.debugStartBattle('vending','roll');reloaded.tick(300);reloaded.g.debugDamage(999);const shown=reloaded.g.hp.displayHp;reloaded.tick(160);assert(reloaded.g.hp.displayHp<shown&&reloaded.g.hp.displayHp>0);reloaded.g.state.battery=100;reloaded.cmd('summon');reloaded.button('ナオスライム');assert(reloaded.g.hp.hp>0);reloaded.tick(2000);assert(!reloaded.g.battle.over);
 result.push('Lethal HP roll can be rescued by Naoslime before zero PASS');
 reloaded.tick(1500);reloaded.g.state.battery=0;reloaded.cmd('summon');reloaded.button('コードラゴン');assert.equal(reloaded.g.battery,0);assert(reloaded.g.battle.log.includes('たりない'));assert(!reloaded.g.battle.locked);
 // F01: Escape closes the summon list and returns the cursor, so the next Z reopens it.
 reloaded.cmd('summon');assert.equal(reloaded.g.modal,'summon');reloaded.key('Escape');assert.equal(reloaded.g.modal,'');assert.equal(reloaded.active().dataset.cmd,'summon','active='+reloaded.active().id+'/'+reloaded.active().tagName+'/'+reloaded.active().textContent);reloaded.key('z');assert.equal(reloaded.g.modal,'summon');reloaded.key('Escape');
 reloaded.key('ArrowUp');assert.equal(reloaded.active().dataset.cmd,'attack');reloaded.key('ArrowRight');assert.equal(reloaded.active().dataset.cmd,'create');reloaded.key('s');assert.equal(reloaded.active().dataset.cmd,'item');reloaded.key('ArrowDown');assert.equal(reloaded.active().dataset.cmd,'run');
 // Losing resets precisely to the last checkpoint, not current battle inventory.
 reloaded.g.debugDamage(999);reloaded.tick(5000);assert(reloaded.g.dialogue);reloaded.dialogue();assert.equal(reloaded.g.screen,'field');assert.equal(reloaded.g.hp.hp,JSON.parse(t.saved.get('ryoseiworld-rpg-v5')).hp);
 result.push('Insufficient battery consumes no turn; arrow/WASD command cursor; Esc keeps focus; defeat restores last checkpoint PASS');
 reloaded.g.state.bosses=[];const v1=reloaded.g.GAME_DATA.maps.town.enemies.find(e=>e.id==='v1');reloaded.g.debugWarp('town',v1.x,v1.y+.9);reloaded.g.debugSetLevel(8);const wins=reloaded.g.state.flags.zakoWins;reloaded.tick(1400);reloaded.key('ArrowUp');reloaded.tick(300);reloaded.key('ArrowUp',true);assert.equal(reloaded.g.screen,'field');assert(reloaded.g.state.defeated.v1>0);assert.equal(reloaded.g.state.flags.zakoWins,wins+1);const exp=reloaded.g.state.exp;reloaded.tick(1000);assert.equal(reloaded.g.state.exp,exp);
 // Pause freezes movement, HP, animation timers and input, including held keys.
 reloaded.g.debugWarp('room',5,9);reloaded.key('ArrowDown');reloaded.visibility(true);const pos=reloaded.g.position;reloaded.tick(4000);assert.equal(reloaded.g.position.y,pos.y);assert(reloaded.g.paused);reloaded.visibility(false);reloaded.tick(200);assert.equal(reloaded.g.position.y,pos.y);
 // F19: ひとやすみ closes the menu before pausing.
 reloaded.click('menu-btn');reloaded.button('ひとやすみ');assert(reloaded.g.paused);assert.equal(reloaded.g.modal,'');reloaded.click('resume-btn');assert(!reloaded.g.paused);
 for(const [w,h] of [[390,844],[1280,720],[800,800],[844,390]]){const p=reloaded.g.position;reloaded.resize(w,h);const match=reloaded.els.get('stage').style.transform.match(/translate\(([-.\d]+)px,([-.\d]+)px\) scale\(([-.\d]+)\)/);assert(match);/* R1246: the scale is snapped so the stage is a whole number of pixels tall, and its corner sits on whole pixels, centred within 1px and inside the window. */const scale=Math.floor(960*Math.min(w/540,h/960)+1e-6)/960,tx=Number(match[1]),ty=Number(match[2]);assert.equal(Number(match[3]),scale);assert(Number.isInteger(tx)&&Number.isInteger(ty));assert(Math.abs(tx-(w-540*scale)/2)<1&&Math.abs(ty-(h-960*scale)/2)<1);assert(tx>=0&&ty>=0&&tx+540*scale<=w+1e-6&&ty+960*scale<=h+1e-6);assert(Math.abs(960*scale-Math.round(960*scale))<1e-6);assert.equal(reloaded.g.position.x,p.x);assert.equal(reloaded.g.position.y,p.y);assert.equal(reloaded.els.get('stage').classes.has('compact'),scale<.55);}
 result.push('High-level instant victory counts as a quiet noise; pause/resume; four aspect-ratio transforms (compact text only at 844x390) PASS');
 const touch=await runtime();touch.tick();touch.g.debugWarp('room',5,9);const stage=touch.els.get('stage'),r=stage.getBoundingClientRect();
 function pointer(type,x,y){const e={target:stage,pointerId:1,clientX:r.left+x*r.width/540,clientY:r.top+y*r.height/960};for(const cb of stage.listeners[type]||[])cb(e);}
 pointer('pointerdown',200,700);pointer('pointermove',260,700);touch.tick(200);assert(touch.g.position.x>240);const touchX=touch.g.position.x;pointer('pointercancel',260,700);touch.tick(200);assert.equal(touch.g.position.x,touchX);
 result.push('Touch drag moves in four directions; pointer cancellation stops movement PASS');
 const f=await runtime({missing:true});f.tick();f.start();f.tick(1000);assert.equal(f.g.screen,'battle');assert.equal(f.g.assets.hero_walk,0);f.g.debugWin();f.tick(2100);f.dialogue();assert.equal(f.g.screen,'field');
 await f.g.reloadAssets();assert.equal(f.g.assets.hero_walk,0);f.setMissingArt(false);await f.g.reloadAssets();assert.equal(f.g.assets.hero_walk,16);assert.equal(f.g.assets.interior,16);assert.equal(f.g.screen,'field');result.push('All art absent: fallback render PASS; late material arrival swaps in real PNGs without restarting PASS');
 // F29: one missing interior PNG is retried three times, then left to the stand-in.
 const gap=await runtime({missingFiles:['interior_r0_c0.png']});for(let i=0;i<8;i++){gap.tick(16000);await settle();await settle();}const interiorFetches=gap.requests.filter(u=>u==='assets/interior/interior_frames.json').length;assert.equal(interiorFetches,4,'1 load + 3 retries');assert.equal(gap.g.assets.interior,15);assert.equal(gap.requests.filter(u=>u==='assets/props/props_frames.json').length,1);gap.g.debugWarp('room',5,9);gap.tick(100);assert.equal(gap.g.screen,'field');
 result.push('Missing interior frame: 1 load + 3 retries then stops; other art untouched PASS');
 const s=await runtime({sdk:true});s.tick();assert.deepEqual(s.calls,['load','first','ready']);s.start();await settle();assert(s.saves.length);assert(!('aiName' in s.saves[0]));assert.equal(s.saves[0].version,5);assert(!s.listeners.visibilitychange);assert.equal(s.audio.length,0);
 s.host.enabled=true;s.host.audio(true);s.cmd('summon');s.button('ナオスライム');s.tick(100);assert(s.audio.length>0);s.host.enabled=false;s.host.audio(false);assert.equal(s.audio[0].state,'suspended');s.host.pause();assert(s.g.paused);const battery=s.g.battery;s.tick(2000);s.cmd('attack');assert.equal(s.g.battery,battery);s.host.resume();s.tick(2000);assert(!s.g.paused);
 result.push('SDK load/save allowlist, local-only AI name, readiness, host pause and audio off/on PASS');
 // F20: firstFrameReady fires while the loading screen is up and loadData is still pending; gameReady waits for the title.
 const early=await runtime({sdk:true,holdLoad:true});assert.deepEqual(early.calls,['load']);early.tick();assert.deepEqual(early.calls,['load','first']);assert.equal(early.els.get('loading').hidden,false);assert(!early.hasFrame());early.resolveLoad('');await settle();await settle();early.tick();early.tick(100);assert.deepEqual(early.calls,['load','first','ready']);
 result.push('firstFrameReady before loadData/art completes, gameReady once at the title PASS');
 // R364: the loading line read 「まちの あかりを つけています…」 even for an adult-mode save. Once the save is read, adult mode shows 「町の明かりをつけています…」; kids keep kana.
 {for(const mode of ['adult','kids']){const src=await runtime({sdk:true});src.tick();src.start(mode);await settle();const sv=src.saves[src.saves.length-1];assert(sv,'R364 save');
  const r=await runtime({sdk:true,holdLoad:true});r.tick();r.resolveLoad(JSON.stringify({...sv,mode}));await settle();await settle();
  const line=r.els.get('loading').textContent;if(mode==='adult')assert.equal(line,'町の明かりをつけています…','adult R364 loading line');else assert.equal(line,'','kids R364 leaves the kana line from the HTML untouched');}}
 result.push('R364: おとなモードの記録があれば、読み込み中の一文を「町の明かりをつけています…」にし、こどもモードは かなのまま PASS');
 const broken=await runtime({brokenStorage:true});broken.tick();broken.start();await settle();assert.equal(await broken.g.save(false),'unavailable');
 result.push('Slow SDK load and disabled localStorage handled without uncaught error PASS');
 // F19: save toasts say where the save went; a second SDK save while one is in flight is queued, not refused.
 const local=await runtime();local.tick();local.start();await settle();local.tick(3000);local.g.debugWin();local.tick(2000);local.dialogue();local.tick(300);local.click('menu-btn');local.button('セーブ');local.dialogue();await settle();assert(local.els.get('toast').textContent.includes('この たんまつに ほぞんした'),local.els.get('toast').textContent);
 assert(!talk(local,'room',2.2,8.6,3).includes('ほぞんしますか'));local.dialogue();
 const busy=await runtime({sdk:true,holdSave:true});busy.tick();busy.start();await settle();busy.tick(3000);busy.g.debugWin();busy.tick(2000);busy.dialogue();busy.tick(300);busy.click('menu-btn');busy.button('セーブ');busy.dialogue();await settle();const busyToast=busy.els.get('toast').textContent;assert(busyToast.includes('ほぞんちゅう'),busyToast);assert(!busyToast.includes('できなかった'));
 result.push('Save toast: この たんまつに / ほぞんちゅう…; bed no longer asks to save PASS');
 // Flood-fill all maps at quarter-tile resolution; verify interaction approaches and doors.
 const nav=await runtime();nav.tick();
 for(const [map,m] of Object.entries(nav.g.GAME_DATA.maps)){
  nav.g.debugWarp(map,...m.spawn);const step=12,seen=new Set(),queue=[[Math.round(m.spawn[0]*48/step),Math.round(m.spawn[1]*48/step)]];
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i],key=x+','+y;if(seen.has(key)||nav.g.debugBlocked(x*step,y*step))continue;seen.add(key);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<m.w*4&&ny<m.h*4&&!seen.has(nx+','+ny))queue.push([nx,ny]);}}
  const points=[...seen].map(k=>k.split(',').map(Number));
  for(const o of m.objects.filter(o=>o.dialogue||o.action||o.enter))assert(points.some(([x,y])=>Math.hypot(x*step-o.x*48,y*step-o.y*48)<(o.kind==='buildings'?100:82)),map+': '+o.id+' reachable');
  for(const p of m.portals)assert(points.some(([x,y])=>Math.hypot(x*step-p.x*48,y*step-p.y*48)<22),map+' exit reachable');
 }
 result.push('Actual PNG alpha-footprint collision: every NPC, event object and exit reachable on all 4 maps PASS');
 // F02: walking at a building from either side stops at its wall, never past the middle.
 const town=nav.g.GAME_DATA.maps.town;
 let sides=0;for(const o of town.objects.filter(o=>o.kind==='buildings')){const b=nav.g.debugBounds(o),y=(b.y+b.h*.5)/TILE;for(const side of [-1,1]){let x=(side<0?b.x-30:b.x+b.w+30)/TILE;nav.g.debugWarp('town',x,y);nav.tick(16);if(nav.g.debugBlocked(x*TILE,y*TILE))continue;sides++;nav.key(side<0?'ArrowRight':'ArrowLeft');nav.tick(1500);nav.key(side<0?'ArrowRight':'ArrowLeft',true);const px=nav.g.position.x;assert(side<0?px<o.x*TILE:px>o.x*TILE,o.id+' crossed from '+(side<0?'left':'right')+': '+px);}}
 assert(sides>=15,'walls tested from '+sides+' sides');nav.g.debugWarp('town',9.5,23.2);nav.tick(16);nav.key('ArrowLeft');nav.tick(1500);nav.key('ArrowLeft',true);assert(nav.g.position.x/TILE>7.5&&nav.g.position.x/TILE<8.5,'home right wall '+nav.g.position.x/TILE);
 nav.g.debugWarp('town',19.5,7.2);nav.tick(16);nav.key('ArrowRight');nav.tick(1500);nav.key('ArrowRight',true);assert(nav.g.position.x/TILE<20.5,'electric left wall '+nav.g.position.x/TILE);
 result.push(`Buildings block their whole lower body (${sides} of 18 sides walked; home stops at ~8, electric at ~20) PASS`);
 // F11: nothing stands on the road or in the water, and the pond/sand never cut a road.
 const tileAt=(x,y)=>town.tiles[Math.floor(y)]?.[Math.floor(x)];
 for(const o of town.objects.filter(o=>['npc','props','buildings'].includes(o.kind))){const xs=o.kind==='buildings'?[-.35,0,.35].map(k=>o.x+k*o.w/TILE):[o.x];for(const x of xs)assert(!['=','~'].includes(tileAt(x,o.y-.1)),o.id+' stands on '+tileAt(x,o.y-.1));}
 for(let y=0;y<town.h;y++)for(let x=0;x<town.w;x++)if('~:'.includes(town.tiles[y][x]))for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])assert.notEqual(town.tiles[y+dy]?.[x+dx],'=','water/sand touches road at '+x+','+y);
 for(const k of ['buildings','props'])for(const frame of k==='buildings'?[6,8]:[2,5,7,8,11,12,15])assert(town.objects.some(o=>o.kind===k&&o.frame===frame),k+' '+frame+' used');
 for(const e of town.enemies)assert(!['=','~'].includes(tileAt(e.x,e.y)),'enemy '+e.id+' off road');
 // R213: the signal picture's pole and base plate span about 15-39% of its width from the left, so the base must not touch a road tile (mobile-16: the east-side poles stood on the road).
 for(const o of town.objects.filter(o=>/^signal\d+$/.test(o.id)))for(const k0 of [.15,.27,.39]){const k=o.flip?1-k0:k0,x=o.x+(k-.5)*o.w/TILE;assert.notEqual(tileAt(x,o.y-.1),'=',o.id+' pole base on the road at x '+x.toFixed(2));}
 // R236: every signal reaches its arm toward the road: west of the road drawn as is, east of it mirrored (flip), so the lamps hang over the road edge.
 {const roadMid=15;for(const o of town.objects.filter(o=>/^signal\d+$/.test(o.id))){const east=o.x>roadMid;assert.equal(!!o.flip,east,o.id+' flip only on the east sidewalk');const lampEdge=o.x+((east?1-.86:.86)-.5)*o.w/TILE;assert(east?lampEdge<17.2:lampEdge>12.8,o.id+' lamps reach toward the road (edge x '+lampEdge.toFixed(2)+')');}
  assert(/MIRROR_KEEP=\{'props:12':/.test(html),'the mirrored signal keeps its lamps in order');}
 result.push('Town layout: no prop/person/building on road or water, park pond+sand off the road, apartment/junkyard/hedge/streetlight/pole/bike/signal/cat used PASS');
 // F03: interior art everywhere, and never the console-shelf frame 8.
 for(const [id,m] of Object.entries(nav.g.GAME_DATA.maps))for(const o of m.objects){assert(!(o.kind==='interior'&&o.frame===8),id+' uses frame 8');assert.notEqual(o.kind,'furniture',id+' still uses placeholder furniture '+o.id);}
 assert.equal(nav.g.assets.interior,16);
 result.push('Interior: 16 frames loaded, no placeholder furniture, electrical-goods shelf unused PASS');
 // F22: every dialogue line fits the 16-character box, at most three lines per page.
 for(const [k,list] of Object.entries(nav.g.GAME_DATA.dialogue))for(const [,text] of list){const rows=text.replace(/\{\w+\}/g,'99').split('\n');assert(rows.length<=3,k+' has '+rows.length+' lines');for(const row of rows)assert([...row].length<=16,k+': '+row);}
 assert.equal(nav.g.GAME_DATA.dialogue.welcome[0][0],'ナオスライム');assert(/keep-all/.test(html)&&/line-break:strict/.test(html));
 result.push('Dialogue: every line ≤16 chars and ≤3 lines, keep-all wrapping, welcome speaker is ナオスライム PASS');
 // R183: the boss lift and the shot say フク, so the first talk after Sora wakes names フク as RYOSEI's tiger guardian.
 {const w=nav.g.GAME_DATA.dialogue.welcome;const i=w.findIndex(([who,t])=>t.includes('フク')&&t.includes('とら'));const joined=w.findIndex(([,t])=>t.includes('なかまに なった'));assert(joined>0&&i>joined,'welcome introduces フク as the tiger guardian after ナオスライム joins');assert.equal(w.filter(([who])=>who==='フク').length,1,'フク speaks once in the welcome');assert(w[i+1][0]==='フク'&&w[i+1][1].includes('福'),'フク says the name comes from 福 on the cap');assert(w[w.length-1][1].includes('「{yobidasu}」'),'Sora still ends the welcome with the summon hint');}
 result.push('R183: 最初の会話で、ボス戦に出てくる「フク」がRYOSEIの とらの しゅごれいだと紹介される PASS');
 // fix2: battle-log wraps whole words; tutorial log rows are ≤16 wide (ASCII counts half) in ≤3 rows; the compact log is ≤28px.
 const css=html.split('<style>')[1].split('</style>')[0],decls=sel=>css.split('}').filter(r=>r.includes('{')&&r.split('{')[0].split(',').map(x=>x.trim()).includes(sel)).map(r=>r.split('{')[1]).join(';');
 assert(/word-break:keep-all/.test(decls('.battle-log'))&&/line-break:strict/.test(decls('.battle-log')),'battle-log wrapping');
 assert(parseFloat(decls('#stage.compact .battle-log').match(/font-size:([\d.]+)px/)[1])<=28,'compact battle-log font');
 // R134: the RYOSEI/HP card, the battle log and the command buttons never overlap (the card is 98px tall, 107px when compact, as measured in Chromium), and the log still holds 3 rows.
 {const px=(d,k)=>{const m=d.match(new RegExp('(?:^|;)'+k+':([\\d.]+)px'));return m?Number(m[1]):null;},last=(...v)=>v.filter(x=>x!=null).pop();
  const card=px(decls('.hp-card'),'top'),btnH=px(decls('.commands button'),'min-height'),gap=px(decls('.commands'),'gap');
  for(const [mode,cardH,pre] of [['normal',98,''],['compact',107,'#stage.compact ']]){
   const L=decls('.battle-log')+(pre?';'+decls(pre+'.battle-log'):''),C=decls('.commands')+(pre?';'+decls(pre+'.commands'):'');
   const top=last(...[...L.matchAll(/(?:^|;)top:([\d.]+)px/g)].map(m=>Number(m[1]))),h=last(...[...L.matchAll(/(?:^|;)height:([\d.]+)px/g)].map(m=>Number(m[1]))),bottom=last(...[...C.matchAll(/(?:^|;)bottom:([\d.]+)px/g)].map(m=>Number(m[1])));
   const font=last(...[...L.matchAll(/font-size:([\d.]+)px/g)].map(m=>Number(m[1]))),lh=last(...[...L.matchAll(/line-height:([\d.]+)(?:;|$)/g)].map(m=>Number(m[1]))),pad=last(...[...L.matchAll(/padding:([\d.]+)px/g)].map(m=>Number(m[1])));
   const cmdTop=960-bottom-(3*btnH+2*gap);
   assert(card+cardH+4<=top,mode+': the log starts below the HP card ('+(card+cardH)+' vs '+top+')');
   assert(top+h+4<=cmdTop,mode+': the log ends above the buttons ('+(top+h)+' vs '+cmdTop+')');
   assert(h-2*pad-6>=3*font*lh,mode+': the log holds 3 rows');assert(btnH>=58&&bottom>=8,mode+': buttons stay big and on screen');
   assert(px(decls('.commands button'),'height')===btnH&&px(decls('.commands button'),'padding')<=6,mode+': the buttons have a fixed height, so a tall font cannot push them up');}}
 const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0),tl=await runtime();tl.tick();tl.start();const tutorialLogs=[tl.g.battle.log];tl.cmd('attack');tutorialLogs.push(tl.g.battle.log);tl.cmd('run');tutorialLogs.push(tl.g.battle.log);
 assert(tutorialLogs[0].includes(tl.g.mode==='adult'?'ナオスライムを呼ぼう':'ナオスライムを よぼう')&&tutorialLogs[1].includes('まず')&&tutorialLogs[2].includes('にげられない'),tutorialLogs.join('|'));
 for(const text of tutorialLogs){const rows=text.split('\n');assert(rows.length<=3,text);for(const row of rows)assert(wide(row)<=16,'tutorial log row too wide: '+row);}
 // fix2: a focused はじめから keeps its light face; text contrast ≥4.5:1.
 const rgb=h=>h.match(/\w\w/g).map(x=>parseInt(x,16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4),lum=h=>{const [r,g2,b]=rgb(h);return .2126*r+.7152*g2+.0722*b;},contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 const pf=decls('.primary:focus-visible'),pfBg=pf.match(/background:#(\w{6})/)[1],pfFg=pf.match(/(?:^|;)color:#(\w{6})/)[1];assert(contrast(pfBg,pfFg)>=4.5,'primary focus contrast '+contrast(pfBg,pfFg));assert(/outline:\d+px solid/.test(pf),'primary focus outline');
 result.push(`Battle log: keep-all/strict wrapping, compact font ≤28px, tutorial rows ≤16 wide in ≤3 rows; はじめから focus contrast ${contrast(pfBg,pfFg).toFixed(1)}:1 PASS`);
 // F23: the quest arrow follows the target.
 nav.g.state.flags.tutorial=true;nav.g.state.flags.key=true;nav.g.state.items.battery=1;nav.g.state.summons=['nao'];nav.g.debugWarp('town',22,12);nav.tick(16);assert.equal(nav.g.questStep,'recruit');assert(nav.g.quest.endsWith('↑'),nav.g.quest);nav.g.debugWarp('town',27.5,9.5);nav.tick(16);assert(nav.g.quest.endsWith('←'),nav.g.quest);nav.g.debugWarp('room',5,9);nav.tick(16);assert(nav.g.quest.endsWith('↓'),nav.g.quest);assert(!/[←→↑↓]/.test(nav.g.menuQuest)&&nav.g.quest.startsWith(nav.g.menuQuest),'R969: the menu goal line has no way-arrow: '+nav.g.menuQuest);
 result.push('Quest arrow: ↑ south of the shop, ← east of it, ↓ toward the room exit PASS');
 // F28: noises pace around their spot.
 const e0=nav.g.enemyPos('c2');nav.g.debugWarp('town',3,5);nav.tick(3000);const e1=nav.g.enemyPos('c2');assert(Math.hypot(e1.x-e0.x,e1.y-e0.y)>5,'enemy moves');
 result.push('Town noises move PASS');
 // F14: balance. Lv2 HP72 battery 100 + 1 drink wins in 6-9 turns; Lv1 with nothing loses. Battles have no randomness, so all seeds agree.
 for(const seed of [1,2,3]){
  for(const [level,items,expectWin] of [[2,{rice:0,drink:1,battery:0},true],[1,{rice:0,drink:0,battery:0},false]]){
   const b=await runtime({seed});b.tick();Object.assign(b.g.state.flags,{tutorial:true,key:true});b.g.debugSetLevel(level);b.g.state.summons=['nao','code'];b.g.state.battery=100;b.g.state.items=items;b.g.debugStartBattle('bugking','boss');b.tick(300);let turns=0,lost=false;
   for(let i=0;i<40&&b.g.screen==='battle';i++){if(b.g.dialogue){lost=true;break;}if(b.g.battle.locked||b.g.battle.over){b.tick(300);continue;}turns++;if(b.g.hp.hp<=30&&b.g.state.items.drink){b.cmd('item');b.button('エナジードリンク');}else if(b.g.battery>=25){b.cmd('summon');b.button('コードラゴン');}else b.cmd('attack');b.tick(3000);}
   if(b.g.dialogue&&b.g.dialogue.lines[0][1].includes('やりなおそう'))lost=true;
   if(expectWin){assert(!lost&&b.g.state.bosses.includes('bugking'),'Lv2 should win (seed '+seed+')');assert(turns>=6&&turns<=9,'Lv2 turns '+turns);}else assert(lost&&!b.g.state.bosses.includes('bugking'),'Lv1 without items should lose (seed '+seed+')');
  }
 }
 result.push('Balance: Lv2/HP72/battery100/1 drink beats BUG KING in 6-9 turns; Lv1 with nothing loses (seeds 1,2,3) PASS');
 // F04/F05: title keys and naming keys.
 const fresh=await runtime();fresh.tick();assert.equal(fresh.active().id,'start-btn');assert.equal(fresh.els.get('title-caption').textContent,'始まりは第1章　ヒダマリちょう','no save: caption keeps the chapter 1 default (R170: says it is where the story starts, so it does not read as a save under the grey つづきから; R406: in adult mode, the default)');assert.equal(fresh.els.get('start-btn').textContent,'始めから','R406: no save reads in adult mode (SPEC_V7_MANABU 9.1 starts on おとな)');assert.equal(fresh.els.get('continue-btn').textContent,'続きから','R406: no save continue button in adult mode');fresh.key('z');assert.equal(fresh.g.modal,'mode-select');fresh.key('z');assert.equal(fresh.g.state.mode,'adult');assert.equal(fresh.g.screen,'prologue');fresh.dialogue();assert.equal(fresh.g.screen,'naming');assert.equal(fresh.active().id,'name-input');fresh.key('z');assert.equal(fresh.g.screen,'field');
 const keep=new Map(t.saved),guarded=await runtime({saved:keep});guarded.tick();const kept=keep.get('ryoseiworld-rpg-v5');guarded.click('start-btn');assert.equal(guarded.g.modal,'confirm');assert.equal(guarded.active().textContent,'やめる');guarded.button('やめる');assert.equal(guarded.g.screen,'title');assert.equal(keep.get('ryoseiworld-rpg-v5'),kept);guarded.click('start-btn');guarded.button('はじめる');assert.equal(guarded.g.modal,'mode-select');guarded.button('こどもモード');assert.equal(guarded.g.screen,'prologue');
 result.push('Title: Z on はじめから without a save; はじめから with a save asks first and やめる keeps it; naming input focused and Z confirms PASS');
 // R326: a save made in adult mode turns the title buttons, caption, hint and the wipe window into kanji; a kids save keeps hiragana.
 for(const mode of ['adult','kids']){const data=JSON.parse(t.saved.get('ryoseiworld-rpg-v5'));data.mode=mode;const r=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(data)]])});r.tick();const adult=mode==='adult';
  assert.equal(r.els.get('start-btn').textContent,adult?'始めから':'はじめから','R326 start button '+mode);assert.equal(r.els.get('continue-btn').textContent,adult?'続きから':'つづきから','R326 continue button '+mode);
  assert.equal(r.els.get('title-caption').textContent,adult?'続きは第2章　ミナモちょう':'つづきは 2しょう　ミナモちょう','R326 caption '+mode);assert(adult?/(遊べる|できる)よ$/.test(r.els.get('title-hint').textContent):r.els.get('title-hint').textContent.includes('あそべるよ'),'R326 hint '+mode);
  // R360: the adult hint dropped the kids' word spaces (「おさらいも　遊べるよ」); kids keep them.
  {const h=r.els.get('title-hint').textContent;assert(adult?!/[ 　]/.test(h)&&/(遊べる|できる)よ$/.test(h):/　あそべるよ$/.test(h),'R360 hint '+mode+': '+h);
   // R409: adult mode says the review can be done, not played; a challenge alone is still 遊べるよ.
   if(adult)assert(!h.includes('おさらいも遊べる')&&(!h.includes('おさらい')||/おさらいもできるよ$/.test(h)),'R409 hint: '+h);}
  r.click('start-btn');assert.equal(r.g.modal,'confirm');assert(r.els.get('modal-buttons').children.some(b=>b.textContent===(adult?'始める':'はじめる')),'R326 wipe window button '+mode);
  // R347: the genre line under the title follows the save's mode too, and a chapter 4 save names ノイズの塔 in kanji.
  assert.equal(r.els.get('title-genre').innerHTML,adult?'遊びながらゲーム作りと<br>AIを学ぶRPG':'あそびながら ゲームづくりと<br>AIを まなぶ RPG','R347 genre line '+mode);
  const d4={...data,chapter:4},r4=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(d4)]])});r4.tick();
  assert.equal(r4.els.get('title-caption').textContent,adult?'続きは第4章　ノイズの塔':'つづきは 4しょう　ノイズのとう','R347 chapter 4 caption '+mode);
  if(adult)assert(!/ 第/.test(r4.els.get('title-caption').textContent),'R468: adult caption has no half-width gap before 第');
  if(adult)assert(!/ /.test(r.els.get('title-genre').innerHTML),'R472: adult genre line has no half-width gap between words');
  // R387: once the ending has played (flag towerEnded) the caption says the game is cleared, not 「続きは 第4章」.
  const dc={...d4,flags:{...(d4.flags||{}),towerEnded:true}},rc=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(dc)]])});rc.tick();
  assert.equal(rc.els.get('title-caption').textContent,adult?'全章クリア':'ぜんぶの しょう クリア','R387 cleared caption '+mode);assert(rc.els.get('title-hint').textContent.match(adult?/(遊べる|できる)よ$/:/あそべるよ/)&&!rc.els.get('title-hint').textContent.includes('おさらいも遊べる'),'R387 cleared hint '+mode);}
 // R409: each mix of challenge and notebook gives its own adult hint: the review 「できるよ」, a challenge alone still 「遊べるよ」.
 {const base=JSON.parse(t.saved.get('ryoseiworld-rpg-v5'));const cases=[[{chapter:2,words:['jikkou','item','cost','yobidasu']},'チャレンジも、ことばノートの\nおさらいもできるよ'],[{chapter:2,words:[]},'チャレンジも遊べるよ'],[{chapter:1,bosses:[],words:['jikkou','item','cost','yobidasu']},'ことばノートの\nおさらいもできるよ']];
  for(const [patch,want] of cases){const d={...base,...patch,mode:'adult'},r=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(d)]])});r.tick();assert.equal(r.els.get('title-hint').textContent,want,'R409 adult hint for '+JSON.stringify(patch));}}
 // R389: while a window is open, the field's 話す button and walk help under it are hidden (they showed through cut by the window edge as broken letters).
 assert(html.includes('#stage:has(#modal:not([hidden])) #talk-btn,#stage:has(#modal:not([hidden])) #walk-help{visibility:hidden}'),'R389 field controls hidden under a window');
 assert(html.includes('#stage:has(#modal:not([hidden])) .ending-card{visibility:hidden}'),'R514 ending card hidden under a window so its lines are not cut by the window edge');
 result.push('R389: メニューなどの窓を開いている間は、後ろの「話す」ボタンと歩き方の案内を隠し、窓の縁で切れた字に見えない PASS');
 // R437: with both, the hint names the challenge and the notebook review as two things, not 「チャレンジや〜のおさらい」.
 {const base=JSON.parse(t.saved.get('ryoseiworld-rpg-v5'));for(const mode of ['adult','kids']){const d={...base,chapter:2,words:['jikkou','item','cost','yobidasu'],mode},r=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(d)]])});r.tick();const h=r.els.get('title-hint').textContent;
  assert(!h.includes('チャレンジや')&&h.startsWith('チャレンジも'),'R437 hint '+mode+': '+h);}}
 result.push('R437: タイトルの案内を「チャレンジやことばノートのおさらい」から「チャレンジも、ことばノートのおさらいも」にした PASS');
 result.push('R409: おとなモードのタイトルの案内を「おさらいも遊べるよ」から「おさらいもできるよ」にした（こどもはそのまま） PASS');
 result.push('R387: 全章をクリアしたセーブでは、タイトルが「続きは 第4章」ではなく「全章クリア」になる PASS');
 result.push('R347: おとなモードのセーブがあるとき、タイトルの「遊びながら ゲーム作りと AIを学ぶ RPG」と「続きは 第4章 ノイズの塔」が漢字まじりになる PASS');
 result.push('R472: おとなモードのタイトルの「遊びながらゲーム作りとAIを学ぶRPG」は、語の間に半角の空きを入れない PASS');
 result.push('R468: おとなモードのタイトルの案内は「始まりは第1章」「続きは第4章」と、第の前に半角の空きを入れない PASS');
 result.push('R326: おとなモードのセーブがあるとき、タイトルのボタン・案内・確かめる窓が漢字まじりになる（こどもはひらがなのまま） PASS');
 // F07/F16/F17: hand-edited or stale saves never freeze the loop.
 const base=JSON.parse(t.saved.get('ryoseiworld-rpg-v5'));
 const tut=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...base,map:'room',x:240,y:432,battery:10,items:{rice:0,drink:0,battery:0},summons:['nao'],bosses:[],flags:{}})]])});tut.tick();tut.click('continue-btn');assert.equal(tut.g.screen,'battle');assert(tut.g.battle.tutorial);tut.tick(300);tut.cmd('summon');tut.button('ナオスライム');assert(tut.g.battle.usedSummon);
 for(const patch of [{chapter:2},{dir:7},{map:'constructor'},{exp:'10'},{x:288,y:1130,map:'town'},{x:-5000,y:-5000,map:'town'}]){const b=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...base,bosses:[],...patch})]])});b.tick();if(!b.els.get('continue-btn').disabled){b.click('continue-btn');b.tick(100);assert(b.hasFrame(),'loop alive '+JSON.stringify(patch));assert(!b.g.debugBlocked(b.g.position.x,b.g.position.y),'not stuck '+JSON.stringify(patch));let moved=false;for(const k of ['ArrowDown','ArrowUp','ArrowLeft','ArrowRight']){const p=b.g.position;b.key(k);b.tick(300);b.key(k,true);if(b.g.position.x!==p.x||b.g.position.y!==p.y||b.g.screen!=='field')moved=true;}assert(moved,'can move '+JSON.stringify(patch));assert.equal(typeof b.g.state.exp,'number');assert(b.g.level<=base.level+1);}else assert(patch.chapter||patch.dir||patch.map==='constructor','only broken saves are rejected '+JSON.stringify(patch));}
 result.push('Saves: tutorial resume with 10% battery, chapter 2 / dir 7 / map constructor rejected, exp "10" read as a number, stuck or off-map positions moved to open ground PASS');
 // F18: a fast second tap after the boss intro does not hit にげる.
 const tap=await runtime({saved:new Map(t.saved)});tap.tick();tap.click('continue-btn');tap.g.state.bosses=[];tap.g.debugWarp('electric',5,5.8);tap.tick(16);tap.g.debugEvent([{say:[['BUG KING','どうせ お前には むりだ']]},{battle:'bugking',id:'f18'}]);while(tap.g.dialogue)tap.click('dialogue');assert.equal(tap.g.battle.type,'bugking');const logBefore=tap.g.battle.log;tap.cmd('run');assert.equal(tap.g.battle.log,logBefore);assert(!tap.g.battle.locked);tap.tick(300);tap.cmd('run');assert(tap.g.battle.log.includes('ふさいでいる'));
 result.push('Closing tap is ignored for 250 ms by battle and shop buttons PASS');
 // F24: one victory jingle, then one level-up fanfare and the gained numbers.
 const lv=await runtime();lv.tick();lv.start();lv.tick(3000);lv.g.debugWin();lv.tick(2000);lv.dialogue();const count={victory:0,levelup:0};for(const k of Object.keys(count)){const fn=lv.g.sfx[k];lv.g.sfx[k]=(...a)=>{count[k]++;return fn(...a);};}
 lv.g.state.exp=20;lv.g.debugStartBattle('popup','lv');lv.tick(300);lv.g.debugWin();lv.tick(2000);assert.equal(count.victory,1);assert.equal(count.levelup,1);assert(lv.g.dialogue.lines.some(l=>l[1].includes('レベル 2 に なった')&&l[1].includes('HP+12 こうげき+4')));lv.dialogue();
 result.push('Level-up win: victory sound once, level-up sound once, gained HP/attack shown PASS');
 // R1: battle hero art is ryosei_v3 (same 4x4 layout); the previous art stays in ryosei_v2.
 {const dir=n=>path.join(root,'assets',n),list=n=>JSON.parse(fs.readFileSync(path.join(dir(n),'ryosei_frames.json'),'utf8'));
  const cur=list('ryosei'),v3=list('ryosei_v3'),v2=list('ryosei_v2');
  assert.deepEqual(cur,v3);assert.equal(v2.length,16);assert.notDeepEqual(v2,cur);
  for(const f of cur){assert(fs.readFileSync(path.join(dir('ryosei'),f.file)).equals(fs.readFileSync(path.join(dir('ryosei_v3'),f.file))),f.file);}
  for(const f of v2)assert(fs.existsSync(path.join(dir('ryosei_v2'),f.file)),'v2 '+f.file);
  assert.deepEqual(cur.map(f=>f.row+'_'+f.col).sort(),[0,1,2,3].flatMap(r=>[0,1,2,3].map(c=>r+'_'+c)).sort());}
 result.push('Battle hero art: assets/ryosei matches ryosei_v3 (4x4), old art kept in ryosei_v2 PASS');
 // R2: outdoors the hero rides the kickboard (hero_ride, 1.35x speed); indoors the hero walks (hero_walk_v3). Both face 4 ways.
 {const r=await runtime();r.tick();assert.equal(r.g.assets.hero_ride,16,'loaded hero_ride');assert.equal(r.g.assets.hero_walk,16,'loaded hero_walk');
  assert(r.requests.includes('assets/hero_walk_v3/hero_walk_frames.json'),'indoor walk art comes from hero_walk_v3');assert(r.requests.includes('assets/hero_ride/hero_ride_frames.json'));
  const run=(map,x,y,k)=>{r.g.debugWarp(map,x,y);r.tick(400);const a={...r.g.position};r.key(k);r.tick(200);r.key(k,true);const b=r.g.position;r.imageLog.length=0;r.tick(16);const src=r.imageLog.filter(u=>/assets\/hero_(ride|walk)/.test(u)).at(-1);return{d:Math.hypot(b.x-a.x,b.y-a.y),dir:b.dir,src:src||''};};
  const dirs={ArrowDown:0,ArrowLeft:1,ArrowRight:2,ArrowUp:3};
  for(const [k,dir] of Object.entries(dirs)){const o=run('town',8,27,k);assert.equal(o.dir,dir,'town '+k);assert(o.src.includes('assets/hero_ride/hero_ride_r'+dir+'_'),'town art '+k+' '+o.src);
   const i=run('room',5,9,k);assert.equal(i.dir,dir,'room '+k);assert(i.src.includes('assets/hero_walk_v3/hero_walk_r'+dir+'_'),'room art '+k+' '+i.src);}
  const town=run('town',8,27,'ArrowRight').d,room=run('room',5,9,'ArrowRight').d;assert(room>10,'room moves');assert(Math.abs(town/room-1.35)<.03,'ride is 1.35x walk: '+town+' / '+room);}
 result.push('Hero: kickboard (hero_ride, 1.35x) outdoors, walking (hero_walk_v3) indoors, 4 directions PASS');
 // R3: the title hero rides across the screen; entering the own room from town the first time only, mother says to fold the kickboard.
 {const r=await runtime();r.tick();const rideX=()=>{r.imageLog.length=0;r.imageX.length=0;r.tick(16);const i=r.imageLog.findLastIndex(u=>String(u).includes('assets/hero_ride/hero_ride_r2_'));assert(i>=0,'title hero rides facing right');return r.imageX[i];};
  const x1=rideX();r.tick(1000);const x2=rideX();assert(x2>x1+60,'title hero moves right: '+x1+' -> '+x2);
  r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const enterHome=()=>{r.g.debugWarp('town',6,25.6);r.tick(16);while(r.g.dialogue)r.dialogue();r.key('ArrowUp');r.tick(600);r.key('ArrowUp',true);r.tick(16);assert.equal(r.g.map,'room','entered home '+JSON.stringify([r.g.screen,r.g.position,r.g.dialogue&&r.g.dialogue.lines,r.g.modal]));};
  enterHome();assert(r.g.dialogue,'mother speaks on first entry');const said=r.g.dialogue.lines.map(l=>l.join(' ')).join('\n');assert(said.includes('おかあさん')&&said.includes('いえの なかでは\nキックボード たたみなさい'),said);while(r.g.dialogue)r.dialogue();
  enterHome();assert(!r.g.dialogue,'second entry is quiet');r.click('menu-btn');r.button('セーブ');while(r.g.dialogue)r.dialogue();await settle();
  const again=await runtime({saved:new Map(r.saved)});again.tick();again.click('continue-btn');again.tick(16);while(again.g.dialogue)again.dialogue();
  again.g.debugWarp('town',6,25.6);again.tick(16);while(again.g.dialogue)again.dialogue();again.key('ArrowUp');again.tick(600);again.key('ArrowUp',true);again.tick(16);assert.equal(again.g.map,'room');assert(!again.g.dialogue,'quiet after reload '+JSON.stringify(again.g.dialogue&&again.g.dialogue.lines)+JSON.stringify(JSON.parse(r.saved.get('ryoseiworld-rpg-v5')||'{}').flags));}
 result.push('Title: hero rides the kickboard across; mother says "fold the kickboard" on the first entry home only (also after reload) PASS');
 // R5: event steps (say, choice, quiz, join, give, take, flag, if) run from data only; every step in the chapter data names something that exists.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const D=r.g.GAME_DATA,verbs=['say','proto','choice','quiz','join','give','take','flag','if','save','battle','warp','transport','inn','music','shake','flash','wait','chapterClear','ending','bond','gift','finale'];
  const check=(steps,where)=>{assert(Array.isArray(steps),where);for(const s of steps){const v=verbs.filter(k=>Object.hasOwn(s,k));assert.equal(v.length,1,where+' one verb '+JSON.stringify(s));
   if(v[0]==='proto')assert(['lesson','play','sprite','text','deploy'].includes(s.proto),where+' prototype mode');
   if(v[0]==='say'&&typeof s.say==='string')assert(Object.hasOwn(D.dialogue,s.say),where+' dialogue '+s.say);
   if(['give','take'].includes(v[0]))assert(Object.hasOwn(D.items,s[v[0]]),where+' item '+s[v[0]]);if(v[0]==='join')assert(Object.hasOwn(D.summons,s.join),where+' summon '+s.join);
   if(v[0]==='choice'){assert(s.options.length>=2&&s.options.length<=3,where+' choice 2-3');for(const o of s.options)assert(o.text.length<=16,where+' choice text fits');s.options.forEach((o,i)=>check(o.then||[],where+'.choice'+i));}
   if(v[0]==='quiz')for(const q of s.quiz){assert.equal(q.options.length,3,where+' quiz 3 options');assert(q.answer>=0&&q.answer<3);}
   if(v[0]==='if'){check(s.then||[],where+'.then');check(s.else||[],where+'.else');}
   if(v[0]==='battle'){assert(Object.hasOwn(D.enemies,s.battle),where+' enemy '+s.battle);check(s.win||[],where+'.win');check(s.lose||[],where+'.lose');}
   if(['warp'].includes(v[0]))assert(Object.hasOwn(D.maps,s.warp),where+' map '+s.warp);if(v[0]==='transport')for(const t of s.stops)assert(Object.hasOwn(D.maps,t.map),where+' stop '+t.map);if(v[0]==='music'&&s.music)assert(Object.hasOwn(D.music,s.music),where+' music '+s.music);
   if(v[0]==='bond')assert(Object.hasOwn(D.bonds,s.bond),where+' bond '+s.bond);if(v[0]==='gift'){assert(Object.hasOwn(D.bonds,s.to),where+' gift to '+s.to);assert((D.bonds[s.to].likes||[]).includes(s.gift),where+' gift is liked '+s.gift);assert(!D.items[s.gift]?.key,where+' a key item is not a gift '+s.gift);}}};
  for(const [id,steps] of Object.entries(D.events))check(steps,'events.'+id);
  for(const m of Object.values(D.maps))for(const o of m.objects)if(o.event)assert(Object.hasOwn(D.events,o.event),'event '+o.event);
  assert(D.maps.town.objects.find(o=>o.id==='police').event==='police','chapter 1 police talk is an event');
  const read=()=>r.g.dialogue.lines.map(l=>l[1]).join('\n'),flags=r.g.state.flags,items=r.g.state.items;delete flags.test;
  const ev=[{say:[['テスト','こんにちは、{name}。']]},
   {choice:'どっちに する？',who:'テスト',options:[{text:'みぎ',then:[{flag:'test',value:'right'}]},{text:'ひだり',then:[{flag:'test',value:'left'},{give:'rice',n:2}]}]},
   {quiz:[{q:'1+1は？',options:['1','2','3'],answer:1},{q:'あおい のは？',options:['そら','トマト','バナナ'],answer:0,right:[['テスト','せいかい！']]}],who:'テスト'},
   {take:'rice'},{say:'noSuchLine'},{join:'code'},{flag:'quizDone'},
   {if:{flag:'test'},then:[{if:{not:'nothing'},then:[{flag:'ifOk'}]},{if:{flag:'zakoWins',atLeast:99},then:[{flag:'ifBad'}]}],else:[{flag:'ifBad'}]}];
  const rice=items.rice;let done=false;r.g.debugEvent(ev,()=>{done=true;});assert(read().includes('こんにちは、'+r.g.state.aiName+'。'),read());while(r.g.dialogue)r.dialogue();r.tick(300);
  assert.equal(r.g.modal,'event');assert(r.els.get('modal-copy').textContent.includes('どっちに'));r.key('Escape');r.click('menu-btn');assert.equal(r.g.modal,'event','escape and the menu button do not drop a choice');
  r.button('ひだり');assert.equal(flags.test,'left');assert.equal(items.rice,rice+2);
  assert(r.els.get('modal-copy').textContent.includes('もんだい 1 / 2'));r.button('3');assert(read().includes('ちがう'));while(r.g.dialogue)r.dialogue();r.tick(300);
  assert(r.els.get('modal-copy').textContent.includes('もんだい 1 / 2'),'wrong answer asks again');r.button('2');assert(r.els.get('modal-copy').textContent.includes('もんだい 2 / 2'));r.button('そら');assert(read().includes('せいかい'));while(r.g.dialogue)r.dialogue();
  assert.equal(items.rice,rice+1);assert(r.g.summons.includes('code'));assert(flags.quizDone);assert(flags.ifOk&&!flags.ifBad,'if branches');assert(done,'event calls done at the end');
  for(const b of r.els.get('modal-buttons').children)assert(b.textContent.length<=16,'choice text fits');
  // The police event branches on the key flag and the number of quiet noises, as the old code did.
  delete flags.key;flags.zakoWins=2;assert(talk(r,'town',9.5,20.5).includes('しずめたら'));while(r.g.dialogue)r.dialogue();assert(!flags.key);
  flags.zakoWins=3;assert(talk(r,'town',9.5,20.5).includes('カギを もらった'));while(r.g.dialogue)r.dialogue();assert(flags.key);await settle();assert(JSON.parse(r.saved.get('ryoseiworld-rpg-v5')).flags.key,'key is saved');
  assert(talk(r,'town',9.5,20.5).includes('まいごの ノイズ'));while(r.g.dialogue)r.dialogue();}
 result.push('Events: say/choice/quiz/join/give/take/flag/if from data, wrong quiz answer asks again, escape keeps a choice open, police talk is an event PASS');
 // R6: event steps for battle, warp, transport, inn, music, shake, flash, wait, chapterClear, ending, and door / warp / trigger cells on the map.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const D=r.g.GAME_DATA,flags=r.g.state.flags;r.g.debugWarp('electric',5,11);r.tick(400);let done=0;
  r.g.debugDamage(20);r.tick(2000);r.g.state.battery=40;
  r.g.debugEvent([{music:'boss'},{shake:true,ms:400,power:8},{flash:'#ffffff',ms:300},{wait:600},{battle:'crow',id:'t6',win:[{flag:'won'}],lose:[{flag:'lost'}]},{inn:true},
   {transport:'バス',stops:[{text:'じぶんの へや',map:'room',at:[5,9]},{text:'ひみつの みせ',map:'store',at:[5,10],if:'secret'}]},{warp:'electric',at:[5,11]}],()=>{done++;});
  assert.equal(r.g.state.music,'boss');assert(r.g.fx.shakeUntil>0&&r.g.fx.shake===8);assert(r.g.fx.flashUntil>0);
  const at={...r.g.position};r.key('ArrowRight');r.tick(300);r.key('ArrowRight',true);assert.equal(r.g.position.x,at.x,'wait holds the player');assert.equal(r.g.screen,'field');
  r.key('Escape');r.tick(16);assert.equal(r.g.modal,'','escape does not open the menu during a wait');r.click('menu-btn');r.tick(16);assert.equal(r.g.modal,'','the menu button does not open the menu during a wait');
  r.tick(400);assert.equal(r.g.screen,'battle','battle starts after the wait');const wins=flags.zakoWins;r.g.debugWin();r.tick(2000);while(r.g.dialogue)r.dialogue();assert(flags.won&&!flags.lost);assert.equal(flags.zakoWins,wins,'event battles do not count as street noises');
  assert.equal(r.g.hp.hp,r.g.hp.maxHp,'inn heals');assert.equal(r.g.battery,100);r.tick(300);
  assert.equal(r.g.modal,'event');const stops=r.els.get('modal-buttons').children.map(b=>b.textContent);assert.deepEqual(stops,['じぶんの へや','やめる'],'hidden stop needs its flag');
  r.button('じぶんの へや');assert.equal(r.g.map,'electric','warp after transport');assert.equal(done,1);
  flags.secret=true;r.g.debugWarp('town',8,27);r.g.debugEvent([{transport:'バス',stops:[{text:'ひみつの みせ',map:'store',at:[5,10],if:'secret'}]}]);r.tick(300);r.button('ひみつの みせ');assert.equal(r.g.map,'store');
  // Losing an event battle with lose steps goes on from them.
  r.g.debugWarp('town',8,27);r.g.debugEvent([{battle:'crow',lose:[{flag:'lost'}]}]);assert.equal(r.g.screen,'battle');r.tick(300);r.g.debugDamage(999);for(let i=0;i<40&&r.g.screen==='battle';i++){r.tick(500);while(r.g.dialogue)r.dialogue();}
  assert.equal(r.g.screen,'field');assert(flags.lost);assert.equal(r.g.hp.hp,Math.ceil(r.g.hp.maxHp/2));
  // Map cells: trigger (once), warp floor and door.
  D.events.t6cell=[{say:[['テスト','ふんだ！']]}];D.maps.town.cells=[{x:9,y:27,trigger:'t6cell',once:'t6once'},{x:7,y:27,warp:'room',at:[5,9]},{x:8,y:28.2,door:'store',at:[5,10]}];
  const walk=(x,y,k,ms=200)=>{r.g.debugWarp('town',x,y);r.tick(16);r.key(k);r.tick(ms);r.key(k,true);r.tick(16);};
  walk(8.4,27,'ArrowRight');assert(r.g.dialogue&&r.g.dialogue.lines[0][1]==='ふんだ！','trigger cell runs its event');while(r.g.dialogue)r.dialogue();assert(flags.t6once);
  walk(8.4,27,'ArrowRight');assert(!r.g.dialogue,'once trigger stays quiet');
  walk(7.6,27,'ArrowLeft');assert.equal(r.g.map,'room','warp floor');assert(r.g.fx.flashUntil>0);
  walk(8,27.5,'ArrowDown');assert.equal(r.g.map,'store','door cell');delete D.maps.town.cells;
  // chapterClear saves at the head of the next chapter and the card button starts it; without a next chapter it goes to the title.
  D.chapters[2]={title:'テスト',town:'store',start:['store',5,10],boss:'none',quests:D.chapters[1].quests,zakoGoal:3,keyFlag:'key',serverItem:'battery',recruit:'code'};
  r.g.debugWarp('town',8,27);r.g.debugEvent([{chapterClear:true},{flag:'ch2go'}]);assert.equal(r.g.screen,'ending');assert(r.els.get('ending-heading').textContent.includes('2しょう'));
  assert.equal(r.els.get('ending-title').textContent,'つぎの しょうへ');assert.equal(r.els.get('ending-eyebrow').textContent,'CHAPTER 1 COMPLETE');await settle();assert.equal(JSON.parse(r.saved.get('ryoseiworld-rpg-v5')).chapter,2,'saved at chapter 2');
  r.click('ending-title');assert.equal(r.g.screen,'field');assert.equal(r.g.chapter,2);assert.equal(r.g.map,'store');assert(flags.ch2go);assert.equal(flags.zakoWins,0,'noise count starts over');
  r.g.debugEvent([{ending:[['','みんな、ありがとう。']],title:'おしまい'}]);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'ending');assert.equal(r.els.get('ending-heading').textContent,'おしまい');assert.equal(r.els.get('ending-eyebrow').textContent,'THE END');assert(!r.els.get('ending-copy').textContent.includes('あかりが'));
  assert.equal(r.els.get('ending-title').textContent,'タイトルへ');r.click('ending-title');assert.equal(r.g.screen,'title');}
 result.push('Events: battle win/lose steps, warp, transport (flag stops), inn, music, shake, flash, wait, chapterClear to the next chapter, ending; trigger/warp/door cells PASS');
 // R7: save format 2 (saveVersion, towns); a format 1 save (no saveVersion) is upgraded and goes on; chapter entry and flag helpers for checks.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();await settle();
  const now=JSON.parse(r.saved.get('ryoseiworld-rpg-v5'));assert.equal(now.saveVersion,2);assert.deepEqual(now.towns,[1]);assert.equal(now.version,5);
  const old={...now};delete old.saveVersion;delete old.towns;old.flags={...old.flags,oldFlag:true};old.level=3;
  const o=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(old)]])});o.tick();assert(!o.els.get('continue-btn').disabled,'format 1 save can continue');o.click('continue-btn');o.tick(16);while(o.g.dialogue)o.dialogue();
  assert.equal(o.g.screen,'field');assert.equal(o.g.level,3);assert(o.g.debugFlags().oldFlag);assert.deepEqual([...o.g.state.towns],[1]);
  o.click('menu-btn');o.button('セーブ');while(o.g.dialogue)o.dialogue();await settle();const up=JSON.parse(o.saved.get('ryoseiworld-rpg-v5'));assert.equal(up.saveVersion,2);assert.deepEqual(up.towns,[1]);assert(up.flags.oldFlag);
  const sd=await runtime({sdk:true});sd.tick();sd.start();await settle();assert.equal(sd.saves.at(-1).saveVersion,2,'cloud save carries format 2');assert.deepEqual(sd.saves.at(-1).towns,[1]);
  // Flag helpers and the chapter entry.
  assert.equal(r.g.debugFlags().r7,undefined);r.g.debugSetFlag('r7');assert.equal(r.g.debugFlags().r7,true);r.g.debugSetFlag('r7n',4);assert.equal(r.g.state.flags.r7n,4);
  const f=r.g.debugFlags();f.r7=false;assert.equal(r.g.state.flags.r7,true,'debugFlags returns a copy');
  assert.equal(r.g.debugStartChapter(9),false);assert(r.g.debugStartChapter(1));assert.equal(r.g.screen,'field');assert.equal(r.g.chapter,1);assert.equal(r.g.map,'town');assert.equal(r.g.level,1);assert(r.g.state.flags.tutorial);
  const D=r.g.GAME_DATA;D.chapters[2]={title:'テスト',town:'store',boss:'none',recruit:'nao',quests:D.chapters[1].quests,zakoGoal:3,keyFlag:'key',serverItem:'battery'};
  assert(r.g.debugStartChapter(2));assert.equal(r.g.chapter,2);assert.equal(r.g.map,'store');assert.equal(r.g.level,5);assert.equal(r.g.hp.maxHp,D.rules.baseHp+4*D.rules.hpPerLevel);
  assert(r.g.summons.includes('code'),'earlier recruits join');assert(r.g.state.bosses.includes('bugking'));assert.deepEqual([...r.g.state.towns],[1,2]);assert(r.g.state.items.rice>=3);
  r.tick(500);assert.equal(r.g.screen,'field');}
 // R34: the menu stays shut during a wait step, and the line after the wait is not under a menu.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(400);
  r.g.debugEvent([{wait:800},{say:[['テスト','まったね。']]},{choice:'どうする？',who:'テスト',options:[{text:'はい',then:[{flag:'r34'}]},{text:'いいえ'}]}]);
  for(let i=0;i<5;i++){r.key('Escape');r.tick(16);assert.equal(r.g.modal,'','escape during wait '+i);r.click('menu-btn');r.tick(16);assert.equal(r.g.modal,'','menu button during wait '+i);r.tick(100);}
  r.tick(400);assert(r.g.dialogue&&r.g.dialogue.lines[0][1]==='まったね。','the line after the wait shows');assert.equal(r.g.modal,'','no menu over the line');
  r.key('Escape');r.click('menu-btn');assert.equal(r.g.modal,'','no menu while the line shows');while(r.g.dialogue)r.dialogue();r.tick(300);
  assert.equal(r.g.modal,'event','the choice after the wait shows');r.button('はい');assert(r.g.state.flags.r34);
  r.tick(100);r.click('menu-btn');assert.equal(r.g.modal,'menu','the menu opens again after the event');r.key('Escape');assert.equal(r.g.modal,'');}
 result.push('Events: the menu stays shut during a wait step; the line and choice after it are not under a menu PASS');
 result.push('Saves: format 2 (saveVersion 2, towns), format 1 upgraded on continue and in the next save, cloud allowlist; debugStartChapter / debugFlags / debugSetFlag PASS');
 // R9: bonds in chapter data; the bond step raises hearts (0-5) with a line, the gift step takes a liked item once per kind; saved and restored.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(400);
  const D=r.g.GAME_DATA,st=r.g.state,read=()=>r.g.dialogue?r.g.dialogue.lines.map(l=>l[1]).join('\n'):'',wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
  assert(Object.keys(D.bonds).length>=1,'chapter 1 writes bonds');
  for(const [id,b] of Object.entries(D.bonds)){assert(['family','friend','love'].includes(b.kind),id+' kind');assert(b.name&&wide(b.name)<=10,id+' name fits');for(const it of b.likes||[])assert(Object.hasOwn(D.items,it),id+' likes '+it);
   assert(typeof b.spirit==='number'?b.spirit>=0&&b.spirit<16:Object.hasOwn(D.summons,b.spirit),id+' spirit');}
  let tones=0;const bondSfx=r.g.sfx.bond;r.g.sfx.bond=(...a)=>{tones++;return bondSfx(...a);};
  assert.equal(r.g.bonds.mother??0,0);assert.equal(r.g.fx.flashUntil,0,'no flash before a bond deepens');let done=0;r.g.debugEvent([{bond:'mother'}],()=>done++);assert.equal(read(),'おかあさんとの\nきずなが ふかまった！');assert.equal(tones,1);
  assert(r.g.fx.flashUntil>0,'a deepened bond lands with a screen flash, not just a sound');assert.notEqual(r.g.fx.flash,'#fff','the bond flash uses its own warm colour');
  for(const l of r.g.dialogue.lines)for(const row of l[1].split('\n'))assert(wide(row)<=12,'bond line fits '+row);while(r.g.dialogue)r.dialogue();assert.equal(done,1);assert.equal(r.g.bonds.mother,1);
  r.g.debugEvent([{bond:'mother',n:9}]);while(r.g.dialogue)r.dialogue();assert.equal(r.g.bonds.mother,5,'hearts stop at 5');
  r.g.debugEvent([{bond:'mother'}],()=>done++);assert(!r.g.dialogue,'no line when hearts are full');assert.equal(done,2);
  r.g.debugEvent([{bond:'nobody'}],()=>done++);assert.equal(done,3,'unknown bond goes on');
  // gift: liked, once per kind; not liked, missing items and repeats do not take the item.
  assert.equal(r.g.debugBond('mother',0),0);assert.equal(r.g.debugBond('nobody',2),false);st.items.rice=2;st.items.drink=1;
  r.g.debugEvent([{gift:'rice',to:'mother'}]);assert(read().includes('おかあさんに\nおにぎりを\nあげた。'),read());for(let i=0;i<6&&r.g.dialogue&&!read().includes('きずなが');i++)r.click('dialogue');assert(read().includes('きずなが ふかまった'),read());while(r.g.dialogue)r.dialogue();
  assert.equal(st.items.rice,1);assert.equal(r.g.bonds.mother,1);
  r.g.debugEvent([{gift:'rice',to:'mother'}]);assert(read().includes('もう あげた'),read());while(r.g.dialogue)r.dialogue();assert.equal(st.items.rice,1,'a repeated gift keeps the item');assert.equal(r.g.bonds.mother,1,'gift raises once per kind');
  r.g.debugEvent([{gift:'drink',to:'mother'}]);assert(read().includes('いらない'),read());while(r.g.dialogue)r.dialogue();assert.equal(st.items.drink,1);assert.equal(r.g.bonds.mother,1);
  st.items.drink=0;r.g.debugEvent([{gift:'drink',to:'sister'}]);assert(read().includes('もっていない'),read());while(r.g.dialogue)r.dialogue();assert.equal(r.g.bonds.sister??0,0);
  st.items.drink=1;r.g.debugEvent([{gift:'drink',to:'sister'}]);while(r.g.dialogue)r.dialogue();assert.equal(r.g.bonds.sister,1);assert.equal(st.items.drink,0);
  // Every gift line fits 12 full-width characters a row, with the longest names in the data (key items such as はじめて つくった ゲーム are never gifts).
  const longest=Object.values(D.bonds).map(b=>b.name).sort((a,b)=>wide(b)-wide(a))[0],longItem=Object.keys(D.items).filter(k=>!D.items[k].key).sort((a,b)=>wide(D.items[b].name)-wide(D.items[a].name))[0];
  D.bonds.r9long={name:longest,kind:'friend',spirit:1,likes:[longItem]};st.items[longItem]=1;
  for(const ev of [[{gift:longItem,to:'r9long'}],[{gift:longItem,to:'r9long'}],[{gift:'rice',to:'r9long'}],[{bond:'r9long'}]]){st.items[longItem]=ev[0].gift===longItem&&!st.gifts.r9long?1:0;r.g.debugEvent(ev);
   while(r.g.dialogue){for(const l of r.g.dialogue.lines)for(const row of l[1].split('\n'))assert(wide(row)<=12,'gift line fits '+row);r.click('dialogue');}}
  // At five hearts a gift is not used up.
  r.g.debugBond('r9long',5);st.items.rice=1;D.bonds.r9long.likes.push('rice');r.g.debugEvent([{gift:'rice',to:'r9long'}]);assert(read().includes('なかよし'),read());while(r.g.dialogue)r.dialogue();assert.equal(st.items.rice,1,'full hearts keep the gift');
  delete D.bonds.r9long;delete st.bonds.r9long;delete st.gifts.r9long;assert.equal(r.g.debugBond('constructor',3),false);
  r.g.debugBond('mother',3);r.tick(300);r.click('menu-btn');r.button('セーブ');while(r.g.dialogue)r.dialogue();await settle();
  const sv=JSON.parse(r.saved.get('ryoseiworld-rpg-v5'));assert.deepEqual(sv.bonds,{mother:3,sister:1});assert.deepEqual(sv.gifts,{mother:['rice'],sister:['drink']});
  const back=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...sv,bonds:{...sv.bonds,sister:'9',ghost:4},gifts:{...sv.gifts,ghost:['rice']}})]])});back.tick();back.click('continue-btn');back.tick(16);while(back.g.dialogue)back.dialogue();
  assert.deepEqual(JSON.parse(JSON.stringify(back.g.bonds)),{mother:3,sister:5},'bonds come back, clamped, unknown people dropped');assert.deepEqual(JSON.parse(JSON.stringify(back.g.state.gifts)),{mother:['rice'],sister:['drink']});
  back.g.debugEvent([{gift:'rice',to:'mother'}]);assert(back.g.dialogue.lines[0][1].includes('もう あげた'),'gift memory survives a reload');while(back.g.dialogue)back.dialogue();
  const old=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...sv,bonds:undefined,gifts:undefined})]])});old.tick();assert(!old.els.get('continue-btn').disabled,'a save without bonds continues');old.click('continue-btn');old.tick(16);assert.deepEqual(JSON.parse(JSON.stringify(old.g.bonds)),{});
  const sd=await runtime({sdk:true});sd.tick();sd.start();sd.tick(1000);sd.g.debugWin();sd.tick(2100);while(sd.g.dialogue)sd.dialogue();sd.g.debugBond('sister',2);sd.tick(300);sd.click('menu-btn');sd.button('セーブ');while(sd.g.dialogue)sd.dialogue();await settle();
  assert.deepEqual(JSON.parse(JSON.stringify(sd.saves.at(-1).bonds)),{sister:2},'cloud save carries bonds');assert.deepEqual(JSON.parse(JSON.stringify(sd.saves.at(-1).gifts)),{});}
 result.push('Bonds: chapter data, bond step (+line, sound, cap 5), gift once per kind (liked, held), save and reload, debugBond PASS');
 // R10: guardian spirits float by people once Sora is awake; hearts 0-1 grey, 2+ colour, 5 glow.
 {const r=await runtime();r.tick();const D=r.g.GAME_DATA;assert.equal(r.g.assets.spirits,16,'loaded spirits');
  for(const [id,sp] of Object.entries({...D.spirits,...Object.fromEntries(Object.entries(D.bonds).map(([k,b])=>[k,b.spirit]))}))assert(typeof sp==='number'?Number.isInteger(sp)&&sp>=0&&sp<16:Object.hasOwn(D.summons,sp),'spirit of '+id);
  r.g.debugWarp('town',6,23.6);r.tick(32);assert.equal(r.g.spirits.length,0,'no spirits before Sora wakes');
  r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',6,23.6);r.tick(32);
  const at=id=>r.g.spirits.find(s=>s.id===id);assert(at('mother')&&at('sister')&&at('grandma'),JSON.stringify(r.g.spirits));
  assert.equal(at('mother').stage,'gray');assert.equal(at('mother').kind,'summons','mother shows Nao');assert.equal(at('grandma').kind,'spirits');assert.equal(at('grandma').frame,14);
  r.g.debugBond('mother',1);r.tick(32);assert.equal(at('mother').stage,'gray');r.g.debugBond('mother',2);r.tick(32);assert.equal(at('mother').stage,'color');r.g.debugBond('mother',5);r.tick(32);assert.equal(at('mother').stage,'glow');
  const n0=r.g.spirits.length,ys=[];for(let i=0;i<8;i++){r.tick(250);ys.push(at('grandma').y);}assert.equal(r.g.spirits.length,n0);assert(Math.max(...ys)-Math.min(...ys)>=6,'spirits bob up and down '+ys);assert(!r.g.spirits.some(s=>s.id==='dog'||s.id==='cat'),'pets have no spirit');
  // R230: mother's grey Nao floated on the home's gate wall and read as a town noise; her spirit's centre now stays west of the home picture and clear of the bike.
  {const T=48,obj=id=>D.maps.town.objects.find(o=>o.id===id),home=obj('home'),bike=obj('bike'),m=at('mother'),homeL=home.x*T-home.w/2,bikeR=bike.x*T+bike.w/2;assert(m.x<homeL&&m.x-22>=bikeR,`mother's spirit x ${m.x} is between the bike (to ${bikeR}) and the home (from ${homeL})`);}
  // R1465: mother's spirit floated between her and grandma above and read as grandma's second one (mobile-25); it now floats over her head, or at a side clearly nearer to her (grandma at least 1.5 times as far).
  // R1466: the spirit over her head was still only 1.4 times as far from grandma (mobile-25); now grandma is at least 1.7 times as far, whichever place the spirit takes.
  {const T=48,obj=id=>D.maps.town.objects.find(o=>o.id===id),m=at('mother'),mo=obj('mother'),gm=obj('grandma'),d=o=>Math.hypot(m.x-o.x*T,m.y-22-(o.y*T-32));assert(d(gm)>=1.7*d(mo),`mother's spirit (${m.x},${m.y}) is ${d(mo)|0}px from her and ${d(gm)|0}px from grandma`);}
  {const T=48,obj=id=>D.maps.town.objects.find(o=>o.id===id),m=at('mother'),mo=obj('mother'),gm=obj('grandma'),d=o=>Math.hypot(m.x-o.x*T,m.y-22-(o.y*T-32));assert(m.side===0&&Math.abs(m.x-mo.x*T)<1||d(gm)>=1.5*d(mo),`mother's spirit (${m.x},${m.y}) is ${d(mo)|0}px from her and ${d(gm)|0}px from grandma`);}
  // R279: a spirit by the screen edge was cut in half (mobile-16); with its person at least 30px inside the screen, the spirit picture stays on it.
  {const T=48,bad=[];const tw=D.maps.town.tiles[0].length,th=D.maps.town.tiles.length;let seen=0;for(const [wx,wy] of [[tw/2,th/2],[6,23.6],[9,16],[11,12],[4,30],[8,20],[12,26]]){r.g.debugWarp('town',wx,wy);r.tick(32);const c=r.g.camera;for(const s of r.g.spirits){const o=D.maps.town.objects.find(b=>b.id===s.id);if(!o||o.x*T<c.x+30||o.x*T>c.x+540-30)continue;seen++;if(s.x-22<c.x||s.x+22>c.x+540)bad.push(`${s.id}@${wx},${wy}: x ${s.x} camera ${c.x}`);}}assert(seen>=3,'spirits checked '+seen);assert.deepEqual(bad,[],'spirits stay on screen');}
  r.g.debugWarp('room',5,9);r.tick(32);assert.equal(r.g.spirits.length,0,'nobody in the room');
  const scene=r.g.smokeScenes.find(s=>s.name==='spirits');scene.run();r.tick(32);assert.deepEqual(['glow','color','gray'],['mother','sister','grandma'].map(id=>at(id).stage),'the smoke scene shows all three');}
 result.push('Spirits: none before Sora wakes; by people in town, grey at 0-1 hearts, colour at 2+, glow at 5; smoke scene shows the three PASS');
 // R11: bond rewards per heart count give weapons and money with a line; weapons are saved; debugGiveWeapon.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const D=r.g.GAME_DATA,st=r.g.state,wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);assert.deepEqual([...r.g.weapons],['fuku'],'fuku from the start');
  assert.deepEqual(Object.keys(D.weapons).sort(),['barrier','charge','fuku','letter','onigiri','rainbow','rapid','twin'],'the eight weapons of SPEC_V6 3');
  for(const [id,b] of Object.entries(D.bonds))for(const [h,rw] of Object.entries(b.rewards||{})){assert(Number(h)>=1&&Number(h)<=5,id+' reward heart '+h);if(rw.weapon)assert(Object.hasOwn(D.weapons,rw.weapon),id+' weapon '+rw.weapon);}
  const money=st.money,all=[];r.g.debugEvent([{bond:'mother',n:3}]);while(r.g.dialogue){all.push(...r.g.dialogue.lines.map(l=>l[1]));r.click('dialogue');}
  const text=all.join('\n');assert(text.includes('おかあさんの 守護霊が\nちからを かしてくれた！\n〔if バリア〕'),text);assert(text.includes('おこづかいを\n100えん もらった。'),text);
  for(const row of text.split('\n'))assert(wide(row)<=12,'reward line fits '+row);
  assert.equal(st.money,money+100);assert([...r.g.weapons].includes('barrier'));
  r.g.debugEvent([{bond:'mother',n:2}]);while(r.g.dialogue)r.dialogue();assert([...r.g.weapons].includes('onigiri'));assert.equal(st.money,money+300,'money at 5 hearts');
  D.bonds.r11f={name:'テストの ひと',kind:'friend',spirit:1,rewards:{1:{money:30,weapon:'barrier'}}};const m2=st.money;r.g.debugEvent([{bond:'r11f'}]);const t2=[];while(r.g.dialogue){t2.push(...r.g.dialogue.lines.map(l=>l[1]));r.click('dialogue');}
  assert(t2.join('\n').includes('おれいを\n30えん'),t2.join());assert(!t2.join('\n').includes('ちからを'),'a weapon already held is not given twice');assert.equal(st.money,m2+30);delete D.bonds.r11f;delete st.bonds.r11f;
  assert.equal(r.g.debugGiveWeapon('nothing'),false);assert(r.g.debugGiveWeapon('letter'));assert(r.g.debugGiveWeapon('letter'));assert.equal([...r.g.weapons].filter(w=>w==='letter').length,1);
  r.tick(300);r.click('menu-btn');r.button('セーブ');while(r.g.dialogue)r.dialogue();await settle();const sv=JSON.parse(r.saved.get('ryoseiworld-rpg-v5'));assert.deepEqual(sv.weapons,['fuku','barrier','onigiri','letter']);
  const back=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...sv,weapons:['letter','ghost','letter',3]})]])});back.tick();back.click('continue-btn');back.tick(16);while(back.g.dialogue)back.dialogue();
  assert.deepEqual([...back.g.weapons],['fuku','letter','barrier','onigiri'],'weapons come back cleaned, fuku kept, reached rewards held');
  const old=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...sv,weapons:undefined})]])});old.tick();old.click('continue-btn');old.tick(16);assert.deepEqual([...old.g.weapons],['fuku','barrier','onigiri'],'a save without weapons gets the weapons its hearts reached');
  const r9=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...sv,weapons:undefined,bonds:{mother:3}})]])});r9.tick();r9.click('continue-btn');r9.tick(16);assert.deepEqual([...r9.g.weapons],['fuku','barrier'],'a save with hearts but no weapons gets the reached weapons');
  const sd=await runtime({sdk:true});sd.tick();sd.start();sd.tick(1000);sd.g.debugWin();sd.tick(2100);while(sd.g.dialogue)sd.dialogue();sd.g.debugGiveWeapon('twin');sd.tick(300);sd.click('menu-btn');sd.button('セーブ');while(sd.g.dialogue)sd.dialogue();await settle();
  assert.deepEqual([...sd.saves.at(-1).weapons],['fuku','twin'],'cloud save carries weapons');}
 result.push('Bond rewards: weapons and money (おこづかい / おれい) per heart count with lines, no double weapon; weapons saved, cleaned on load, cloud allowlist; debugGiveWeapon PASS');
 // R36: the menu lists bonds (met people: 家/友/恋, hearts, spirit, next reward hint) and weapons; rows fit 540 wide; met is saved.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const D=r.g.GAME_DATA,st=r.g.state,wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0),copy=()=>r.els.get('modal-copy').textContent,fits=t=>{for(const row of t.split('\n'))assert(wide(row)<=17,'menu row fits '+row);};
  r.click('menu-btn');r.button('きずな');assert.equal(r.g.modal,'bonds');assert(copy().includes('はなしかけて'),copy());fits(copy());r.button('もどる');assert.equal(r.g.modal,'menu');r.button('もどる');
  r.g.debugWarp('town',4.5,26.3);st.dir=3;r.tick(16);r.click('talk-btn');while(r.g.dialogue)r.dialogue();if(r.g.modal==='event'){r.tick(400);r.button('やめておく');}while(r.g.dialogue)r.dialogue();r.tick(300);assert([...st.met].includes('mother'),'talking to mother meets her');
  r.click('menu-btn');r.button('きずな');let c=copy();assert(c.includes('〔家〕おかあさん　♡♡♡♡♡\n守護霊 ナオスライム\nつぎ ♥2で おこづかい'),c);assert(!c.includes('いもうと'),'sister not met yet');fits(c);r.button('もどる');r.button('もどる');
  r.g.debugBond('mother',3);r.g.debugBond('sister',1);r.click('menu-btn');r.button('きずな');c=copy();assert(c.includes('♥♥♥♡♡\n守護霊 ナオスライム\nつぎ ♥5で あたらしい ぶき'),c);assert(c.includes('〔家〕いもうと　　♥♡♡♡♡\n守護霊 うさぎ\nつぎ ♥2で へそくり'),'R376: hearts line up under おかあさん '+c);fits(c);r.button('もどる');
  D.bonds.r36={name:'テストの ひと',kind:'love',spirit:15,rewards:{1:{money:5}}};r.g.debugBond('r36',5);r.button('きずな');c=copy();assert(c.includes('〔恋〕テストの ひと　♥♥♥♥♥\n守護霊 きんぎょ\nごほうびは ぜんぶ もらった'),c);fits(c);D.bonds.r106={name:'ながい なまえの ともだち',kind:'friend',spirit:15,rewards:{}};r.g.debugBond('r106',2);r.button('もどる');r.button('きずな');c=copy();assert(c.includes('〔友〕ながい なまえの ともだち\n♥♥♡♡♡'),'R106: a long name keeps its hearts on the next row '+c);delete D.bonds.r106;delete D.bonds.r36;delete st.bonds.r36;r.button('もどる');
  r.button('ぶき');assert.equal(r.g.modal,'weapons');c=copy();assert(c.startsWith('〔フク・ショット〕\nまっすぐ みぎへ うつ'),c);assert(!c.includes('〔if バリア〕'));assert(c.includes('\n\nもっていない ぶきが あと 7つ。\nきずなで もらえる。'),c);assert(!c.includes('ふえる'),'R436');fits(c);
  for(const w of Object.keys(D.weapons))r.g.debugGiveWeapon(w);r.button('もどる');r.button('ぶき');c=copy();assert(c.includes('ぜんぶ そろった'),c);for(const w of Object.values(D.weapons)){assert(w.desc,w.name+' desc');assert(c.includes(w.name));}fits(c);r.button('もどる');r.button('もどる');
  r.tick(300);r.click('menu-btn');r.button('セーブ');while(r.g.dialogue)r.dialogue();await settle();const sv=JSON.parse(r.saved.get('ryoseiworld-rpg-v5'));assert.deepEqual(sv.met,['mother']);
  const back=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...sv,met:['mother','ghost','mother',3]})]])});back.tick();back.click('continue-btn');back.tick(16);while(back.g.dialogue)back.dialogue();assert.deepEqual([...back.g.state.met],['mother'],'met comes back cleaned');
  const old=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...sv,met:undefined})]])});old.tick();old.click('continue-btn');old.tick(16);assert.deepEqual([...old.g.state.met],[]);
  const sd=await runtime({sdk:true});sd.tick();sd.start();sd.tick(1000);sd.g.debugWin();sd.tick(2100);while(sd.g.dialogue)sd.dialogue();sd.tick(300);sd.click('menu-btn');sd.button('セーブ');while(sd.g.dialogue)sd.dialogue();await settle();assert.deepEqual([...sd.saves.at(-1).met],[],'cloud save carries met');}
 result.push('Menu: きずな lists met people (家/友/恋, hearts, spirit, next reward hint), ぶき lists weapons with what they do; rows fit; met saved and cleaned PASS');
 // R17: chapter 1 bond people (family and friends) each have a request, a liked thing and rewards, all reachable by talking.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const D=r.g.GAME_DATA,st=r.g.state,read=[];
  const talk=(ev,...picks)=>{r.g.debugEvent(ev);for(let i=0;i<40;i++){if(r.g.dialogue){read.push(...r.g.dialogue.lines.map(l=>l[1]));r.click('dialogue');continue;}if(r.g.modal==='event'){r.tick(400);r.button(picks.shift()||'やめておく');continue;}break;}assert(!r.g.dialogue&&!r.g.modal,'event '+ev+' finishes');r.tick(300);};
  const ids=['mother','sister','repair','kid','hacker','clerk'];
  for(const id of ids){const b=D.bonds[id];assert(b,id+' has a bond');assert.equal(b.kind,['mother','sister'].includes(id)?'family':'friend');assert((b.likes||[]).length,id+' likes');assert(Object.keys(b.rewards||{}).length,id+' rewards');
   const o=Object.values(D.maps).flatMap(m=>m.objects).find(o=>o.id===id&&o.kind==='npc');assert(o&&o.event===id,id+' talks through its request event');}
  const ws=Object.values(D.bonds).flatMap(b=>Object.values(b.rewards||{}).map(x=>x.weapon)).filter(Boolean);for(const w of ['barrier','rapid','twin','rainbow'])assert(ws.includes(w),'chapter 1 offers '+w);
  st.items.rice=5;st.items.drink=5;const money0=st.money;
  st.summons=st.summons.filter(x=>x!=='code');talk('hacker');assert(!st.flags.hackerServer,'the hacker asks first');assert.equal(st.bonds.hacker??0,0);
  talk('mother');assert(st.flags.milkAsk);assert.equal(st.items.rice,5);assert.equal(st.bonds.mother??0,0);
  talk('clerk','つよく たたく');assert(st.flags.milk);assert.equal(st.bonds.clerk??0,0,'a wrong fix does not count');
  talk('clerk','かみを いれなおす');assert.equal(st.bonds.clerk,1);
  talk('mother','あげる');assert.equal(st.bonds.mother,2,'milk and rice');assert.equal(st.items.rice,4);
  talk('mother');assert.equal(st.bonds.mother,2,'no second gift question');
  talk('sister');talk('cushion');assert(st.flags.remote);talk('sister','あげる');assert.equal(st.bonds.sister,2);
  talk('mother');assert.equal(st.items.rice,4,'no gift question before the request');st.summons.push('code');talk('repair');assert.equal(st.bonds.repair,1,'waking the server together');assert(st.flags.cableAsk);
  talk('policeBox');assert(st.flags.cable);talk('repair','あげる');assert.equal(st.bonds.repair,3);assert([...st.weapons].includes('rapid'));
  talk('kid','1234 で ためす');assert.equal(st.bonds.kid??0,0);talk('kid','コンビニの レシート');assert.equal(st.bonds.kid,1);talk('kid','こまめに する','あげる');assert.equal(st.bonds.kid,3);assert([...st.weapons].includes('twin'));
  talk('hacker','やめておく');assert.equal(st.bonds.hacker,1);st.flags.cleared=true;talk('hacker','あげる');assert.equal(st.bonds.hacker,2,'her heart 3 waits for chapter 3');assert(![...st.weapons].includes('rainbow'));
  talk('mother');assert.equal(st.bonds.mother,3,'welcome home after the town is quiet');assert([...st.weapons].includes('barrier'));
  talk('clerk','あげる');assert.equal(st.bonds.clerk,2);
  assert(st.money>money0,'family and friends give おこづかい and おれい');const all=read.join('\n');assert(all.includes('おこづかい')&&all.includes('おれい'),all);
  for(const t of read)for(const row of t.split('\n'))assert([...row].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0)<=16,'line fits '+row);}
 result.push('Chapter 1 bonds: mother, sister, repair man, game kid, hacker, clerk each have a request, a liked thing (asked after the request) and rewards PASS');
 // R18: Mio (love) lost a dolphin hairclip in the park sandbox; returning it raises her heart, and after the town is quiet her paper letter gives ホーミング レター.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const D=r.g.GAME_DATA,st=r.g.state,read=[];
  const talk=ev=>{r.g.debugEvent(ev);for(let i=0;i<40&&r.g.dialogue;i++){read.push(...r.g.dialogue.lines.map(l=>l.join(' ')));r.click('dialogue');}assert(!r.g.dialogue&&!r.g.modal,'event '+ev+' finishes');r.tick(300);};
  assert.equal(D.bonds.mio.kind,'love');const o=D.maps.town.objects.find(o=>o.id==='mio');assert(o&&o.kind==='npc2'&&o.frame===0&&o.event==='mio','Mio stands in town with the npc2 picture');
  talk('hairclip');assert(!st.flags.clip,'the shine is only a hint before she asks');
  talk('mio');assert(st.flags.clipAsk);assert.equal(st.bonds.mio??0,0);
  talk('hairclip');assert(st.flags.clip);talk('hairclip');
  talk('mio');assert.equal(st.bonds.mio,1,'returning the hairclip');assert(![...st.weapons].includes('letter'));
  talk('mio');assert.equal(st.bonds.mio,1,'the letter waits until the town is quiet');
  st.flags.cleared=true;talk('mio');assert.equal(st.bonds.mio,2);assert([...st.weapons].includes('letter'),'the letter becomes ホーミング レター');
  talk('mio');assert.equal(st.bonds.mio,2);const all=read.join('\n');assert(all.includes('ホーミング レター')&&all.includes('てがみ'),all);
  for(const t of read)for(const row of t.slice(t.indexOf(' ')+1).split('\n'))assert([...row].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0)<=16,'line fits '+row);
  for(const t of ['すき','キス','デート'])assert(!all.includes(t),'12-year-old story: no '+t);
  r.g.debugWarp('town',10.4,9.3);st.dir=3;r.tick(16);r.click('talk-btn');assert(r.g.dialogue&&r.g.dialogue.lines[0][0]==='ミオ','talking to Mio in town');while(r.g.dialogue)r.dialogue();assert([...st.met].includes('mio'),'meeting Mio adds her to the bonds list');}
 result.push('Mio: hairclip from the sandbox raises her heart, the paper letter after the town is quiet gives ホーミング レター; npc2 picture; met by talking PASS');
 // R20: chapter 2 town ミナモちょう: streets, river path, park, library, friend's house; worry walls; three new noises; the grandpa and the parents and children; the bus.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const D=r.g.GAME_DATA,m=D.maps.minamo;assert(r.g.debugStartChapter(2));assert.equal(r.g.map,'minamo');assert.equal(r.g.questStep,'zako');
  for(const id of ['minamo_library','minamo_friend'])assert(m.objects.some(o=>o.enter===id)&&D.maps[id],'enter '+id);
  assert(m.tiles.some(row=>row.includes('~'))&&m.tiles.some(row=>row.includes(':')),'river and park sand');
  const walls=m.objects.filter(o=>o.dialogue==='worryWall');assert(walls.length>=3,'worry walls');
  const types=new Set(m.enemies.map(e=>e.type));for(const t of ['spam','cable','maskcat'])assert(types.has(t)&&D.enemies[t]&&!D.enemies[t].boss,'noise '+t);
  for(const id of ['minamo_dad','minamo_mom','minamo_grandpa','minamo_boy'])assert(Object.values(D.maps).some(mm=>mm.objects.some(o=>o.id===id)),'person '+id);
  // A worry wall only says あぶないから and does not let the hero through.
  {const w=walls[0];assert(talk(r,'minamo',w.x,w.y+1.2).includes('あぶないから'));while(r.g.dialogue)r.dialogue();r.g.debugWarp('minamo',w.x,w.y+1.4);r.tick(16);const y0=r.g.position.y;r.key('ArrowUp');r.tick(800);r.key('ArrowUp',true);r.tick(16);assert(r.g.position.y>w.y*48-4,'the wall blocks the way '+y0+' -> '+r.g.position.y);}
  // The grandpa asks for three quiet noises, then opens the search machine; the quest arrow points at the town noises first.
  assert(talk(r,'minamo_library',3.4,8.5).includes('3つ しずめて'));while(r.g.dialogue)r.dialogue();assert(!r.g.state.flags.minamoKey);
  r.g.debugWarp('minamo',10.9,31.4);r.tick(16);assert(/[←→↑↓]/.test(r.els.get('quest').textContent),'arrow to a minamo noise: '+r.els.get('quest').textContent);
  const said=[];for(const type of ['spam','cable','maskcat']){r.g.debugStartBattle(type,'r20-'+type);r.tick(300);r.g.debugWin();r.tick(2100);while(r.g.dialogue){said.push(...r.g.dialogue.lines.map(l=>l[1]));r.dialogue();}}
  assert.equal(r.g.state.flags.zakoWins,3);assert(said.join('\n').includes('としょかんに いこう'),'chapter 2 has its own "go to the library" line');assert(!said.join('\n').includes('こうばん'));
  assert.equal(r.g.questStep,'key');assert(talk(r,'minamo_library',3.4,8.5).includes('つかえるように なった'));while(r.g.dialogue)r.dialogue();assert(r.g.state.flags.minamoKey);assert.equal(r.g.questStep,'recruit');
  assert(talk(r,'minamo_library',5.7,5.3).includes('おこした'),'the search machine wakes after the key');while(r.g.dialogue)r.dialogue();r.tick(400);assert.equal(r.g.modal,'event','the owl asks the first question');for(const a of ['ながくて ばらばら','おさないで おとなに','ひみつは いわない']){r.button(a);while(r.g.dialogue)r.dialogue();r.tick(400);}assert(r.g.summons.includes('owl'));
  assert(talk(r,'minamo_friend',4.6,7.7).includes('でたい'));while(r.g.dialogue)r.dialogue();
  // R642: before the boss the friend's TV is static and says so; it draws no picture.
  {const tv=D.maps.minamo_friend.objects.find(o=>o.id==='mf_tv');assert(tv.calmTv,'the friend TV is marked calmTv');assert(talk(r,'minamo_friend',tv.x,tv.y+1.2).includes('ザーッ'),'the friend TV is static before the boss');while(r.g.dialogue)r.dialogue();r.canvasCalls.length=0;r.tick(16);assert(!r.canvasCalls.some(c=>c[0]==='calmtv'),'no picture before the boss');}
  // Leaving the library and the friend's house comes back in front of their doors; the bus stop lists both towns.
  r.g.debugWarp('minamo_library',5,11.9);r.tick(400);r.key('ArrowDown');for(let i=0;i<20&&r.g.map!=='minamo';i++)r.tick(16);r.key('ArrowDown',true);r.tick(16);assert.equal(r.g.map,'minamo');
  r.g.debugWarp('minamo',12.4,31.3);r.g.debugFace(3);r.tick(400);r.click('talk-btn');r.tick(400);assert.equal(r.g.modal,'event');r.button('ヒダマリちょう');assert.equal(r.g.map,'town');
  // Every chapter 2 line fits the 540 wide box.
  for(const [k,v] of Object.entries(D.dialogue))if(/^(minamo|worry|grandpa[A-Z]|friend|search)/.test(k))for(const l of v)for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'chapter 2 line fits '+row);}
 result.push('Chapter 2 ミナモちょう: river, park, library, friend\'s house, worry walls block, spam / cable / masked cat, grandpa key after 3 noises, own zakoDone line, quest arrow to minamo noises, bus PASS');

 // R21: Search Owl's IT quiz in the library (3 questions, 3 choices, a wrong answer asks again), the owl joins, the grandpa's bond and rewards, the owl in battle.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const D=r.g.GAME_DATA;assert(r.g.debugStartChapter(2));const st=r.g.state;
  assert(D.summons.owl&&D.summons.owl.frame===2&&D.summons.owl.cost===10,'owl summon');assert.equal(D.bonds.minamo_grandpa.kind,'family');assert.equal(D.bonds.minamo_grandpa.spirit,'owl');
  // Before the key the machine only snores and no quiz opens.
  assert(talk(r,'minamo_library',5.7,5.3).includes('いびき'));while(r.g.dialogue)r.dialogue();r.tick(400);assert(!r.g.modal,'no quiz before the key');
  st.flags.minamoKey=true;st.flags.zakoWins=3;assert.equal(r.g.questStep,'recruit');
  const qs=[];const read=()=>{while(r.g.dialogue)r.dialogue();r.tick(400);};
  assert(talk(r,'minamo_library',5.7,5.3).includes('おこした'));read();
  // Question 1: a wrong answer, then the same question again.
  assert.equal(r.g.modal,'event');qs.push(r.els.get('modal-copy').textContent);assert(qs[0].includes('パスワード'),qs[0]);r.button('1234');assert(r.g.dialogue.lines[0][1].includes('もういちど'));read();
  assert.equal(r.els.get('modal-copy').textContent,qs[0],'the same question after a wrong answer');assert(!r.g.summons.includes('owl'));
  r.button('ながくて ばらばら');read();assert(r.els.get('modal-copy').textContent.includes('リンク'));r.button('おさないで おとなに');read();
  assert(r.els.get('modal-copy').textContent.includes('ひみつ'));r.button('ひみつは いわない');read();
  assert(r.g.summons.includes('owl'),'all right: the owl joins');assert.equal(r.g.state.bonds.minamo_grandpa,1);assert.equal(r.g.questStep,'boss');
  assert(talk(r,'minamo_library',5.7,5.3).includes('いつでも'),'the owl idles after joining');read();assert(!r.g.modal);
  // The grandpa's errand: the overdue book from the friend's house, then one onigiri. Heart 2 pays おこづかい, heart 3 lends てづくり おにぎり.
  assert(talk(r,'minamo_library',3.4,8.5).includes('もどって こん'));read();assert(st.flags.minamoBookAsk);
  const money=st.money;assert(talk(r,'minamo_friend',4.6,7.7).includes('としょかんの ほん'));read();assert.equal(st.items.minamoBook,1);
  assert(talk(r,'minamo_library',3.4,8.5).includes('ほんを かえした'));const got=[];while(r.g.dialogue){got.push(...r.g.dialogue.lines.map(l=>l[1]));r.dialogue();}r.tick(400);
  assert.equal(st.items.minamoBook,0);assert.equal(r.g.state.bonds.minamo_grandpa,2);assert.equal(st.money,money+120,'おこづかい at heart 2');
  if(r.g.modal==='event'){r.button('あげる');read();}else{st.items.rice=Math.max(1,st.items.rice);talk(r,'minamo_library',3.4,8.5);read();r.button('あげる');read();}
  assert.equal(r.g.state.bonds.minamo_grandpa,3);assert(st.weapons.includes('onigiri'),'heart 3 lends the onigiri');
  // In battle the owl shows the next move and the next two hits do 1.5 times.
  st.battery=100;r.g.debugStartBattle('spam','r21-owl');r.tick(300);Object.assign(r.g.battle.enemy,{hp:900,maxHp:900,displayHp:900});r.cmd('summon');r.button('サーチフクロウ');assert.equal(st.battery,90);r.tick(1000);
  assert(r.g.battle.log.includes('よわみが みえた'),r.g.battle.log);assert(r.g.battle.log.split('\n').reduce((n,row)=>n+Math.ceil(wide(row)/15),0)<=3,'owl log fits 3 rows of the battle box '+r.g.battle.log);assert(r.g.battle.log.includes('でどころ：うごき')&&!/(でどころ|つぎ):/.test(r.g.battle.log),'R452: the owl log uses the full-width colon '+r.g.battle.log);{const src=require('fs').readFileSync(require('path').join(__dirname,'../v5/index.html'),'utf8'),line=src.split('\n').find(l=>l.startsWith('function seeLine'));assert(line&&line.includes('検索・出どころ：動き')&&line.includes("'次：'")&&!/: /.test(line),'R452: the adult owl line uses the full-width colon too');}r.tick(3000);
  const hit=()=>{const hp=r.g.battle.enemy.hp;r.cmd('attack');r.tick(3000);return hp-r.g.battle.enemy.hp;};
  const h1=hit(),h2=hit(),h3=hit();assert(h1>h3&&h2>h3,'two boosted hits then normal '+[h1,h2,h3]);assert.equal(h1,Math.round(h3*1.5));
  // Chapter 2 lines fit.
  for(const [k,v] of Object.entries(D.dialogue))if(/^(owl[A-Z]|grandpaBook|boyBook)/.test(k))for(const l of v)for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'chapter 2 line fits '+row);
  for(const ev of D.events.owlQuiz[0].else[0].then.filter(s=>s.quiz))for(const q of ev.quiz){assert(wide(q.q)<=16,q.q);for(const o of q.options)assert(o.length<=16,o);}}
 result.push('Search Owl: library quiz (3 questions, wrong answer asks again), joins with the grandpa bond, overdue book errand and onigiri gift (おこづかい, てづくり おにぎり), owl shows the next move and 2 turns at 1.5x PASS');
 // R22: カテイノジジョウ at the park: needs Search Owl, lifts into the boss fight, then the worry walls go and the park scene plays.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const D=r.g.GAME_DATA,st=r.g.state;assert(r.g.debugStartChapter(2));const boss=D.maps.minamo.objects.find(o=>o.id==='minamo_boss');assert(boss&&boss.enemy==='kateino'&&D.enemies.kateino.boss);
  assert(talk(r,'minamo',boss.x,boss.y+1.3).includes('あぶないから'));while(r.g.dialogue)r.dialogue();r.tick(3000);assert.equal(r.g.screen,'field','no fight before the owl: '+r.g.screen+' '+JSON.stringify(st.summons));
  r.g.debugEvent([{join:'owl'}]);r.tick(1600);assert.equal(r.g.questStep,'boss');r.g.debugWarp('minamo',10.9,31.4);r.tick(16);assert(/[←→↑↓]/.test(r.els.get('quest').textContent),'arrow to the park wall');
  assert(talk(r,'minamo',boss.x,boss.y+1.3).includes('みせに いこう'));for(let i=0;i<60&&r.g.screen==='field';i++){if(r.g.dialogue)r.dialogue();r.tick(200);if(r.g.modal==='cheats')r.button('はじめる');}
  assert.equal(r.g.screen,'shooter','boss fight starts');const run=r.shooterRuns[r.shooterRuns.length-1].cfg;assert.equal(run.boss,'kateino');assert.equal(run.lines.intro[1],'しょうらい\nどうするの？');run.onWin({boss:'kateino',seconds:150,hearts:2,maxHearts:3,hurts:1});r.tick(2500);const read=[];for(let i=0;i<120;i++){if(r.g.dialogue){const l=r.g.dialogue.lines.map(l=>l[1]).join('/');if(read[read.length-1]!==l)read.push(l);r.click('dialogue');}r.tick(200);}
  assert(r.g.state.bosses.includes('kateino'),'kateino beaten');assert(r.g.state.flags.minamoCleared,'park scene plays');assert(read.join('\n').includes('すごいじゃない'),read.join('|'));assert(read.join('\n').includes('でんしゃに のった'),'RYOSEI rides the train');
  // R37: the park scene ends with the chapter card, and its button starts chapter 3 at the ネオンシティ station.
  assert.equal(r.g.screen,'ending','chapter card after the park');assert.equal(r.els.get('ending-eyebrow').textContent,'CHAPTER 2 COMPLETE');assert(r.els.get('ending-heading').textContent.includes('3しょう')&&r.els.get('ending-heading').textContent.includes('ネオンシティ'),r.els.get('ending-heading').textContent);
  await settle();{const sv=JSON.parse(r.saved.get('ryoseiworld-rpg-v5'));assert.equal(sv.chapter,3,'saved at chapter 3');assert(sv.flags.minamoCleared&&sv.flags.neonVisited);}
  r.click('ending-title');assert.equal(r.g.screen,'field');assert.equal(r.g.chapter,3);assert.equal(r.g.map,'neon');assert(r.g.state.towns.includes(3));
  assert(talk(r,'neon',11.4,14.7).includes('ネオンシティ'),'station square sign');while(r.g.dialogue)r.dialogue();
  // The walls are gone: no talk target and the hero walks through.
  const w=D.maps.minamo.objects.find(o=>o.id==='minamo_wall1');r.g.debugWarp('minamo',w.x,w.y+1.4);r.g.debugFace(3);r.tick(16);r.key('ArrowUp');r.tick(800);r.key('ArrowUp',true);r.tick(16);assert(r.g.position.y<w.y*48-10,'the wall is gone '+r.g.position.y);
  r.g.debugWarp('minamo',boss.x,boss.y+1.3);r.g.debugFace(3);r.tick(16);r.click('talk-btn');assert(!r.g.dialogue||!r.g.dialogue.lines.some(l=>l[0]==='しんぱいの かべ'),'the park wall is gone too');while(r.g.dialogue)r.dialogue();
  assert(talk(r,'minamo_friend',4.6,7.7).includes('あした'),'the friend changes after the boss');while(r.g.dialogue)r.dialogue();
  // R682: the electric shop's TV pile keeps its cracked screens after the boss (no calm picture), so its cleared line does not claim a programme.
  {const p=D.maps.electric.objects.find(o=>o.id==='boss');assert(!p.calmTv,'the pile draws no calm picture');const t=D.dialogue[p.clearedDialogue].map(l=>l[1]).join('');assert(!/やっている|とくしゅう|ばんぐみ/.test(t),'the cracked pile does not say a programme is on '+t);for(const l of D.dialogue[p.clearedDialogue])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'pile line fits '+row);}
  // R642: after the boss the friend's TV shows a picture (drawCalmTv), matching its line about a programme.
  {const tv=D.maps.minamo_friend.objects.find(o=>o.id==='mf_tv');r.canvasCalls.length=0;r.tick(16);assert(r.canvasCalls.some(c=>c[0]==='calmtv'),'the friend TV shows a picture after the boss');
   // R653: the cat on the calm TV has eyes and a nose at least 3px wide inside the screen (at 2px*k they were about 1px and the cat had no face).
   {const sc=r.canvasCalls.find(c=>c[0]==='calmtv'),eyes=r.canvasCalls.filter(c=>c[0]==='calmeye'&&c[1]>=sc[1]&&c[1]+c[3]<=sc[1]+sc[3]&&c[2]>=sc[2]&&c[2]+c[4]<=sc[2]+sc[4]),nose=r.canvasCalls.filter(c=>c[0]==='calmnose'&&c[1]>=sc[1]&&c[1]<=sc[1]+sc[3]);assert(eyes.length>=2&&eyes.every(c=>c[3]>=3&&c[4]>=3),'the TV cat has two eyes of 3px or more '+JSON.stringify(eyes));assert(nose.length>=1&&nose[0][3]>=3,'the TV cat has a nose');assert(Math.abs((eyes[1][1]-eyes[0][1]))>=eyes[0][3]+2,'the two eyes do not touch');}assert(talk(r,'minamo_friend',tv.x,tv.y+1.2).includes('ランキング'),'the friend TV talks about the programme after the boss');while(r.g.dialogue)r.dialogue();}
  for(const k of ['kateinoTalk','kateinoClear','minamoPark','dadAfter','momAfter','boyAfter','friendTvNoise','friendTv'])for(const l of D.dialogue[k])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'chapter 2 line fits '+row);
  // R440: the boss speaks under the same name its map label shows.
  {const b=D.maps.minamo.objects.find(o=>o.id==='minamo_boss');assert.equal(D.dialogue[b.dialogue][0][0],b.label,'the boss talks under its own name');}}
 // R37: the train goes both ways after the card, and a save made between the boss and the park scene plays the scene again.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));assert.equal(r.g.map,'neon');assert.equal(r.g.chapter,3);const D=r.g.GAME_DATA;
  const st3=D.maps.neon.objects.find(o=>o.id==='neon_station'),st2=D.maps.minamo.objects.find(o=>o.id==='minamo_station');
  const ride=(m,o)=>{r.g.debugWarp(m,o.x,o.y+(o.kind==='neon'?1.1:.5));r.g.debugFace(3);r.tick(16);r.click('talk-btn');r.tick(400);};ride('neon',st3);assert.equal(r.g.modal,'event','train menu');r.button('ミナモちょう');for(let i=0;i<10&&r.g.dialogue;i++)r.dialogue();assert.equal(r.g.map,'minamo');
  ride('minamo',st2);assert.equal(r.g.modal,'event');r.button('ネオンシティ');for(let i=0;i<10&&r.g.dialogue;i++)r.dialogue();assert.equal(r.g.map,'neon');
  // Before the boss the station is closed.
  assert(r.g.debugStartChapter(2));assert(talk(r,'minamo',st2.x,st2.y+.5).includes('とまって'),'train waits in chapter 2');while(r.g.dialogue)r.dialogue();assert.equal(r.g.modal,'');
  r.g.state.bosses.push('kateino');r.g.state.flags.cleared=true;r.g.debugEvent([{save:'quiet'}]);await settle();r.g.state.flags.minamoCleared=true;r.g.debugEvent([{save:'quiet'}]);await settle();assert(!JSON.parse(r.saved.get('ryoseiworld-rpg-v5')).flags.neonVisited,'a save from before R37: park done, train not taken');
  const re=await runtime({saved:r.saved});re.tick();re.click('continue-btn');assert.equal(re.g.chapter,2);re.tick(1000);assert(re.g.dialogue,'park scene again after reload');const again=[];
  for(let i=0;i<60&&re.g.screen==='field';i++){if(re.g.dialogue){again.push(...re.g.dialogue.lines.map(l=>l[1]));re.click('dialogue');}re.tick(200);}
  assert(again.join('\n').includes('すごいじゃない'),again.join('|'));assert.equal(re.g.screen,'ending');re.click('ending-title');assert.equal(re.g.chapter,3);assert.equal(re.g.map,'neon');
  await settle();const re2=await runtime({saved:re.saved});re2.tick();re2.click('continue-btn');re2.tick(1500);assert(!re2.g.dialogue,'no replay once chapter 3 started');assert.equal(re2.g.map,'neon');
  for(const k of ['trainOpen','trainRide','trainWait','neonSign'])for(const l of D.dialogue[k])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'line fits '+row);}
 result.push('Chapter 2 → 3: chapter card after the park, train between ミナモちょう and ネオンシティ, park scene replays after a reload PASS');
 // R23: ネオンシティ places on the neon sheet; the net cafe night brings HP and battery back; the capsule hotel talk (R50 opens the stadium).
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));const D=r.g.GAME_DATA,m=D.maps.neon,obj=id=>m.objects.find(o=>o.id===id);
  for(const [id,f] of [['neon_station',4],['neon_cafe',3],['neon_selfie',7],['neon_capsule',6],['neon_stadium',2],['neon_mural',5],['neon_ranking',0]])assert(obj(id)&&obj(id).kind==='neon'&&obj(id).frame===f,id);
  const near=(o)=>{r.g.debugWarp('neon',o.x,o.y+1.1);r.g.debugFace(3);r.tick(16);r.click('talk-btn');r.tick(16);};
  for(const [id,want] of [['neon_ranking','ランキング'],['neon_selfie','いいね'],['neon_mural','まっしろ']]){near(obj(id));assert(r.g.dialogue&&r.g.dialogue.lines.map(l=>l[1]).join('').includes(want),id);while(r.g.dialogue)r.dialogue();}
  // R704: after the first step left in 3章 the view starts at x 7.25; the cafe and the selfie plaza (220 wide) stay outside it, clear of the corner trees at x 1.4 (120 wide), and the cafe's way back follows its door.
  for(const [id,reach] of [['neon_cafe',94],['neon_selfie',99]]){const o=obj(id);assert(o.x*48+reach+3<=7.25*48,id+' stays left of the first-step view (reach = painted pixels right of its middle)');assert(o.x*48-110>=1.4*48+60,id+' clear of the corner tree');}
  assert.equal(D.maps.neon_cafe.portals[0].at[0],obj('neon_cafe').x,'the cafe exit lands at its door');
  near(obj('neon_cafe'));assert.equal(r.g.map,'neon_cafe','enter the net cafe');r.g.state.hero.hp=5;r.g.state.battery=3;
  assert(talk(r,'neon_cafe',5.4,7.4).includes('ネットカフェ'));for(let i=0;i<30;i++){if(r.g.dialogue){r.dialogue();continue;}if(r.g.modal==='event'){r.tick(400);r.button('とまる');continue;}r.tick(300);}
  assert.equal(r.g.battery,100,'battery full');assert.equal(r.g.hp.hp,r.g.hp.maxHp,'HP full');
  near(obj('neon_capsule'));assert.equal(r.g.map,'neon_capsule','enter the capsule hotel');assert(talk(r,'neon_capsule',5.4,5.3).includes('スマホ'));while(r.g.dialogue)r.dialogue();
  for(const k of ['neonSign','rankingTower','selfiePlaza','chartTower','stadiumChallenge','muralWall','cafeAsk','cafeSleep','cafeMorning','cafeBye','cafePc','capsuleBed'])for(const l of D.dialogue[k])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'chapter 3 line fits '+row);}
 result.push('ネオンシティ: station, net cafe (a night fills HP and battery), selfie plaza, capsule hotel, ranking stadium entrance, mural wall on the neon sheet PASS');
 result.push('カテイノジジョウ: park wall needs Search Owl, quest arrow, boss fight, worry walls go, park scene (…すごいじゃない) PASS');
 // R26: ヒカクマオウ in the ranking stadium, lifts into the hikaku shooter fight, then the chapter card to ノイズのとう.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));const D=r.g.GAME_DATA,st=r.g.state;const boss=D.maps.neon_stadium.objects.find(o=>o.id==='neon_boss');
  assert(boss&&boss.enemy==='hikaku'&&D.enemies.hikaku.boss,'hikaku wired to the stadium');
  r.g.debugWarp('neon_stadium',5,10);r.g.debugFace(3);r.tick(16);
  assert(talk(r,'neon_stadium',boss.x,boss.y+1.3).includes('しゃちょう'));for(let i=0;i<60&&r.g.screen==='field';i++){if(r.g.dialogue)r.dialogue();r.tick(200);if(r.g.modal==='cheats')r.button('はじめる');}
  assert.equal(r.g.screen,'shooter','boss fight starts');const run=r.shooterRuns[r.shooterRuns.length-1].cfg;assert.equal(run.boss,'hikaku');
  run.onWin({boss:'hikaku',seconds:120,hearts:2,maxHearts:3,hurts:1});r.tick(2500);const read=[];for(let i=0;i<120;i++){if(r.g.dialogue){const l=r.g.dialogue.lines.map(l=>l[1]).join('/');if(read[read.length-1]!==l)read.push(l);r.click('dialogue');}r.tick(200);}
  assert(st.bosses.includes('hikaku'),'hikaku beaten');assert(read.join('\n').includes('すうじが'),read.join('|'));
  assert.equal(r.g.screen,'ending','chapter card after the boss');assert(r.els.get('ending-heading').textContent.includes('4しょう')&&r.els.get('ending-heading').textContent.includes('ノイズのとう'),r.els.get('ending-heading').textContent);
  await settle();r.click('ending-title');
  // The stadium boss object is gone once the town is quiet.
  r.g.debugWarp('neon_stadium',boss.x,boss.y+1.3);r.g.debugFace(3);r.tick(16);r.click('talk-btn');assert(!r.g.dialogue||!r.g.dialogue.lines.some(l=>l[0]==='ヒカクマオウ'),'the boss is gone after the win');while(r.g.dialogue)r.dialogue();
  for(const k of ['hikakuTalk','hikakuGone','hikakuClear'])for(const l of D.dialogue[k])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'chapter 3 boss line fits '+row);}
 result.push('ヒカクマオウ: stadium boss fight, shooter boss id hikaku, win plays the clear scene and chapter card to ノイズのとう, object gone after PASS');
 // R27: ノイズのとう (1〜3かい＋おくじょう), the cloud gate out of ネオンシティ, the blue grid floor, floor-to-floor warp, save terminals, 3 dark zako, コトバイルカ joining at the door.
 {const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));const D=r.g.GAME_DATA,st=r.g.state;
  const gate=D.maps.neon.objects.find(o=>o.id==='neon_cloudgate');assert(gate&&gate.enter==='tower1'&&gate.lock==='neonCleared','the cloud gate leads to tower1 and waits for the boss');
  // Locked before ヒカクマオウ is beaten.
  r.g.debugWarp('neon',gate.x,gate.y+1.3);r.g.debugFace(3);r.tick(16);r.click('talk-btn');r.tick(16);
  assert(r.g.dialogue&&r.g.dialogue.lines.map(l=>l[1]).join('').includes('とじている'),'the gate stays shut before the boss');while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'neon');
  // Beat the boss, then the gate opens into tower1.
  st.bosses.push('hikaku');st.flags.neonCleared=true;
  r.g.debugWarp('neon',gate.x,gate.y+1.3);r.g.debugFace(3);r.tick(16);r.click('talk-btn');r.tick(16);
  assert.equal(r.g.map,'tower1','the cloud gate opens once the stadium boss is cleared');assert.equal(r.g.position.x,D.maps.tower1.spawn[0]*48);assert.equal(r.g.position.y,D.maps.tower1.spawn[1]*48);
  assert(!r.g.dialogue,'arriving on the spawn tile does not fire the entrance trigger yet');
  // 4 floors, all with the blue grid floor tile ('g').
  // R201: the dark tower tiles get a dark seam under them, not the wooden floor colour (tan seams looked like a test grid).
  assert(/m\.tiles\?\.\[y\]\?\.\[x\]==='g'\)\{rect\(px,py,TILE,TILE,'#0d1d2e'\)/.test(html),'tower floor seams are dark');
  for(const id of ['tower1','tower2','tower3','tower_roof']){const m=D.maps[id];assert(m,'map '+id+' exists');assert(m.tiles.every(row=>[...row].every(c=>c==='g')),id+' is the blue grid floor');}
  // R764: the 「↓ したへ」 plate (its bottom about 47px under the pad's foot, signY + 9) touched the fan under it on とう2F, so the plate read as the fan's name.
  // Anything standing under a pad's sign, in the plate's columns, starts at least 12px below the plate.
  for(const id of ['tower1','tower2','tower3','tower_roof'])for(const pad of D.maps[id].objects.filter(o=>o.kind==='tower'&&o.sign)){const plateB=pad.y*48+47;
   for(const o of D.maps[id].objects)if(o!==pad&&o.y>pad.y&&Math.abs(o.x-pad.x)*48<o.w/2+60)assert(o.y*48-o.h>=plateB+12,'R765: '+o.id+' on '+id+' starts '+(o.y*48-o.h-plateB)+'px under the '+pad.sign+' plate');}
  assert(!r.g.summons.includes('kotoba'),'コトバイルカ is not yet recruited');
  // Walking a step further in triggers the automatic join (SPEC_V5_CH234.md: 入口で コトバイルカ が仲間になる).
  let seen=r.protoRuns.length;r.key('ArrowUp');r.tick(600);r.key('ArrowUp',true);
  for(let i=0;i<40;i++){if(r.g.dialogue){r.dialogue();continue;}if(r.protoRuns.length>seen){const run=r.protoRuns.at(-1);seen=r.protoRuns.length;run.onDone(run.state);continue;}if(!r.g.dialogue)break;}
  assert(r.g.summons.includes('kotoba'),'コトバイルカが とうの いりぐちで なかまに なる');
  // Walking in again (once flag set) says something else instead of rejoining.
  r.g.debugWarp('tower1',5,10);r.tick(16);r.key('ArrowUp');r.tick(600);r.key('ArrowUp',true);r.tick(16);
  assert(!r.g.dialogue,'the entrance trigger only fires once');
  // A save terminal on every floor.
  for(const id of ['tower1','tower2','tower3','tower_roof'])assert(D.maps[id].objects.some(o=>o.action==='save'),id+' has a save terminal');
  // FUN23: every ひかりの ゆか pad carries a direction sign (うえへ／したへ) matching the floor it actually warps to,
  // so a player standing in front of two identical-looking pads knows which one goes up and which goes down.
  for(const [id,cells] of [['tower1',D.maps.tower1.cells],['tower2',D.maps.tower2.cells],['tower3',D.maps.tower3.cells],['tower_roof',D.maps.tower_roof.cells]]){
    const m=D.maps[id];
    for(const pad of m.objects.filter(o=>o.label==='ひかりの ゆか')){
      assert(pad.sign==='うえへ'||pad.sign==='したへ',id+' '+pad.id+' pad has an うえへ／したへ sign');
      const cell=cells.find(c=>Math.abs(c.x-pad.x)<.01&&Math.abs(c.y-pad.y)<.01);
      assert(cell,id+' '+pad.id+' sits on a warp cell');
      const order=['tower1','tower2','tower3','tower_roof'];
      const goesUp=order.indexOf(cell.warp)>order.indexOf(id);
      assert.equal(pad.sign,goesUp?'うえへ':'したへ',id+' '+pad.id+' sign direction matches where it actually warps');
    }
  }
  r.g.debugWarp('tower1',8.4,8.2);r.g.debugFace(3);r.tick(16);r.click('talk-btn');r.tick(16);for(let i=0;i<20&&r.g.dialogue;i++)r.dialogue();await settle();
  assert(JSON.parse(r.saved.get('ryoseiworld-rpg-v5')).map==='tower1','the save terminal saves');
  // The light floor (warp cells) carries the hero up through all 3 floors and the rooftop, and back down again.
  const up=(from,x,to)=>{r.g.debugWarp(from,x,4.4);r.tick(16);r.key('ArrowUp');r.tick(260);r.key('ArrowUp',true);r.tick(16);assert.equal(r.g.map,to,'warp '+from+' -> '+to);};
  up('tower1',8.4,'tower2');up('tower2',8.4,'tower3');up('tower3',8.4,'tower_roof');
  up('tower_roof',2.2,'tower3');up('tower3',2.2,'tower2');up('tower2',2.2,'tower1');
  // The 3 dark, stronger zako named in SPEC_V5_CH234.md, roaming the floors (not the rooftop).
  for(const [map,types] of [['tower1',['virusball']],['tower2',['crow2','infload2']],['tower3',['virusball']]])
   for(const t of types)assert(D.maps[map].enemies.some(e=>e.type===t),map+' has a '+t);
  assert.equal(D.maps.tower_roof.enemies.length,0,'the rooftop is calm, no zako');
  for(const id of ['virusball','crow2','infload2']){const def=D.enemies[id];assert(def&&def.hp>D.enemies.popup.hp&&def.attack>D.enemies.popup.attack,id+' is stronger than an ordinary town zako');}
  assert(r.g.debugStartBattle('virusball','r27-zako'));r.tick(300);assert.equal(r.g.screen,'battle');r.g.debugWin();r.tick(2000);while(r.g.dialogue)r.dialogue();
  // Every new line fits the dialogue box.
  for(const k of ['cloudGateLocked','towerGuide','towerSave','towerEntranceAsk','towerEntranceJoin','towerEntranceIdle'])
   for(const l of D.dialogue[k])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'R27 line fits '+row);}
 result.push('R27: ノイズのとう 3かい＋おくじょう（くもの もん・あおい グリッド・ワープの ゆか・セーブたんまつ・くらい ザコ3しゅ・コトバイルカの じどう かにゅう）PASS');
 // R28: おくじょうの ひかる もんが ジブンの シューティング戦につながり、勝つと チャプターカードが出る（ゼロは R29）。
 {const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));const D=r.g.GAME_DATA,st=r.g.state;
  // Beat ヒカクマオウ for real so the chapterClear step moves g.chapter to 4 (bossWon only counts a win when it matches the chapter's own boss).
  const stadiumBoss=D.maps.neon_stadium.objects.find(o=>o.id==='neon_boss');
  assert(talk(r,'neon_stadium',stadiumBoss.x,stadiumBoss.y+1.3).includes('しゃちょう'));for(let i=0;i<60&&r.g.screen==='field';i++){if(r.g.dialogue)r.dialogue();r.tick(200);if(r.g.modal==='cheats')r.button('はじめる');}
  assert.equal(r.g.screen,'shooter','ヒカクマオウ戦が はじまる');
  r.shooterRuns.at(-1).cfg.onWin({boss:'hikaku',seconds:120,hearts:2,maxHearts:3,hurts:1});r.tick(2500);for(let i=0;i<120&&r.g.screen!=='ending';i++){if(r.g.dialogue)r.dialogue();r.tick(200);}
  assert.equal(r.g.screen,'ending','ヒカクマオウに勝って つぎの しょうへ');await settle();r.click('ending-title');r.tick(16);
  assert.equal(r.g.chapter,4,'4章 ノイズのとうに すすんだ');
  r.g.debugWarp('tower_roof',5,10);
  const gate=D.maps.tower_roof.objects.find(o=>o.id==='twr_gate');assert(gate&&gate.enemy==='jibun'&&D.enemies.jibun.boss&&D.enemies.jibun.shooter==='jibun','jibun wired to the rooftop gate');
  r.g.debugFace(3);r.tick(16);
  assert(talk(r,'tower_roof',gate.x,gate.y+1.3).includes('やめても'));for(let i=0;i<60&&r.g.screen==='field';i++){if(r.g.dialogue)r.dialogue();r.tick(200);if(r.g.modal==='cheats')r.button('はじめる');}
  assert.equal(r.g.screen,'shooter','ジブン戦が はじまる');const run=r.shooterRuns[r.shooterRuns.length-1].cfg;assert.equal(run.boss,'jibun');
  run.onWin({boss:'jibun',seconds:90,hearts:3,maxHearts:3,hurts:0});r.tick(2500);const read=[];for(let i=0;i<120;i++){if(r.g.dialogue){const l=r.g.dialogue.lines.map(l=>l[1]).join('/');if(read[read.length-1]!==l)read.push(l);r.click('dialogue');}r.tick(200);}
  assert(st.bosses.includes('jibun'),'jibun beaten');assert(read.join('\n').includes('おなじ'),read.join('|'));
  // R29: ジブンに勝っても章は終わらず、ゼロの もんが あく方に かわった（field のまま）。
  assert.equal(r.g.screen,'field','ジブンに勝っても まだ 章は つづく');
  r.g.debugWarp('tower_roof',gate.x,gate.y+1.3);r.g.debugFace(3);r.tick(16);r.click('talk-btn');assert(!r.g.dialogue||!r.g.dialogue.lines.some(l=>l[0]==='ジブン'),'もんは かった あとは すがたが ない');while(r.g.dialogue)r.dialogue();
  for(const k of ['jibunTalk','jibunGone','jibunClear'])for(const l of D.dialogue[k])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'R28 line fits '+row);}
 result.push('R28: 4章 ジブンのシューティング版（おくじょうの もんから はいる・たまは すりぬけ・つくるの ひかり3つで いろが もどる・勝っても まだ 章は つづく）PASS');
 // R29: ジブンの むこうに あく、ゼロの もん。「こえ」の光を取るたびに町の人の守護霊がつながり、一言が流れる。
 // 全員つながると とくぎ が「みんなの こえ」に変わり、撃つとノイズが晴れる。会話のあと ゼロが仲間になり、章が終わる。
 {const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(4));const D=r.g.GAME_DATA,st=r.g.state;
  const gate2=D.maps.tower_roof.objects.find(o=>o.id==='twr_gate2');
  assert(gate2&&gate2.enemy==='zero'&&gate2.requiresBoss==='jibun'&&D.enemies.zero.boss&&D.enemies.zero.shooter==='zero','zero wired to the second rooftop gate, locked behind jibun');
  // Locked before ジブン is beaten.
  r.g.debugWarp('tower_roof',gate2.x,gate2.y+1.3);r.g.debugFace(3);r.tick(16);r.click('talk-btn');r.tick(16);
  assert(r.g.dialogue&&r.g.dialogue.lines.map(l=>l[1]).join('').includes('とどかない'),'ゼロの もんは ジブンの 前には あかない');while(r.g.dialogue)r.dialogue();
  st.bosses.push('jibun');
  assert(talk(r,'tower_roof',gate2.x,gate2.y+1.3).includes('こうげきが'));for(let i=0;i<60&&r.g.screen==='field';i++){if(r.g.dialogue)r.dialogue();r.tick(200);if(r.g.modal==='cheats')r.button('はじめる');}
  assert.equal(r.g.screen,'shooter','ゼロ戦が はじまる');const run=r.shooterRuns[r.shooterRuns.length-1].cfg;assert.equal(run.boss,'zero');
  run.onWin({boss:'zero',seconds:150,hearts:3,maxHearts:3,hurts:0});r.tick(2500);const read=[];for(let i=0;i<160&&r.g.screen!=='ending';i++){if(r.g.dialogue){const l=r.g.dialogue.lines.map(l=>l[1]).join('/');if(read[read.length-1]!==l)read.push(l);r.click('dialogue');}r.tick(200);}
  assert(read.join('\n').includes('つかって くれなかった'),read.join('|'));assert(read.join('\n').includes('いっしょに'),read.join('|'));
  assert(r.g.summons.includes('zero'),'ゼロが なかまに なる');
  // R30: ほんとうの チャプターカードでは なく、3つの町の「なおった」カード → エピローグへ すすむ（SPEC_V5_CH234.md 4章「エンディング」）。
  assert.equal(r.g.screen,'ending','ゼロに勝って まず まちの カード');assert(r.els.get('ending-heading').textContent.includes('ヒダマリ'),r.els.get('ending-heading').textContent);assert.equal(r.els.get('ending-bg').hidden,false);assert(r.els.get('ending-bg').src.includes('bg_town'));
  r.click('ending-title');assert(r.els.get('ending-heading').textContent.includes('ミナモ'));assert(r.els.get('ending-bg').src.includes('bg_minamo'));
  r.click('ending-title');assert(r.els.get('ending-heading').textContent.includes('ネオン'));assert(r.els.get('ending-bg').src.includes('bg_neon'));
  // og-ending-epilogue: 町のカードの後に data/outgame.js の credits で「THE END」のカードが出る（1回多く押す）。
  r.click('ending-title');assert.equal(r.els.get('ending-heading').textContent,'ありがとう','3まい おわったら クレジットのカード');assert.equal(r.els.get('ending-eyebrow').textContent,'THE END');
  r.click('ending-title');assert.equal(r.g.screen,'epilogue','クレジットの あと エピローグ');assert.equal(r.els.get('epilogue-text').textContent,'つぎは なにを つくる?');
  for(const k of ['zeroTalk','zeroLocked','zeroGone','zeroClear'])for(const l of D.dialogue[k])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'R29 line fits '+row);}
 result.push('R29: 4章 ゼロのシューティング版（「こえ」の光で守護霊がつながり、みんなの こえ で ノイズが晴れる・会話・仲間になる）PASS');
 // R30: エンディング（3つの町のカード）とエピローグ（なにを かいても「わかった。つくろう」→ タイトルへ）。
 {const r=await runtime();r.tick();r.g.debugEvent([{finale:{towns:[{heading:'A',bg:'bg_town',copy:'x'},{heading:'B',bg:'bg_minamo',copy:'y'}]}}]);
  assert.equal(r.g.screen,'ending');assert.equal(r.els.get('ending-heading').textContent,'A');assert.equal(r.els.get('ending-title').textContent,r.g.state.mode==='adult'?'次へ':'つぎへ','R350: adult mode reads 次へ');
  // R281: both pictures start loading with the first card, so tapping つぎへ early does not cancel the next one's load.
  assert(['bg_town','bg_minamo'].every(b=>r.imageSrcs.includes('assets/'+b+'.png')),'finale preloads every town picture: '+r.imageSrcs.filter(x=>/bg_/.test(x)).join(','));
  r.click('ending-title');assert.equal(r.els.get('ending-heading').textContent,'B');
  r.click('ending-title');assert.equal(r.g.screen,'epilogue','町が0でも1でも最後は かならず エピローグへ');
  assert.equal(r.els.get('epilogue-input').hidden,false);assert.equal(r.els.get('epilogue-send').hidden,false);
  r.els.get('epilogue-input').value='ゲームを つくりたい';r.click('epilogue-send');
  assert.equal(r.els.get('epilogue-text').textContent,'「ゲームを つくりたい」\nいいね。わたしも つくる','かいた ことばを そのまま 読みかえす（FUN2: 固定文で 捨てていたのを直した）');assert.equal(r.els.get('epilogue-input').hidden,true);assert.equal(r.els.get('epilogue-input').value,'','入力は この場で 消える（保存・送信しない）');
  const afterFirst=r.els.get('epilogue-text').textContent;r.click('epilogue-send');assert.equal(r.els.get('epilogue-text').textContent,afterFirst,'こたえた あとに もう一度 おくっても 二重に すすまない');
  r.tick(2300);assert.equal(r.g.screen,'title','エピローグの あと タイトルへ');
  // からの towns（SPEC_V5_CH234完了条件に無い保険）でも すぐ エピローグへ すすむ。
  const r2=await runtime();r2.tick();r2.g.debugEvent([{finale:{towns:[]}}]);assert.equal(r2.g.screen,'epilogue');
  r2.key('Enter',false,r2.els.get('epilogue-input'));assert.equal(r2.els.get('epilogue-text').textContent,'わかった。つくろう','なにも かかずに おくると もとの ことば（Enterキーでも おくれる）');}
 result.push('R30/FUN2: エンディング（まちの カード）→ エピローグ（かいた ことばを ソラが 読みかえす）→ タイトル PASS');
 // R100: the park sign's 「こうえん」 sits inside its board (between the posts, under the top beam) and at the board's middle, in both towns.
 // Board of props 11 (frame 236x248): posts end at x 62 and start at x 174, the panel runs y 96..166 and its middle is y 128.
 // R344: checked in both modes; おとな draws 公園, two letters, at the same middle.
 for(const mode of ['kids','adult']){const r=await runtime();r.tick();r.start(mode);r.tick(1000);const word=mode==='adult'?A('こうえん'):'こうえん';
  for(const [map,id] of [['town','parksign'],['minamo','minamo_parksign']]){const o=r.g.GAME_DATA.maps[map].objects.find(x=>x.id===id);assert(o&&o.sign==='こうえん',id+' is a park sign');
   r.g.debugWarp(map,o.x,o.y+1.8);r.tick(16);r.canvasCalls.length=0;r.tick(16);
   const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===word).at(-1),img=r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).endsWith('props_r2_c3.png')&&Math.abs(c[2]+c[4]/2-txt?.[2])<4).at(-1);
   assert(txt&&img,id+' sign art and words are drawn ('+mode+': '+word+')');const [,,x,y,w,h]=img,left=x+w*63/236,right=x+w*174/236,top=y+h*96/248,bottom=y+h*166/248,half=[...word].length*24/2+3;
   assert(txt[2]-half>=left&&txt[2]+half<=right,id+' words stay between the posts (words '+(txt[2]-half)+'..'+(txt[2]+half)+', board '+left.toFixed(1)+'..'+right.toFixed(1)+')');
   assert(txt[3]-22>=top&&txt[3]+4<=bottom,id+' words stay on the panel (glyphs '+(txt[3]-22)+'..'+(txt[3]+4)+', panel '+top.toFixed(1)+'..'+bottom.toFixed(1)+')');
   assert(Math.abs(txt[2]-(left+right)/2)<=2&&Math.abs(txt[3]-9-(y+h*128/248))<=2,id+' words sit at the middle of the board (text '+txt[2]+','+txt[3]+')');
   // The hero standing behind the board (on its upper half) sees through it; in front of it, the sign is solid.
   // R133: above the beam (the clear top of the picture, 4.5 tiles up) nothing hides the hero, so the sign stays solid too.
   // R661: the adult board is smaller (200px), so the two upper spots scale with the board's height (same places on the picture).
   const k=o.h/Math.round(224*1.05);for(const [dy,alpha] of [[-1.2,.45],[-3.5*k,.45],[-4.5*k,1],[1.8,1]]){r.g.debugWarp(map,o.x,o.y+dy);r.tick(16);r.imageLog.length=0;r.imageAlpha.length=0;r.tick(16);const i=r.imageLog.findLastIndex(src=>String(src).endsWith('props_r2_c3.png'));
    assert(i>=0&&r.imageAlpha[i]===alpha,id+' sign alpha '+r.imageAlpha[i]+' with the hero at dy '+dy);}}}
 result.push('R100: こうえん の看板の字が板の真ん中に収まる（ヒダマリちょう・ミナモちょう） PASS');
 result.push('R133: こうえん の看板は、主人公が板の上の何もない所にいる時は透けない PASS');
 result.push('R134: 戦闘の「RYOSEI／HP」の欄・話の窓・ボタンが重ならない PASS');
 result.push('R105: タイトルの案内が出ても、ボタンが町の絵に乗らず道の上に残る PASS');
 result.push('R106: きずなの一覧で、名前とハートを1行にまとめた（R36 の確かめで見る） PASS');
 // R38: numbered people and three street zako in ネオンシティ; R46: ハルシネーション's fake HP bar and half/double damage around サーチフクロウ.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));const D=r.g.GAME_DATA,m=D.maps.neon,st=r.g.state;
  for(const id of ['popup','infload','vacuum','hallucination'])assert(m.enemies.some(e=>e.type===id),'neon has a '+id+' zako');
  for(const id of ['neon_num1','neon_num2','neon_num3','neon_num4']){const o=m.objects.find(x=>x.id===id);assert(o&&o.kind==='numberperson'&&o.sign,id+' is a numbered person');r.g.debugWarp('neon',o.x,o.y+1.1);r.g.debugFace(3);r.tick(16);assert.equal(r.els.get('talk-btn').textContent,r.g.state.mode==='adult'?'話す':'はなす',id+': a numbered person gets 「話す」, not 「調べる」 (R325)');assert(talk(r,'neon',o.x,o.y+1.1).length>0,id+' talks');while(r.g.dialogue)r.dialogue();}
  // R69: a number never sits on a street light (the lamp heads are drawn where the number floats).
  for(const o of m.objects.filter(x=>x.kind==='numberperson'))for(const l of m.objects.filter(x=>x.id.startsWith('neon_light')))assert(Math.abs(o.x-l.x)>=1.5||Math.abs(o.y-l.y)>=2.5,o.id+' stands clear of '+l.id+' ('+o.x+','+o.y+' vs '+l.x+','+l.y+')');
  // R64: the number floats above the person's head, not on the face.
  {const o=m.objects.find(x=>x.id==='neon_num1');r.g.debugWarp('neon',o.x,o.y+1.6);r.canvasCalls.length=0;r.tick(16);
   // R293: match the person's own picture (a street prop under the same x matched before) and compare with its visible head, under the 62 cut rows (of 452).
   const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)).at(-1),img=r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).includes('numberperson')&&Math.abs(c[2]+c[4]/2-txt?.[2])<4).at(-1);
   assert(txt&&img,'number and person sprite are drawn');const head=img[3]+img[5]*62/452;assert(txt[3]<=head,'number '+o.sign+' sits above the head (text y '+txt[3]+', head top '+head+')');
   r.g.debugWarp('neon',o.x,o.y+1.1);r.g.debugFace(3);r.canvasCalls.length=0;r.tick(16);
   const t2=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)).at(-1),tag=r.canvasCalls.filter(c=>c[0]==='tag'&&Math.abs(c[1]+c[3]/2-t2?.[2])<4).at(-1);
   assert(t2&&tag,'name tag is shown when the person is the talk target');
   const pl2=r.canvasCalls.filter(c=>c[0]==='plate'&&Math.abs(c[1]+c[3]/2-t2[2])<12).at(-1);assert(pl2&&pl2[2]>=tag[2]+tag[4]+2,'name tag does not touch the dark plate (plate top '+pl2?.[2]+', tag bottom '+(tag[2]+tag[4])+')');assert(t2[3]-24>=tag[2]+tag[4],'name tag does not cover the number (text top '+(t2[3]-24)+', tag bottom '+(tag[2]+tag[4])+')');}
  // R84: each number says what it counts (SPEC_V5_CH234.md: followers, likes, rank), and the wider sign still ends before the nearest lamp head.
  for(const o of m.objects.filter(x=>x.kind==='numberperson')){assert(/^(ランク [0-9]+い|いいね [0-9,]+|フォロワー [0-9,]+)$/.test(o.sign),o.id+' sign names what the number is: '+o.sign);
   const half=[...o.sign].reduce((a,c)=>a+(/[0-9, ]/.test(c)?14:24),0)/2;
   for(const l of m.objects.filter(x=>x.id.startsWith('neon_light')&&Math.abs(x.y-o.y)<2.5))assert(Math.abs(o.x-l.x)*48-14>=half,o.id+' sign ('+o.sign+') ends clear of '+l.id);}
  // R85: a sign whose person stands at the screen edge slides inward and is drawn whole (it was cut to 「じゅんい 86」 / 「いいね 320」 on a phone).
  for(const [id,hx] of [['neon_num1',16],['neon_num2',14]]){const o=m.objects.find(x=>x.id===id);r.g.debugWarp('neon',hx,o.y+1.6);r.canvasCalls.length=0;r.tick(16);
   const camX=Math.max(0,Math.min(m.w*48-540,hx*48-270)),half=[...NUM(r,o)].reduce((a,c)=>a+(/[0-9, ]/.test(c)?14:24),0)/2,txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)).at(-1);
   assert(txt,id+' sign is drawn');assert(txt[2]-half>=camX&&txt[2]+half<=camX+540,id+' sign stays on screen (x '+txt[2]+', screen '+camX+'..'+(camX+540)+')');
   assert(Math.abs(txt[2]-o.x*48)<=half,id+' sign still sits over its person');
   // R96: at the screen edge too, the dark plate covers the sign and stays on screen.
   const pl=r.canvasCalls.filter(c=>c[0]==='plate').find(c=>c[1]<=txt[2]-half&&c[1]+c[3]>=txt[2]+half);
   assert(pl,id+' plate covers the sign at the screen edge');assert(pl[1]>=camX&&pl[1]+pl[3]<=camX+540,id+' plate stays on screen ('+pl[1]+'..'+(pl[1]+pl[3])+', screen '+camX+'..'+(camX+540)+')');}
  // R89: the sign is drawn after every sprite (a street lamp drawn later crossed 「86」 / 「3204」), and keeps 16px from the screen edge (unless it already slid half its width, so it stays over the person).
  // From the street between them (hero x 15), both signs slide less than half their width, so the 16px check really runs.
  for(const [id,hx] of [['neon_num1',15],['neon_num2',15]]){const o=m.objects.find(x=>x.id===id);r.g.debugWarp('neon',hx,o.y+1.6);r.tick(16);r.canvasCalls.length=0;r.tick(16);
   const camX=Math.max(0,Math.min(m.w*48-540,hx*48-270)),half=[...NUM(r,o)].reduce((a,c)=>a+(/[0-9, ]/.test(c)?14:24),0)/2,calls=r.canvasCalls,at=calls.findLastIndex(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)),txt=calls[at];
   const lastProp=calls.findLastIndex(c=>c[0]==='drawImage'&&String(c[1]).includes('/props/'));
   assert(txt&&lastProp>=0,id+' sign and street lamps are drawn');assert(at>lastProp,id+' sign is drawn after the street lamps (sign call '+at+', last lamp call '+lastProp+')');
   // R96: a dark plate is drawn behind the sign (after the lamps, before the text) and covers the whole text, so a lamp head never shows through it.
   const pi=calls.findLastIndex((c,i)=>i<at&&c[0]==='plate'),pl=calls[pi];
   assert(pl&&pi>lastProp,id+' sign has a plate drawn after the street lamps');
   assert(pl[1]<=txt[2]-half&&pl[1]+pl[3]>=txt[2]+half&&pl[2]<=txt[3]-24&&pl[2]+pl[4]>=txt[3]+6,id+' plate covers the whole sign (plate '+pl.slice(1).join(',')+', text x '+txt[2]+' y '+txt[3]+')');
   assert(Math.abs(txt[2]-o.x*48)<half,id+' sign slid less than half its width here');assert(txt[2]-half>=camX+28&&txt[2]+half<=camX+540-28,id+' sign keeps 28px from the screen edge (R536) (x '+txt[2]+', half '+half+', screen '+camX+'..'+(camX+540)+')');
   // R536: its dark plate keeps 20px from the edge, the same as the top panel, so it does not stand further out than the panel above it.
   assert(pl[1]>=camX+20&&pl[1]+pl[3]<=camX+540-20,id+' plate keeps 20px from the screen edge like the top panel (plate '+pl[1]+'..'+(pl[1]+pl[3])+', screen '+camX+'..'+(camX+540)+')');}
  // R129: from the street (hero x 13..17), the dark plate of each number never overlaps a street lamp picture (it slid onto the lamp head on a phone).
  for(const id of ['neon_num1','neon_num2'])for(const hx of [13,15,17]){const o=m.objects.find(x=>x.id===id);r.g.debugWarp('neon',hx,o.y+1.6);r.tick(16);r.canvasCalls.length=0;r.tick(16);
   const calls=r.canvasCalls,at=calls.findLastIndex(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)),pl=calls.findLast((c,i)=>i<at&&c[0]==='plate');
   // R346: when half its width cannot bring the sign whole on screen (num1 from x 17), it is not drawn at all, so there is no plate to touch a lamp.
   const camX=Math.max(0,Math.min(m.w*48-540,hx*48-270)),half=[...NUM(r,o)].reduce((a,c)=>a+(/[0-9, ]/.test(c)?14:24),0)/2,ox=o.x*48;
   if(ox<camX+2||ox>camX+538){assert(at<0,id+' sign cut by the screen edge is not drawn from x '+hx);continue;}
   assert(at>=0&&pl,id+' sign and plate are drawn from x '+hx);
   for(const l of calls.filter(c=>c[0]==='drawImage'&&String(c[1]).includes('/props/'))){const lx=l.length>9?l[6]:l[2],ly=l.length>9?l[7]:l[3],lw=l.length>9?l[8]:l[4],lh=l.length>9?l[9]:l[5];
    const lamp=m.objects.filter(x=>x.id.startsWith('neon_light')).some(x=>Math.abs(x.x*48-(lx+lw/2))<4);if(!lamp)continue;
    assert(pl[1]+pl[3]<=lx||pl[1]>=lx+lw||pl[2]+pl[4]<=ly||pl[2]>=ly+lh,id+' plate ('+pl.slice(1).join(',')+') stays off the lamp ('+[lx,ly,lw,lh].join(',')+') from x '+hx);}}
  assert(r.g.summons.includes('owl'),'サーチフクロウ is already recruited by chapter 3 (debugStartChapter)');
  assert(!r.g.debugWords().includes('hallucination'),'not learned yet');
  st.battery=100;r.g.debugStartBattle('hallucination','r38-hall');r.tick(300);
  assert(r.g.debugWords().includes('hallucination'),'first encounter calls RYW.learn');
  Object.assign(r.g.battle.enemy,{hp:900,maxHp:900,displayHp:900});
  assert.equal(r.els.get('enemy-meter').style.width,'100%','the HP bar is a lie before the search');
  const before=r.g.battle.enemy.hp;r.cmd('attack');r.tick(3000);const halfDmg=before-r.g.battle.enemy.hp;
  assert(halfDmg>0,'still takes some damage');assert.equal(r.els.get('enemy-meter').style.width,'100%','the bar still lies after a hit');
  r.cmd('summon');r.button('サーチフクロウ');r.tick(1000);
  assert(r.g.battle.log.includes('でどころが ない'),r.g.battle.log);assert(r.g.battle.hallReveal,'the real HP is shown from here');r.tick(3000);
  const before2=r.g.battle.enemy.hp;r.cmd('attack');r.tick(3000);const doubleDmg=before2-r.g.battle.enemy.hp;
  assert(doubleDmg>=halfDmg*3,'けんさく のあとはダメージ2倍（半分→2倍で4倍前後）: '+halfDmg+' -> '+doubleDmg);
  assert(Number.parseFloat(r.els.get('enemy-meter').style.width)<100,'the real HP bar shows once revealed');}
 result.push('R325: ネオンのかずの人の前では、ボタンが「調べる」ではなく「話す」になる PASS');
 result.push('ネオンシティ R38: numbered people, popup / infinite-loading / rampaging-vacuum zako; R46 ハルシネーション fake HP bar, half damage before サーチフクロウ and double after; R89 signs drawn over lamps; R96 signs on a dark plate PASS');
 // R24: 壁画のペイントキメラ（いっしょに かく／スプライトせいせい＝みがわり）とハッカーのお姉さん（また会う／きずな3でサーバークジラ＝バックアップ）。
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));const D=r.g.GAME_DATA,st=r.g.state;
  assert(D.summons.paint&&D.summons.paint.mirror&&D.summons.paint.frame===3,'paint summon data (mirror, sheet frame 3)');
  assert(D.summons.whale&&D.summons.whale.backup&&D.summons.whale.frame===5,'whale summon data (backup, sheet frame 5)');
  assert.equal(D.bonds.hacker.spirit,'whale','the hacker now carries the whale as her spirit');
  const painter=D.maps.neon.objects.find(o=>o.id==='neon_painter');assert(painter&&painter.kind==='npc2'&&painter.frame===1,'painter uses the paint-splattered npc2 frame');
  const step=(pick)=>{let seen=r.protoRuns.length;for(let i=0;i<30;i++){if(r.g.dialogue){r.dialogue();continue;}if(r.g.modal==='event'&&pick){r.tick(300);r.button(pick);pick=null;continue;}if(r.protoRuns.length>seen){const run=r.protoRuns.at(-1);seen=r.protoRuns.length;run.onDone(run.state);continue;}break;}};
  // いいね を おしても まだ 仲間に ならない。もう いちど いって いっしょに かく を えらぶと 仲間になる。
  r.g.debugWarp('neon',painter.x,painter.y+1.1);r.g.debugFace(3);r.tick(16);r.click('talk-btn');step('いいねを おす');
  assert(!r.g.summons.includes('paint'),'いいね だけでは まだ 仲間に ならない');
  r.click('talk-btn');step('いっしょに かく');
  assert(r.g.summons.includes('paint'),'いっしょに かく で ペイントキメラが 仲間に なる');assert(r.g.state.bonds.neon_painter>=1,'きずなが あがる');
  assert.equal(r.protoRuns.at(-1).mode,'sprite','R47: ペイントキメラが仲間になるとプロトタイプ v6.3 のスプライトが育つ');
  // ハッカーのお姉さんと なんかいか はなすと きずなが 3に なり、サーバークジラが 仲間に なる。
  const hacker=D.maps.neon.objects.find(o=>o.id==='hacker');assert(hacker&&hacker.kind==='npc','hacker returns to ネオンシティ');
  for(let i=0;i<5&&!r.g.summons.includes('whale');i++){r.g.debugWarp('neon',hacker.x,hacker.y+1.1);r.g.debugFace(3);r.tick(16);r.click('talk-btn');step();}
  assert(r.g.summons.includes('whale'),'きずな3で サーバークジラが 仲間に なる');assert.equal(r.g.state.bonds.hacker,3);
  assert.equal(r.protoRuns.at(-1).mode,'deploy','R47: サーバークジラが仲間になるとプロトタイプをデプロイする');
  // 技: スプライトせいせい（みがわり）は つぎの こうげきを まるごと うけとめる。1回だけ。
  st.battery=100;r.g.debugStartBattle('popup','r24-mirror');r.tick(300);const hpBefore=r.g.hp.hp;
  r.cmd('summon');r.button('ペイントキメラ');r.tick(3000);
  assert.equal(r.g.hp.hp,hpBefore,'みがわりが うけとめて ダメージなし');assert(!r.g.battle.mirror,'みがわりは 1回で きえる');
  r.cmd('attack');r.tick(3000);assert(r.g.hp.hp<hpBefore,'つぎの ターンは ふつうに ダメージを うける');
  // 技: バックアップは いまの HPを ほぞんし、3ターンの うちに たおれそうに なったら 1かいだけ もどす。
  st.battery=100;r.g.debugStartBattle('popup','r24-backup');r.tick(300);Object.assign(r.g.battle.enemy,{hp:900,maxHp:900,displayHp:900});const savedHp=r.g.hp.hp;
  r.cmd('summon');r.button('サーバークジラ');r.tick(3000);assert(r.g.battle.backup&&r.g.battle.backup.hp===savedHp,'いまの HPを ほぞんした');
  r.g.debugDamage(r.g.hp.hp-1);r.tick(300);
  r.cmd('attack');r.tick(3000);
  assert.equal(r.g.hp.hp,savedHp,'たおれる ところを バックアップで もとの HPに もどった');
  assert(!r.g.battle.backup,'バックアップは 1回で きえる');assert.equal(r.g.screen,'battle','たおれずに すんだ');
  for(const k of ['painterAsk','painterLike','painterJoin','painterIdle','hackerNeonFirst','hackerNeonAgain','hackerNeonJoin','hackerNeonIdle'])for(const l of D.dialogue[k])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'R24 line fits '+row);}
 result.push('R24: 壁画のペイントキメラ（いっしょに かく・スプライトせいせい＝みがわり）とハッカーのお姉さんのサーバークジラ（また会う・きずな3・バックアップ）PASS');
 // R25: ミオの雨の日（STORY_V4.md 恋愛きずな3）。かさに いれる を えらぶと きずなが あがり、3で コトバイルカが 仲間に なり、ほんやく（てきが1回やすむ）が つかえる。
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));const D=r.g.GAME_DATA,st=r.g.state;
  assert(D.summons.kotoba&&D.summons.kotoba.rest&&D.summons.kotoba.frame===4,'kotoba summon data (rest, sheet frame 4)');
  const mio=D.maps.neon.objects.find(o=>o.id==='neon_mio');assert(mio&&mio.kind==='npc2'&&mio.frame===0&&mio.event==='mioRain','Mio stands in ネオンシティ with the npc2 picture');
  const read=[];const talk=(ev,...picks)=>{r.g.debugEvent(ev);let seen=r.protoRuns.length;for(let i=0;i<40;i++){if(r.g.dialogue){read.push(...r.g.dialogue.lines.map(l=>l.join(' ')));r.click('dialogue');continue;}if(r.g.modal==='event'){r.tick(300);r.button(picks.shift()||'さきに いく');continue;}if(r.protoRuns.length>seen){const run=r.protoRuns.at(-1);seen=r.protoRuns.length;run.onDone(run.state);continue;}break;}assert(!r.g.dialogue&&!r.g.modal,'event '+ev+' finishes');r.tick(300);};
  // Before her heart 3, if RYOSEI runs ahead, nothing changes.
  st.bonds.mio=2;talk('mioRain','さきに いく');assert.equal(st.bonds.mio,2,'さきに いく では きずなが あがらない');assert(!r.g.summons.includes('kotoba'));
  // Sharing the umbrella raises her heart to 3, and コトバイルカ joins.
  talk('mioRain','かさに いれる');assert.equal(st.bonds.mio,3,'かさに いれる で きずなが あがる');
  assert(r.g.summons.includes('kotoba'),'きずな3で コトバイルカが 仲間に なる');
  assert.equal(r.protoRuns.at(-1).mode,'text','R47: コトバイルカが仲間になるとプロトタイプのタイトルをほんやくできる');
  talk('mioRain');const all=read.join('\n');assert(all.includes('コトバイルカ'));
  for(const t of ['すき','キス','デート'])assert(!all.includes(t),'12-year-old story: no '+t);
  // 技: ほんやく（てきの ことばが わかって、てきが 1かい やすむ）。
  st.battery=100;r.g.debugStartBattle('popup','r25-honyaku');r.tick(300);const hpBefore=r.g.hp.hp;
  r.cmd('summon');r.button('コトバイルカ');r.tick(3000);
  assert.equal(r.g.hp.hp,hpBefore,'てきは やすんで こうげきしない');assert(!r.g.battle.restEnemy,'やすみは 1回で きえる');
  r.cmd('attack');r.tick(3000);assert(r.g.hp.hp<hpBefore,'つぎの ターンは ふつうに こうげきする');
  for(const k of ['mioRainEarly','mioRainAsk','mioRainShare','mioRainJoin','mioRainSkip','mioRainIdle'])for(const l of D.dialogue[k])for(const row of l[1].split('\n'))assert(wide(row)<=12.5,'R25 line fits '+row);}
 result.push('R25: ミオの雨の日（かさに いれる で きずな3・コトバイルカが 仲間に なる）とほんやく（てきが 1かい やすむ）PASS');
 // R44: prototype event pauses the field, stores its result before continuing, and is optional in old saves/builds.
 {const r=await runtime();r.tick();r.g.debugStartChapter(2);r.g.state.aiName='ほし';
  const plain=x=>JSON.parse(JSON.stringify(x)),defaults={v:1,jump:6,sprite:0,title:'ja',deployed:false};
  assert.deepEqual(plain(r.g.debugProto()),defaults);const copy=r.g.debugProto();copy.jump=3;assert.equal(r.g.debugProto().jump,6,'debug returns a copy');
  const scene=r.g.GAME_DATA.chapters[1].clearEvent,at=scene.findIndex(s=>s.say==='makeGame');assert.equal(scene[at+1].proto,'lesson');
  const lines=r.g.GAME_DATA.dialogue.makeGame;assert.equal(lines.length,2);for(const [,text] of lines)for(const line of text.split('\n'))assert([...line].length<=30);
  let finished=0,received;r.key('ArrowRight');r.g.debugEvent([{proto:'lesson'},{flag:'protoDone'}],()=>{finished++;received=plain(r.g.debugProto());});
  assert.equal(r.protoRuns.length,1);const cfg=r.protoRuns[0];assert.equal(cfg.mode,'lesson');assert.deepEqual(plain(cfg.state),defaults);assert.equal(cfg.aiName,'ほし');assert.equal(cfg.platform,r.g.platform);assert.equal(cfg.learn,r.RYW.learn);cfg.learn('prototype');cfg.learn('hensuu');assert(r.g.debugWords().includes('hensuu'));assert.equal(r.els.get('word-card').parentNode,r.els.get('proto-words'));assert.equal(r.els.get('word-card').style.top,'116px');assert(!r.els.get('word-card').hidden);r.resize(540,960);assert.equal(r.els.get('proto-words').style.transform,r.els.get('stage').style.transform);
  const pos=plain(r.g.position);r.tick(1000);r.key('ArrowDown');r.tick(1000);r.click('menu-btn');r.key('Escape');r.click('talk-btn');assert.equal(r.g.modal,'');assert(!r.g.dialogue);assert.deepEqual(plain(r.g.position),pos);assert(!r.g.state.flags.protoDone);assert.equal(finished,0);
  const next={v:4,jump:3,sprite:2,title:'en',deployed:true};cfg.onDone(next);assert(r.g.state.flags.protoDone);assert.equal(finished,1);assert.deepEqual(received,next);assert.equal(r.els.get('word-card').parentNode,r.els.get('stage'));next.jump=9;assert.equal(r.g.debugProto().jump,3,'completion state is copied');cfg.onDone(defaults);assert.equal(finished,1,'duplicate completion is ignored');
  r.tick(300);assert.deepEqual(plain(r.g.position),pos,'held keys do not resume after closing');r.key('ArrowRight');r.tick(200);r.key('ArrowRight',true);assert(r.g.position.x>pos.x,'walking resumes');
  await r.g.save(false);const saved=JSON.parse(r.saved.get('ryoseiworld-rpg-v5'));assert.equal(saved.saveVersion,2);assert.deepEqual(saved.proto,received);
  const re=await runtime({saved:r.saved});re.tick();re.click('continue-btn');assert.deepEqual(plain(re.g.debugProto()),received);
  for(const proto of [undefined,null,[]]){const old=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...saved,proto})]])});old.tick();assert(!old.els.get('continue-btn').disabled);old.click('continue-btn');assert.equal(old.g.screen,'field');assert.deepEqual(plain(old.g.debugProto()),defaults);}
  r.g.state.items.firstgame=1;r.tick(300);r.click('menu-btn');r.button('アイテム');r.button('はじめて つくった ゲーム');assert.deepEqual(r.els.get('modal-buttons').children.map(b=>b.textContent),['遊ぶ','調べる','戻る']);r.button('調べる');assert(r.els.get('modal-title').textContent.includes('v4'));assert.equal(r.els.get('modal-copy').textContent,r.g.GAME_DATA.items.firstgame.descAdult);r.button('戻る');r.button('遊ぶ');
  const play=r.protoRuns.at(-1);assert.equal(play.mode,'play');assert.deepEqual(plain(play.state),received);r.click('menu-btn');assert.equal(r.g.modal,'');play.onDone(play.state);assert.equal(r.g.modal,'items');assert.equal(r.g.state.items.firstgame,1);
  r.tick(300);r.key('Escape');r.g.debugOpenProto('play');assert.equal(r.protoRuns.at(-1).mode,'play');r.protoRuns.at(-1).onDone(received);
  r.g.debugEvent([{proto:'play'},{flag:'playDone'}]);assert(!r.g.state.flags.playDone);r.protoRuns.at(-1).onDone(received);assert(r.g.state.flags.playDone);
  const no=await runtime({omitProto:true});no.tick();no.g.debugStartChapter(2);no.g.debugEvent([{proto:'lesson'},{proto:'play'},{flag:'withoutProto'}]);assert(no.g.state.flags.withoutProto,'missing script immediately continues');no.click('menu-btn');assert.equal(no.g.modal,'menu');
  const cloud=await runtime({sdk:true});cloud.tick();cloud.g.debugStartChapter(2);cloud.g.debugOpenProto('lesson');cloud.protoRuns[0].onDone(received);await cloud.g.save(false);assert.deepEqual(cloud.saves.at(-1).proto,received);
 }
 result.push('Prototype: lesson/play events, input lock, completion ordering, chapter 1 scene, local/cloud/old saves, item play/inspect/back, debug hooks, missing script fallback PASS');
 // R39-R42: vocabulary data, collection, save compatibility, nonblocking cards and prompt turns.
 {const wordsSource=scripts.find(s=>s.file==='v5/data/words.js');assert(wordsSource,'index loads words');
  const ids=[...wordsSource.code.matchAll(/^ ([a-z]+):\{/gm)].map(m=>m[1]);assert.equal(ids.length,65);assert.equal(new Set(ids).size,65,'no duplicate declarations');
  const r=await runtime();r.tick();r.g.debugStartChapter(2);const W=r.RYW.words;assert.equal(Object.keys(W).length,65);assert.equal(r.g.state.mode,'adult','a fresh game defaults to adult mode (SPEC_V7_MANABU.md 9)');r.g.state.mode='kids';r.RYW.setMode('kids');
  for(const [id,w] of Object.entries(W)){assert.equal(typeof w.kind,'string',id+'.kind');assert.equal(typeof w.where,'string',id+'.where');assert(['code','game','ai','net'].includes(w.kind));
   for(const key of ['word','yomi','code'])assert.equal(typeof w.kids[key],'string',id+'.kids.'+key);
   for(const key of ['word','one','mean','work','code'])assert.equal(typeof w.adult[key],'string',id+'.adult.'+key);
   assert([...w.kids.sora].length<=30,id+' kids.sora');assert([...w.kids.real].length<=30,id+' kids.real');
   assert([...w.adult.one].length<=30,id+' adult.one');assert(w.adult.mean.split('。').filter(Boolean).length<=2,id+' adult.mean sentences');
   assert.equal(r.RYW.word(id),w.kids.word);}
  for(const src of scripts)for(const m of src.code.matchAll(/(?:RYW\.(?:learn|word|learnQuiet)|\b(?:word|learnQuiet))\(\s*['"]([^'"]+)['"]/g))assert(Object.hasOwn(W,m[1]),src.file+' word id '+m[1]);
  const warns=[],oldWarn=console.warn;try{console.warn=(...a)=>warns.push(a);assert.equal(r.RYW.word('missing-word'),'missing-word');assert.equal(r.g.debugLearn('missing-word'),false);}finally{console.warn=oldWarn;}assert.equal(warns.length,2);
  r.g.state.aiName='ほし';r.g.debugLearn('jikkou');assert.equal(r.els.get('word-who').textContent,'ほし','the renamed partner is named on the card');assert.equal(r.g.debugLearn('jikkou'),false);
  r.key('ArrowRight');const x=r.g.position.x;r.tick(200);r.key('ArrowRight',true);assert(r.g.position.x>x,'card does not stop walking');
  const queued=['prompt','forloop','seisei','item','cost'];queued.forEach(id=>r.g.debugLearn(id));assert.equal(r.g.debugWords().length,6,'queue overflow still collected');
  const shown=[];for(let i=0;i<4;i++){shown.push(r.els.get('word-title').textContent);r.click('word-card');}assert(r.els.get('word-card').hidden);assert(shown[0].includes('じっこう')&&shown[3].includes('せいせい'));assert(!shown.some(t=>t.includes('アイテム')),'only three waiting cards');
  r.g.debugLearn('debug');r.tick(2400);assert(!r.els.get('word-card').hidden);r.visibility(true);r.tick(3000);assert(!r.els.get('word-card').hidden);r.visibility(false);r.tick(150);assert(r.els.get('word-card').hidden,'2.5 seconds, excluding host pause');
  r.RYW.learnQuiet('codegen');assert(r.g.debugWords().includes('codegen'));assert(r.els.get('word-card').hidden);
  r.g.debugOpenNote();assert.equal(r.g.modal,'words');assert(r.els.get('modal-copy').textContent.includes('8 / 65'));assert.equal(r.els.get('modal-buttons').children.filter(e=>e.tagName==='H3').length,4);assert.equal(r.els.get('modal-buttons').children.filter(e=>e.disabled).length,57);r.button('じっこう');assert.equal(r.g.modal,'word-detail');assert(r.els.get('modal-copy').children.some(e=>e.tagName==='CODE'&&e.textContent==='run()'));r.key('Escape');
  r.g.debugOpenNote();assert(r.els.get('modal-buttons').children.some(e=>e.textContent==='おさらい'),'quiz entry shown at 4+ words');
  r.setRandom(()=>0);r.button('おさらい');assert.equal(r.g.modal,'quiz');assert.equal(r.els.get('modal-title').textContent,'おさらい　1 / 3','R516: kids quiz title spaces the slash like the owl');assert.equal(r.els.get('modal-buttons').children.length,4,'four choices');
  for(let i=1;i<=3;i++){assert.equal(r.els.get('modal-title').textContent,'おさらい　'+i+' / 3');r.els.get('modal-buttons').children[0].onclick();assert.equal(r.g.modal,'quiz-feedback',i+'th answer shows feedback before moving on');assert.equal(r.els.get('modal-title').textContent,'せいかい！','always-first-choice run is correct when random is fixed');assert(r.g.fx.flashUntil>0&&r.g.fx.flash!=='#fff','correct answer flashes the screen');r.button(i<3?'つぎへ':'けっか');}
  assert.equal(r.g.modal,'quiz-result');assert(r.els.get('modal-copy').textContent.startsWith('3もん中 3もん せいかい'),'always-first-choice run is correct when random is fixed');r.key('Escape');r.setRandom(Math.random);
  r.setRandom(()=>0);r.g.debugOpenNote();r.button('おさらい');r.els.get('modal-buttons').children[1].onclick();assert.equal(r.g.modal,'quiz-feedback');assert.equal(r.els.get('modal-title').textContent,'ざんねん…','wrong choice says so instead of silently moving on');assert(r.els.get('modal-copy').textContent.includes('いみは'),'wrong feedback shows the correct meaning');{const picked=r.els.get('modal-copy').textContent.split('\n')[0];assert(picked.startsWith('えらんだ こたえ：')&&picked.length>'えらんだ こたえ：'.length,'R171: wrong feedback shows the picked answer first');}r.key('Escape');r.setRandom(Math.random);
  // R628: BPM's wrong answer read 「音楽の刻み。」 (ビート's meaning, which BPM's own card names), so a right-looking answer was marked wrong.
  {const q=await runtime();q.tick();q.g.debugStartChapter(2);for(const id of['bpm','beat','timing','combo'])q.g.debugLearn(id);q.tick(16);const W=q.RYW.words;let askedBpm=0;
   for(let n=0;n<12;n++){q.g.debugOpenNote();q.button('おさらい');for(let i=0;i<3;i++){assert.equal(q.g.modal,'quiz');const opts=q.els.get('modal-buttons').children.map(e=>e.textContent);assert(opts.length>=3,'R628: at least three choices stay');
     if(q.els.get('modal-copy').textContent==='BPMの意味は？'){askedBpm++;assert(opts.includes(W.bpm.adult.mean));assert(!opts.includes(W.beat.adult.mean),'R628: BPM is not asked against ビート\'s meaning: '+opts.join(' / '));}
     q.els.get('modal-buttons').children[0].onclick();q.button(i<2?'次へ':'結果');}q.key('Escape');}
   assert(askedBpm>0,'R628: the run asked BPM at least once');}
  result.push('R628: the review quiz does not offer a word its own card names (BPM vs ビート) as a wrong answer PASS');
  const few=await runtime();few.tick();few.g.debugLearn('jikkou');few.g.debugLearn('item');few.g.debugLearn('cost');few.g.debugOpenNote();assert(!few.els.get('modal-buttons').children.some(e=>e.textContent==='おさらい'),'quiz hidden under 4 words');few.key('Escape');
  r.click('menu-btn');r.button('ステータス');r.tick(16);assert(!r.els.get('word-card').hidden,'card visible above modal');assert.equal(r.els.get('word-card').style.top,'16px');r.key('Escape');
  await r.g.save(false);const sv=JSON.parse(r.saved.get('ryoseiworld-rpg-v5'));assert.equal(sv.saveVersion,2);assert.equal(sv.words.length,9);
  const again=await runtime({saved:r.saved});again.tick();again.click('continue-btn');assert.deepEqual([...again.g.debugWords()],sv.words);assert.equal(again.g.debugLearn('debug'),false);
  for(const words of [undefined,null,{},['jikkou','jikkou','unknown',12]]){const old=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify({...sv,words})]])});old.tick();assert(!old.els.get('continue-btn').disabled,'old/malformed optional words do not reject save');old.click('continue-btn');assert.deepEqual([...old.g.debugWords()],Array.isArray(words)?['jikkou']:[]);}
  const sd=await runtime({sdk:true});sd.tick();sd.g.debugStartChapter(1);sd.g.debugLearn('hp');await sd.g.save(false);assert.deepEqual(sd.saves.at(-1).words,['hp']);
  const no=await runtime({omitWords:true});no.tick();no.g.debugStartChapter(2);no.g.debugLearn('hp');no.cmd('attack');no.click('menu-btn');no.button('つよさ');assert.equal(no.g.modal,'menu','old labels work without words');
  const batch=r.RYW.prepareBossWords(['shot','life','frame','vector','if']);assert.equal(batch.length,2);assert(batch.every(w=>w.speaker==='ほし'));assert(batch.every(w=>typeof w.word==='string'&&w.word&&typeof w.sora==='string'&&w.sora),'boss word cards carry real word/sora text, not undefined');for(const id of ['shot','life','frame','vector','if'])assert(r.g.debugWords().includes(id));assert.equal(r.RYW.prepareBossWords(['shot','life','frame']).length,0);
 }
 result.push('Words: 65 unique ids (49 kids + 16 adult-only AI/dev terms), adult/kids fields/limits/kinds/references; first-time cards, queue cap, click/timeout/pause, menu visibility, notebook, old/cloud saves, missing script fallback, boss batch PASS');
 {const r=await runtime();r.tick();r.g.debugStartChapter(2);r.g.state.mode='kids';r.RYW.setMode('kids');r.g.debugStartBattle('popup','words-create');r.tick(300);Object.assign(r.g.battle.enemy,{hp:900,maxHp:900,displayHp:900});
  const b=r.g.battle,hp=b.enemy.hp;r.cmd('create');assert.equal(r.g.modal,'create');assert(r.g.debugWords().includes('prompt'));assert.equal(b.turn,0);r.button('もどる');assert.equal(b.enemy.hp,hp);assert(!b.locked);
  r.cmd('create');r.button('くりかえし');assert.equal(b.loopHit.n,1);const first=hp-b.enemy.hp;r.tick(400);assert.equal(b.loopHit.n,2);assert.equal(hp-b.enemy.hp,r.g.GAME_DATA.rules.baseAttack+(r.g.level-1)*r.g.GAME_DATA.rules.attackPerLevel+10);assert(first>0&&first<hp-b.enemy.hp);r.tick(700);assert.equal(b.turn,1,'two hits, one enemy move');assert.equal(r.g.state.status,'ひょうじバグ');assert(r.g.debugWords().includes('hyoujibug'));
  for(const [rand,name] of [[0,'しゃべる くつした'],[.4,'ねこの クッション'],[.9,'ちいさな ロボ']]){r.g.hp.hp=r.g.hp.displayHp=r.g.hp.rollTarget=20;r.g.hp.rolling=false;r.setRandom(()=>rand);const turn=b.turn,enemy=b.enemy.hp;r.cmd('create');r.button('なにか');assert.equal(r.g.hp.hp,28);assert.equal(b.enemy.hp,enemy);assert(b.log.includes(name));r.tick(750);assert.equal(b.turn,turn+1);}
  assert(r.g.debugWords().includes('seisei')&&r.g.debugWords().includes('forloop'));r.cmd('summon');assert(r.g.debugWords().includes('yobidasu')&&r.g.debugWords().includes('cost'));assert(r.els.get('modal-buttons').children.some(e=>e.textContent.includes('デバッグ')&&e.textContent.includes('コスト 15')));r.button('ナオスライム');r.tick(1000);assert.equal(r.g.state.status,null);assert(b.log.includes('デバッグ'));r.tick(2000);
  r.cmd('summon');r.button('コードラゴン');r.tick(1000);assert(b.log.includes('コードせいせい'));r.tick(2000);assert(r.g.debugWords().includes('debug')&&r.g.debugWords().includes('codegen'));
  for(const [enemy,id] of [['crow','glitch'],['spam','spam'],['maskcat','narisumashi'],['bugking','bug']]){r.g.debugWarp('room',5,9);r.g.debugStartBattle(enemy,'words-'+enemy);assert(r.g.debugWords().includes(id));}
 }
 result.push('Prompts: cancel uses no turn; for loop two numbered hits and original total; generation three variants heal 8; one enemy move each; skills/status/enemy word triggers PASS');
 // R50/R51: challenge entry, separated records, test-only entitlement and parent gate.
 {const plain=x=>JSON.parse(JSON.stringify(x)),labels=r=>r.els.get('modal-buttons').children.map(b=>b.textContent),copy=r=>r.els.get('modal-copy').textContent;
  const blank={godmode:false,timescale:false,widejudge:false,showhitbox:false},record={stage:0,bestCombo:0,score:0};
  const answer=r=>{const m=copy(r).match(/(\d+) × (\d+)/);assert(m,'parent multiplication');return Number(m[1])*Number(m[2]);};
  const r=await runtime({search:'&shop=test'});r.tick();r.g.debugStartChapter(1);r.g.state.mode='kids';r.RYW.setMode('kids');r.click('menu-btn');assert(!labels(r).includes('チャレンジ'));assert(labels(r).includes('デバッグモード'));assert.equal(r.g.debugStartChallenge(1),false);
  r.g.state.bosses.push('bugking');r.g.state.flags.gameMade=true;r.key('Escape');r.click('menu-btn');assert(labels(r).includes('チャレンジ'),'chapter 1 boss clear unlocks entry');
  r.button('チャレンジ');assert.equal(r.g.modal,'cheats');assert.equal(r.shooterRuns.length,0);assert(r.g.debugWords().includes('cheat')&&r.g.debugWords().includes('debugmode'));
  r.button('はじめる');assert.equal(r.shooterRuns.at(-1).cfg.mode,'challenge');assert.equal(r.shooterRuns.at(-1).cfg.startStage,1);assert.deepEqual(plain(r.shooterRuns.at(-1).cfg.options.cheats),blank);
  const first=r.shooterRuns.at(-1).cfg;first.onEnd({stage:12,bestCombo:48,score:1000,cheated:false});assert.equal(r.g.screen,'field');assert(copy(r).includes('こんかい ステージ 12')&&copy(r).includes('こんかい コンボ 48'));assert.deepEqual([r.g.state.challenge.best.stage,r.g.state.challenge.best.bestCombo],[12,48],'R430: the first run is saved as the best even though the window shows it once');assert(!copy(r).includes('チートつき'),'R103: no cheat record row before any cheat run');
  first.onEnd({stage:99,bestCombo:99,score:99999,cheated:true});assert.deepEqual(plain(r.g.state.challenge.bestCheat),record,'duplicate callback ignored');
  r.tick(300);r.key('Escape');const shop=r.g.debugShop();assert.equal(shop,r.RYW.Shop);assert.equal(shop.kind,'test');assert.equal(shop.has('debugmode'),false);assert.equal(await shop.buy('unknown'),false);assert.equal(await shop.restore(),false);
  r.g.debugOpenCheats();r.button('［デバッグモード');assert.equal(r.g.modal,'shop-gate');assert.equal(labels(r).filter(t=>/^\d+$/.test(t)).length,4);assert(!r.g.debugWords().includes('iap'));const q=copy(r),wrong=labels(r).find(t=>/^\d+$/.test(t)&&Number(t)!==answer(r));r.button(wrong);await settle();assert.equal(r.g.modal,'');assert(!shop.has('debugmode'));assert(!r.g.debugWords().includes('iap'));
  const pending=shop.buy('debugmode');assert.notEqual(copy(r),q);r.key('Escape');assert.equal(await pending,false);assert(!shop.has('debugmode'));
  r.g.debugOpenCheats();r.button('［デバッグモード');r.button(String(answer(r)));assert.equal(r.g.modal,'debug-shop');assert(copy(r).includes('テスト用（おかねは うごかない）'));assert(r.g.debugWords().includes('iap'));assert(!shop.has('debugmode'),'gate does not buy');r.button('デバッグモードを ひらく');await settle();assert.equal(r.g.modal,'cheats');assert(shop.has('debugmode'));assert.equal(await shop.restore(),true);
  for(const text of ['ゴッドモード','タイムスケール','はんてい ワイド','あたりはんてい'])r.button(text);assert(Object.values(r.g.state.cheats).every(Boolean));assert(r.g.debugWords().includes('godmode')&&r.g.debugWords().includes('timescale'));
  // R365: the debug switches read 「はんてい ワイド」「あたりはんてい みえる」 in adult mode too. Adult shows 「判定ワイド」「当たり判定を表示」 under 「使う道具を選ぼう」; kids keep kana.
  {assert(labels(r).includes('はんてい ワイド\nオン')&&labels(r).includes('あたりはんてい みえる\nオン'),'R365 kids keep kana');
   r.g.state.mode='adult';r.RYW.setMode('adult');r.g.debugOpenCheats();assert.equal(r.g.modal,'cheats');assert(labels(r).includes('戻る')&&!labels(r).includes('もどる'),'R365 adult back label');
   for(const t of ['判定ワイド\nオン','当たり判定を表示\nオン','ゴッドモード\nオン','タイムスケール 0.7\nオン'])assert(labels(r).includes(t),'R365 adult label '+t);assert(!labels(r).some(t=>/はんてい/.test(t)),'R365 no kana switch in adult');
   r.button('判定ワイド');assert.equal(r.g.state.cheats.widejudge,false,'R365 adult switch toggles');r.button('判定ワイド');assert.equal(r.g.state.cheats.widejudge,true);
   r.g.state.mode='kids';r.RYW.setMode('kids');r.g.debugOpenCheats();assert(labels(r).includes('はんてい ワイド\nオン'),'R365 back to kids');result.push('R365: おとなモードのデバッグモードの切り替えを「判定ワイド」「当たり判定を表示」にし、こどもモードは かなのまま PASS');}
 // R366: the naming screen read 「きみを なんて よぼう？」「この なまえに する」 in adult mode too. Adult shows 「君を何て呼ぼう？」「この名前にする」; kids keep kana.
 {for(const [mode,ask,ok] of [['adult','君を何て呼ぼう？','この名前にする'],['kids','きみを なんて よぼう？','この なまえに する']]){const r=await runtime();r.tick();r.click('start-btn');r.button(mode==='adult'?'おとなモード':'こどもモード');r.dialogue();assert.equal(r.g.screen,'naming');
   assert.equal(r.els.get('naming-ask').textContent,ask,'R366 '+mode+' ask');assert.equal(r.els.get('naming-confirm').textContent,ok,'R366 '+mode+' button');r.els.get('name-input').value='テスト';r.click('naming-confirm');r.dialogue();assert.equal(r.g.screen,'battle','R366 '+mode+' naming still goes on');}
  result.push('R366: おとなモードの名前の画面を「君を何て呼ぼう？」「この名前にする」にし、こどもモードは かなのまま PASS');}
 // R367: the canvas was read as 「ヒダマリちょうのゲーム画面」 in every chapter, and the battery icon as 「でんち」 in adult mode too. The canvas names the current place; the icon follows the mode.
 {for(const mode of ['adult','kids']){const r=await runtime();r.tick();r.click('start-btn');r.button(mode==='adult'?'おとなモード':'こどもモード');r.dialogue();r.click('naming-confirm');r.dialogue();
   r.g.debugStartChapter(2);r.tick(300);r.dialogue();r.tick(300);assert.equal(r.g.screen,'field','R367 '+mode+' field');const place=r.els.get('map-label').textContent;assert(place&&!/ヒダマリ/.test(place),'R367 '+mode+' in chapter 2: '+place);
   assert.equal(r.els.get('game').getAttribute('aria-label'),place+'のゲーム画面','R367 '+mode+' canvas names the place');assert.equal(r.els.get('st-batt-icon').getAttribute('aria-label'),mode==='adult'?'電池':'でんち','R367 '+mode+' battery icon');assert.equal(place,'ミナモちょう','R367 '+mode+' place');
   const other=mode==='adult'?'kids':'adult';r.g.state.mode=other;r.RYW.setMode(other);r.tick(300);assert.equal(r.els.get('st-batt-icon').getAttribute('aria-label'),other==='adult'?'電池':'でんち','R367 mode switch updates the icon');}
  result.push('R367: ゲーム画面の読み上げ名を今いる場所に合わせ、電池の印をおとなモードでは「電池」と読む PASS');}
  const words=[...r.g.debugWords()];r.button('ゴッドモード');r.button('ゴッドモード');assert.deepEqual([...r.g.debugWords()],words,'learning happens once');
  r.key('Escape');r.g.debugStartChallenge(7);r.button('はじめる');const c=r.shooterRuns.at(-1).cfg;assert.equal(c.startStage,7);assert.equal(c.platform,r.g.platform);assert(Object.values(c.options.cheats).every(Boolean));assert.notEqual(c.options.cheats,r.g.state.cheats,'options copied');
  c.onEnd({stage:20,bestCombo:60,score:2000,cheated:true});assert(r.els.get('modal-title').textContent.includes('チートつき'));assert.equal(r.g.state.challenge.best.stage,12);assert.equal(r.g.state.challenge.bestCheat.stage,20);assert(/チートつき\nさいこう ステージ 20/.test(copy(r)),'R103: the cheat record shows after a cheat run');
  r.tick(300);r.button('もう いちど');for(const text of ['ゴッドモード','タイムスケール','はんてい ワイド','あたりはんてい'])r.button(text);r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:8,bestCombo:55,score:800,cheated:false});assert.deepEqual(plain(r.g.state.challenge.best),{stage:12,bestCombo:55,score:1000},'best fields retain independent maxima');
  r.tick(300);r.key('Escape');r.g.debugOpenCheats();r.button('ゴッドモード');r.key('Escape');r.g.debugStartBoss('bugking');assert.equal(r.g.modal,'cheats');r.button('はじめる');assert.equal(r.shooterRuns.at(-1).cfg.options.cheats.godmode,true,'story boss receives cheats');r.shooterRuns.at(-1).cfg.onLose('retry');assert.equal(r.g.modal,'cheats');r.button('ゴッドモード');r.button('はじめる');assert.equal(r.shooterRuns.at(-1).cfg.options.cheats.godmode,false,'retry reads new switches');r.g.debugWarp('room',5,9);r.g.debugOpenCheats();r.button('タイムスケール');r.key('Escape');
  await r.g.save(false);const sv=JSON.parse(r.saved.get('ryoseiworld-rpg-v5'));assert.equal(sv.saveVersion,2);assert.equal(sv.shop.debugmode,true);assert.equal(sv.cheats.timescale,true);assert.equal(sv.cheats.godmode,false);assert.equal(sv.challenge.bestCheat.stage,20);
  const re=await runtime({search:'&shop=test',saved:new Map(r.saved)});re.tick();re.click('continue-btn');for(const k of ['shop','cheats','challenge'])assert.deepEqual(plain(re.g.state[k]),sv[k],k+' reload');assert(re.RYW.Shop.has('debugmode'));re.g.debugOpenCheats();assert.equal(re.g.debugWords().length,sv.words.length);
  for(const extra of [{},{shop:null,cheats:[],challenge:null},{shop:{debugmode:'yes'},cheats:{godmode:'true',timescale:1,other:true},challenge:{best:{stage:-3,bestCombo:'bad'},bestCheat:[]}}]){
   const old={...sv};for(const k of ['shop','cheats','challenge'])delete old[k];Object.assign(old,extra);const o=await runtime({search:'&shop=test',saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(old)]])});o.tick();o.click('continue-btn');assert.equal(o.g.screen,'field');assert.deepEqual(plain(o.g.state.shop),{debugmode:false});assert.deepEqual(plain(o.g.state.cheats),blank);assert.deepEqual(plain(o.g.state.challenge),{best:record,bestCheat:record});}
  for(const [capacitor,kind] of [[null,'none'],[{isNativePlatform:()=>false,getPlatform:()=> 'ios'},'none'],[{isNativePlatform:()=>true,getPlatform:()=> 'ios'},'ios'],[{isNativePlatform:()=>true,getPlatform:()=> 'android'},'none']]){
   const b=await runtime({capacitor,saved:new Map(r.saved)});b.tick();b.click('continue-btn');assert.equal(b.RYW.Shop.kind,kind);b.g.debugOpenCheats();assert.equal(copy(b),'デバッグモードは アプリ版で つかえるよ');assert.deepEqual(labels(b),['もどる']);assert.equal(await b.RYW.Shop.buy('debugmode'),false);assert.equal(await b.RYW.Shop.restore(),false);assert(!b.RYW.Shop.has('debugmode'));b.key('Escape');b.g.debugStartChallenge(1);b.button('はじめる');assert.deepEqual(plain(b.shooterRuns.at(-1).cfg.options.cheats),blank,'test ownership cannot enable cheats outside test shop');}
  const sd=await runtime({sdk:true,search:'&shop=test',rawSave:JSON.stringify({...sv,cheats:{...blank,godmode:true}})});sd.tick();sd.click('continue-btn');assert.equal(sd.RYW.Shop.kind,'none');sd.click('menu-btn');assert(!labels(sd).some(t=>/デバッグ|ひらく/.test(t)));assert(labels(sd).includes('チャレンジ'));const before=sd.g.modal;assert.equal(sd.g.debugOpenCheats(),false);assert.equal(await sd.RYW.Shop.buy('debugmode'),false);assert.equal(await sd.RYW.Shop.restore(),false);assert.equal(sd.g.modal,before);
  sd.button('チャレンジ');assert.equal(sd.g.modal,'challenge');assert(!/アプリ|おかね|テスト用|デバッグ/.test(copy(sd)+labels(sd).join('')));sd.button('はじめる');assert.deepEqual(plain(sd.shooterRuns.at(-1).cfg.options.cheats),blank);sd.shooterRuns.at(-1).cfg.onEnd({stage:13,bestCombo:49,score:1500,cheated:false});await settle();assert.equal(sd.saves.at(-1).challenge.best.stage,13);for(const k of ['shop','cheats','challenge'])assert(Object.hasOwn(sd.saves.at(-1),k),'cloud allowlist '+k);sd.tick(300);sd.key('Escape');sd.g.debugStartBoss('bugking');assert.equal(sd.g.screen,'shooter','Playables skips debug screen');assert.deepEqual(plain(sd.shooterRuns.at(-1).cfg.options.cheats),blank);
  const n=await runtime();n.tick();n.g.debugStartChapter(3);const door=n.g.GAME_DATA.maps.neon.objects.find(o=>o.id==='neon_stadium');n.g.debugWarp('neon',door.x,door.y+1.1);n.g.debugFace(3);n.tick(400);n.click('talk-btn');assert.equal(n.g.map,'neon_stadium');assert(talk(n,'neon_stadium',5,7.2).includes('リズム チャレンジ'));n.dialogue();n.tick(300);assert.equal(n.g.modal,'cheats');n.button('はじめる');assert.equal(n.shooterRuns.at(-1).cfg.mode,'challenge');n.shooterRuns.at(-1).cfg.onEnd({stage:1,bestCombo:0,score:0,cheated:false});assert.equal(n.g.map,'neon_stadium');n.tick(300);n.key('Escape');n.g.debugWarp('neon_stadium',5,11.7);n.tick(400);n.key('ArrowDown');n.tick(500);n.key('ArrowDown',true);assert.equal(n.g.map,'neon','stadium exit works');
 }
 result.push('R50/R51: chapter gate, stadium entry/exit, challenge starts/results/reload, separate cheat records, story cheats/retry, test parent gate correct/wrong/cancel, vocabulary, browser/iOS/Playables restrictions, old/malformed/cloud saves PASS');
 // SPEC_V7_MANABU.md 9・9.1: adult/kids mode picker, settings switch, save compatibility, parent gate kids-only.
 {const labels=r=>r.els.get('modal-buttons').children.map(b=>b.textContent),copy=r=>r.els.get('modal-copy').textContent;
  const a=await runtime();a.tick();a.click('start-btn');assert.equal(a.g.modal,'mode-select');assert.equal(a.active().textContent,'おとなモード','adult is picked first');a.button('おとなモード');assert.equal(a.g.state.mode,'adult');a.dialogue();a.els.get('name-input').value='アダルト';a.click('naming-confirm');a.dialogue();assert.equal(a.g.screen,'battle');
  assert.equal(a.els.get('commands').children.find(e=>e.dataset.cmd==='create').textContent,'作る');assert.equal(a.els.get('commands').children.find(e=>e.dataset.cmd==='run').textContent,'逃げる');
  a.g.debugLearn('jikkou');assert.equal(a.RYW.word('jikkou'),'実行');assert.equal(a.RYW.card('jikkou'),'命令を動かそう');
  a.g.debugWin();a.tick(2100);while(a.g.dialogue)a.dialogue();
  a.g.debugOpenNote();a.button('実行');const detail=a.els.get('modal-copy').children.map(e=>e.textContent);assert(detail.includes('一言')&&detail.includes('命令を動かそう'));assert(a.els.get('modal-copy').children.some(e=>e.tagName==='CODE'&&e.textContent==='main()'));a.key('Escape');a.key('Escape');
  a.g.debugStartBattle('popup','adult-create');a.tick(300);Object.assign(a.g.battle.enemy,{hp:900,maxHp:900,displayHp:900});const aiWas=a.g.state.aiName;a.g.state.aiName='ほし';a.cmd('create');assert(a.els.get('modal-title').textContent.includes('ほしに頼む'),'R465: the adult command menu names the renamed partner');a.g.state.aiName=aiWas;assert(a.els.get('modal-buttons').children.some(e=>e.textContent.includes('繰り返し攻撃')));assert(a.els.get('modal-buttons').children.some(e=>e.textContent.includes('何か作って')));a.key('Escape');
  a.g.debugWin();a.tick(2100);while(a.g.dialogue)a.dialogue();a.tick(300);
  a.click('menu-btn');assert(labels(a).includes('武器')&&labels(a).includes('召喚獣')&&labels(a).includes('設定'),'adult menu labels');assert(!labels(a).some(t=>t==='ぶき'||t==='しょうかんじゅう'));
  a.button('設定');assert.equal(a.g.modal,'settings');assert(a.els.get('modal-copy').textContent.includes('おとな'),'R639: the settings text shows the mode in use');a.button('モード');assert.equal(a.g.state.mode,'kids');assert.equal(a.RYW.mode,'kids');
  assert.equal(a.els.get('commands').children.find(e=>e.dataset.cmd==='create').textContent,'つくる');a.button('モード');assert.equal(a.g.state.mode,'adult');a.key('Escape');a.key('Escape');
  await a.g.save(false);const asv=JSON.parse(a.saved.get('ryoseiworld-rpg-v5'));assert.equal(asv.mode,'adult');
  const again=await runtime({saved:a.saved});again.tick();again.click('continue-btn');assert.equal(again.g.state.mode,'adult');assert.equal(again.RYW.mode,'adult');
  const legacy={...asv};delete legacy.mode;const old=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(legacy)]])});old.tick();old.click('continue-btn');assert.equal(old.g.state.mode,'adult','a save without mode defaults to adult');
  const kidsRun=await runtime();kidsRun.tick();kidsRun.start('kids');assert.equal(kidsRun.g.state.mode,'kids');kidsRun.g.debugWin();kidsRun.tick(2100);while(kidsRun.g.dialogue)kidsRun.dialogue();kidsRun.tick(300);kidsRun.click('menu-btn');assert(labels(kidsRun).includes('ぶき')&&labels(kidsRun).includes('しょうかんじゅう'));
 }
 {const labels=r=>r.els.get('modal-buttons').children.map(b=>b.textContent),copy=r=>r.els.get('modal-copy').textContent;
  const k=await runtime({search:'&shop=test'});k.tick();k.g.debugStartChapter(1);k.g.state.mode='kids';k.RYW.setMode('kids');
  const shop=k.g.debugShop(),pending=shop.buy('debugmode');assert.equal(k.g.modal,'shop-gate','kids mode keeps the parent-gate math question');assert.equal(labels(k).filter(t=>/^\d+$/.test(t)).length,4);k.key('Escape');assert.equal(await pending,false);
  const ad=await runtime({search:'&shop=test'});ad.tick();ad.g.debugStartChapter(1);
  const shopA=ad.g.debugShop();shopA.buy('debugmode');assert.equal(ad.g.modal,'shop-gate');assert.equal(labels(ad).filter(t=>/^\d+$/.test(t)).length,0,'adult mode skips the parent-gate math question');assert(labels(ad).includes('買う'));ad.button('買う');assert.equal(ad.g.modal,'debug-shop');assert(labels(ad).includes('デバッグモードを開く'));
 }
 result.push('Modes: adult default at title, adult/kids command and menu labels, note one/mean/work/code, settings switch, save/old-save compatibility, kids-only parent gate PASS');
 // FUN11: command battles shake the screen when a hit lands, giving attacks a sense of impact.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  r.g.debugStartBattle('vending','fun11-attack');r.tick(300);Object.assign(r.g.battle.enemy,{hp:900,maxHp:900,displayHp:900});
  assert.equal(r.g.fx.shakeUntil,0,'no shake before any hit lands');
  r.cmd('attack');assert(r.g.fx.shakeUntil>0&&r.g.fx.shake>0,'the hero landing a hit shakes the screen');r.tick(3000);
  r.g.fx.shake=0;r.g.fx.shakeUntil=0;r.tick(3000);
  assert(r.g.fx.shakeUntil>0&&r.g.fx.shake>0,'the zako hitting back also shakes the screen');}
 result.push('FUN11: ザコ戦のコマンド攻撃で攻撃・被弾の両方が画面を揺らす PASS');
 // FUN13: beating a challenge personal best gets its own fanfare+title, and a non-record run shows the next stage as a short goal.
 {const title=r=>r.els.get('modal-title').textContent,copy=r=>r.els.get('modal-copy').textContent;
  const r=await runtime();r.tick();r.g.debugStartChapter(1);r.g.state.mode='kids';r.RYW.setMode('kids');r.g.state.bosses.push('bugking');r.g.state.flags.gameMade=true;r.click('menu-btn');r.button('チャレンジ');r.button('はじめる');
  r.shooterRuns.at(-1).cfg.onEnd({stage:5,bestCombo:20,score:500,cheated:false});
  // R162: the first run has no record to beat, so it reads はじめての きろく and already points at the next stage.
  assert.equal(title(r),'はじめての きろく','the first run reads as a first record');assert(copy(r).includes('つぎは ステージ 6 を めざそう'),'the first record shows the next stage');assert(!copy(r).includes('さいこう'),'R430: the kids first record does not repeat this run as さいこう');
  r.tick(300);r.button('もう いちど');r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:3,bestCombo:10,score:200,cheated:false});
  assert.equal(title(r),'チャレンジの きろく','a worse run keeps the plain title');assert(copy(r).includes('つぎは ステージ 6 を めざそう'),'a worse run points at the next stage past the best');
  r.tick(300);r.button('もう いちど');r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:9,bestCombo:15,score:900,cheated:false});
  assert(title(r).includes('きろく こうしん'),'beating the best stage is a new record even with a lower combo');assert(!copy(r).includes('つぎは'));}
 result.push('FUN13: リズムチャレンジで きろく こうしん時に 演出、そうでない時に つぎの もくひょうを 出す PASS');
 // R115: the challenge result shows this run's stage and combo before the best, also on a run that did not beat the best.
 {const copy=r=>r.els.get('modal-copy').textContent;
  const r=await runtime();r.tick();r.g.debugStartChapter(1);r.g.state.mode='kids';r.RYW.setMode('kids');r.g.state.bosses.push('bugking');r.g.state.flags.gameMade=true;r.click('menu-btn');r.button('チャレンジ');r.button('はじめる');
  r.shooterRuns.at(-1).cfg.onEnd({stage:5,bestCombo:20,score:500,cheated:false});
  assert(copy(r).startsWith('こんかい ステージ 5\nこんかい コンボ 20\n\n'),'a record run shows this run first');
  r.tick(300);r.button('もう いちど');r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:3,bestCombo:10,score:200,cheated:false});
  const c=copy(r);assert(c.startsWith('こんかい ステージ 3\nこんかい コンボ 10\n\n'),'a worse run shows how far it got');
  assert(c.includes('さいこう ステージ 5')&&c.includes('さいこう コンボ 20'),'the best stays below');assert(c.indexOf('こんかい')<c.indexOf('さいこう')&&c.indexOf('さいこう')<c.indexOf('つぎは'),'order: this run, best, next goal');
  r.g.state.cheats.godmode=true;r.tick(300);r.button('もう いちど');r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:2,bestCombo:4,score:50,cheated:true});
  assert(copy(r).startsWith('こんかい ステージ 2\nこんかい コンボ 4\n（チートつき）\n\n'),'a cheat run is marked so it is not read as a plain run');}
 result.push('R115: チャレンジの結果に、今回のステージとコンボを最高の記録の前に出す PASS');
 // FUN21: casting a summon flashes the screen at the moment its effect lands, same as the healing flash elsewhere (warp/lift-off).
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  r.g.debugStartBattle('vending','fun21-summon');r.tick(300);Object.assign(r.g.battle.enemy,{hp:900,maxHp:900,displayHp:900});r.g.hp.hp=10;
  assert.equal(r.g.fx.flashUntil,0,'no flash before the summon is cast');
  r.cmd('summon');r.button('ナオスライム');r.tick(900);
  assert(r.g.fx.flashUntil>0,'the heal effect lands with a screen flash, not just a sound');assert.notEqual(r.g.fx.flash,'#fff','the heal flash uses its own colour');
  assert.equal(r.g.fx.softUntil,r.g.fx.flashUntil,'R594: the summon flash is the soft one, so it never washes the battle out');}
 result.push('FUN21: しょうかんの こうかが とどいた しゅんかんに がめんが フラッシュする PASS');
 // SPEC_V9_MUSIC 3: recorded town/battle/boss/victory tracks loop from data/music.json; missing, broken or invalid entries keep the synth.
 {const T=(file,extra={})=>({file:'assets/music/'+file,bpm:120,loopStart:2,loopEnd:18,gain:.8,once:false,...extra});
  const ledger={version:1,tracks:{town:T('town.mp3'),battle:T('battle.mp3'),boss_turn:T('boss.mp3'),victory:T('victory.mp3',{once:true,loopEnd:10})}};
  const durations={'assets/music/town.mp3':20,'assets/music/battle.mp3':20,'assets/music/boss.mp3':20,'assets/music/victory.mp3':12};
  const fieldTones=async r=>{r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'field');r.tick(500);const before=r.calls.length;r.tick(3000);return r.calls.length-before;};
  const r=await runtime({musicLedger:ledger,musicDurations:durations});for(let i=0;i<12;i++)await settle();
  assert.deepEqual([...r.g.debugMusic().loaded].sort(),['battle','boss_turn','town','victory'],'all four recorded tracks decode before the first tap');
  assert.equal(r.g.debugMusic().key,'','no AudioContext before the first tap, so nothing plays yet');
  assert.equal(await fieldTones(r),0,'with recordings the synth melody stays silent in town');
  assert.equal(r.g.debugMusic().key,'town');const town=r.sources.find(s=>s.buffer.url.endsWith('town.mp3')&&!s.stopped);
  assert(town&&town.loop,'town loops');assert.equal(town.loopStart,2);assert.equal(town.loopEnd,18);assert.equal(town.started.offset,2,'the loop starts on beat 0');
  r.g.debugStartBattle('vending','rec-battle');r.tick(100);assert.equal(r.g.debugMusic().key,'battle');
  const ctx=r.audio[0];assert(Math.abs(town.stopped-ctx.currentTime-.32)<1e-6,'the old track stops after the 300ms fade');
  const battle=r.sources[r.sources.length-1];assert(battle.buffer.url.endsWith('battle.mp3')&&battle.loop&&!battle.stopped);
  const g=ctx.gains.find(x=>x.ramp&&x.ramp[0]===.8);assert(g&&Math.abs(g.ramp[1]-ctx.currentTime-.3)<1e-6,'the new track fades in over 300ms to the ledger gain');
  r.g.debugEvent([{chapterClear:true}]);r.tick(100);assert.equal(r.g.screen,'ending');assert.equal(r.g.debugMusic().key,'victory');
  const vic=r.sources[r.sources.length-1];assert.equal(vic.loop,false,'victory plays once');assert.equal(vic.started.offset,2);assert.equal(vic.started.dur,8);
  const n=r.calls.length;r.tick(6000);assert.equal(r.calls.length,n,'the synth does not take over after the recorded victory ends');
  // No ledger, a broken file, and a ledger whose loop is not a whole number of bars: the synth plays as before.
  const none=await runtime({musicLedger:null});for(let i=0;i<12;i++)await settle();assert(await fieldTones(none)>0,'without a ledger the synth plays');assert.equal(none.sources.length,0);
  const shipped=await runtime();for(let i=0;i<12;i++)await settle();assert(await fieldTones(shipped)>0,'the shipped empty ledger keeps the synth');assert.equal(shipped.sources.length,0);
  const broken=await runtime({musicLedger:{version:1,tracks:{town:T('town.mp3'),battle:T('nope.mp3')}},musicDurations:durations});for(let i=0;i<12;i++)await settle();
  assert.equal(await fieldTones(broken),0,'town still uses its recording');broken.g.debugStartBattle('vending','rec-broken');broken.tick(100);assert.equal(broken.g.debugMusic().key,'','a missing battle file falls back to the synth');
  const odd=await runtime({musicLedger:{version:1,tracks:{town:T('town.mp3',{loopEnd:17})}},musicDurations:durations});for(let i=0;i<12;i++)await settle();
  assert(await fieldTones(odd)>0,'a loop that is not whole 4/4 bars is rejected');assert.equal(odd.g.debugMusic().loaded.length,0);}
 result.push('SPEC_V9_MUSIC 3: 台帳ありで町・戦闘を録音でループし300msで重ねて切り替え、victory は1回、台帳なし・読めない・小節が合わない時は合成 PASS');
 // R62: a recorded title track plays on the title, prologue and naming screens and hands over to town in the field; without one the title keeps town.
 {const T=(file,extra={})=>({file:'assets/music/'+file,bpm:120,loopStart:2,loopEnd:18,gain:.8,once:false,...extra});
  const durations={'assets/music/title.mp3':20,'assets/music/town.mp3':20};
  const r=await runtime({musicLedger:{version:1,tracks:{title:T('title.mp3'),town:T('town.mp3')}},musicDurations:durations});for(let i=0;i<12;i++)await settle();
  r.tick(100);assert.equal(r.g.screen,'title');assert(r.g.debugMusic().loaded.includes('title'),'the title track decodes before the first tap');
  assert.equal(r.els.get('music-hint').hidden,false,'before the first tap the title shows the tap-for-music hint');assert.equal(r.audio.length,0);
  r.els.get('stage').listeners.pointerdown[0]({target:r.els.get('stage')});r.tick(100);
  assert.equal(r.audio.length,1,'a tap anywhere on the title opens the audio');assert.equal(r.g.debugMusic().key,'title','the title track starts after the tap');assert.equal(r.els.get('music-hint').hidden,true,'the hint goes away once music can play');
  const title=r.sources.find(s=>s.buffer.url.endsWith('title.mp3'));assert(title&&title.loop&&title.started.offset===2,'the title track loops from beat 0');
  r.click('start-btn');r.button('こどもモード');r.tick(100);assert.equal(r.g.screen,'prologue');assert.equal(r.g.debugMusic().key,'title','the prologue keeps the title track');
  r.dialogue();assert.equal(r.g.screen,'naming');r.tick(100);assert.equal(r.g.debugMusic().key,'title','naming keeps the title track');assert.equal(title.stopped,undefined);
  r.click('naming-confirm');r.tick(100);assert.equal(r.g.screen,'field');assert.equal(r.g.debugMusic().key,'town','the field switches to town');
  assert(Math.abs(title.stopped-r.audio[0].currentTime-.32)<1e-6,'the title track fades out over 300ms');
  const plain=await runtime({musicLedger:{version:1,tracks:{town:T('town.mp3')}},musicDurations:durations});for(let i=0;i<12;i++)await settle();
  plain.tick(100);plain.els.get('stage').listeners.pointerdown[0]({target:plain.els.get('stage')});plain.tick(100);assert.equal(plain.g.debugMusic().key,'town','without a title track the title plays town as before');
  // A title that decodes after the synth town is already audible does not cut in mid-screen; the next track change picks it up.
  const lateFiles={'assets/music/town.mp3':20};const late=await runtime({musicLedger:{version:1,tracks:{title:T('title.mp3'),town:T('town.mp3')}},musicDurations:lateFiles});for(let i=0;i<12;i++)await settle();
  late.tick(100);late.els.get('stage').listeners.pointerdown[0]({target:late.els.get('stage')});late.tick(100);assert.equal(late.g.debugMusic().key,'town','without a decoded title the title screen plays town');
  lateFiles['assets/music/title.mp3']=20;late.tick(16000);for(let i=0;i<12;i++)await settle();late.tick(100);
  assert(late.g.debugMusic().loaded.includes('title'),'the retry decodes the title');assert.equal(late.g.debugMusic().key,'town','a title decoded after town became audible does not cut in');
  const none=await runtime({musicLedger:null});for(let i=0;i<12;i++)await settle();none.tick(100);assert.equal(none.els.get('music-hint').hidden,false,'the synth also waits for a tap, so the hint shows without a ledger too');
  none.click('start-btn');none.tick(100);assert.equal(none.els.get('music-hint').hidden,true);assert.equal(none.sources.length,0);}
 result.push('R62: タイトル・プロローグ・名前の画面は録音の title、フィールドで town に切り替え、title が無ければ town、最初のタップまで「♪ タップで音楽」 PASS');
 // R68: the tutorial hint, the goal line and Sora's line name the summon button the way the button reads in each mode.
 {for(const [mode,label,other] of [['adult','呼び出す','よびだす'],['kids','よびだす','呼び出す']]){const r=await runtime();r.tick();r.click('start-btn');r.button(mode==='adult'?'おとなモード':'こどもモード');r.dialogue();r.els.get('name-input').value='テスト';r.click('naming-confirm');
   const welcome=r.g.dialogue.lines.map(l=>l[1]).join('');assert(welcome.includes('「'+label+'」'),mode+' welcome: '+welcome);assert(!welcome.includes(other)&&!welcome.includes('{'),mode+' welcome has no other label: '+welcome);
   r.tick(16);const goal=r.els.get('quest').textContent;assert(goal.startsWith('「'+label+'」で'+(mode==='adult'?'ナ':' '))&&!goal.includes('{'),mode+' goal: '+goal);
   r.dialogue();assert.equal(r.g.screen,'battle');r.tick(300);const btn=r.els.get('commands').children.find(e=>e.dataset.cmd==='summon').textContent;assert.equal(btn,label,mode+' button');
   const hint=r.els.get('battle-log').textContent;assert(hint.includes('「'+label+'」')&&!hint.includes(other),mode+' battle hint: '+hint);
   r.cmd('attack');const nudge=r.els.get('battle-log').textContent;assert(nudge.includes('「'+label+'」')&&!nudge.includes(other),mode+' nudge: '+nudge);
  }
 }
 result.push('R68: おとなモードとこどもモードで、チュートリアルの説明・ソラの台詞がボタンの名前と同じ PASS');
 // R160: the goal line read 「呼び出すで ナオスライムを よぼう」 in adult mode; every chapter now quotes the button name, as Sora does.
 {const r=await runtime();r.tick();for(const [id,ch] of Object.entries(r.g.GAME_DATA.chapters)){const text=ch.quests.tutorial.text;assert.equal(text,'「{yobidasu}」で ナオスライムを よぶ',id+': '+text);}
  // The compact HUD draws the line at 28px in a 480px box: 16 full-width chars and 2 spaces stay on one line.
  for(const label of ['呼び出す','よびだす']){const line=r.g.GAME_DATA.chapters[1].quests.tutorial.text.replace('{yobidasu}',label),w=[...line].reduce((s,c)=>s+(c===' '?8:28),0);assert(w<=480,line+' '+w);}}
 result.push('R160: 最初の目当ての行で、呼び出すボタンの名前を「」でくくった PASS');
 // R284: the number people in ネオン were a head taller than ミオ and the hero; with each frame's cut-off rows (SPRITE_CROP_TOP), the body now stands between ミオ (65) and the hero (70) give or take 6px.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.neon,crop=JSON.parse(html.match(/SPRITE_CROP_TOP=\{numberperson:(\[[0-9,]+\])\}/)[1]);
  for(const id of ['neon_num1','neon_num2','neon_num3','neon_num4']){const o=m.objects.find(x=>x.id===id),body=o.h*(1-crop[o.frame]/452);assert(body>=59&&body<=76,id+' body '+body);}}
 result.push('R284: ネオンの「かずの ひと」を、ほかの人と同じ背の高さにした PASS');
 // R285: on the title with a save, the two hint boxes (margin -40px) stuck out past はじめから / つづきから on both sides; the boxes and the buttons now share one column, as wide as the old boxes.
 {const box=html.match(/\.title-actions\{position:absolute;left:(\d+)px;right:(\d+)px;/);assert(box,'the title button column is found');
  const cap=(html.match(/\.caption\{([^}]*)\}/)||[])[1]||'';assert(cap&&!/margin/.test(cap)&&!/\.caption\{[^}]*margin/.test(html),'the captions have no margin of their own, so they line up with the buttons');
  assert(Number(box[1])===Number(box[2])&&Number(box[1])<=30&&Number(box[1])>=16,'the buttons are as wide as the old hint boxes and stay inside the screen ('+box[1]+')');}
 result.push('R285: タイトルのボタンと下の説明の箱が、同じ幅にそろった PASS');
 // R70: while a word card is up in battle (under the enemy name, SPEC_V7 4.1), a summon's name and its effect text are drawn below the card's real bottom, not behind it.
 for(const [id,h] of [['nao',96],['code',124],['whale',124]]){const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();const D=r.g.GAME_DATA;
  r.g.debugStartBattle('crow','r70-'+id);r.tick(300);if(r.els.get('word-card').hidden)r.g.debugLearn('bpm');r.tick(16);
  const card=r.els.get('word-card');assert(!card.hidden,'card shows in battle');card.offsetHeight=h;const bottom=parseFloat(card.style.top)+h;
  if(!r.g.summons.includes(id))r.g.summons.push(id);r.g.state.battery=100;r.g.command('cast',id);assert(r.g.battle.cast,id+' cast starts');r.tick(400);r.canvasCalls.length=0;r.tick(16);assert(!card.hidden,'card still up during the cast');
  const name=r.canvasCalls.filter(c=>c[0]==='fillText'&&c[1]===D.summons[id].name).at(-1);assert(name,id+' name drawn');assert(name[3]-30>=bottom,id+' name top '+(name[3]-30)+' is below the card bottom '+bottom);
  const extra=r.canvasCalls.filter(c=>c[0]==='fillText'&&(/fire/.test(c[1])||c[1]==='HP保存'/* R1218: おとなモードを選んだので漢字の札 */));if(id!=='nao')assert(extra.length,id+' effect text drawn');assert(extra.every(c=>c[3]-24>=bottom),id+' effect text below the card');
  // R98: a dark plate sits behind the summon's name and covers the whole name.
  const plate=r.canvasCalls.filter(c=>c[0]==='summonplate').at(-1),nw=D.summons[id].name.length*30;assert(plate,id+' name plate drawn');assert(plate[1]<=name[2]-nw/2-8&&plate[1]+plate[3]>=name[2]+nw/2+8,id+' plate covers the name width with a margin');assert(plate[2]>=bottom&&plate[2]+plate[4]<=488,id+' plate sits between the word card and the RYOSEI/HP card');assert(plate[2]<=name[3]-30&&plate[2]+plate[4]>=name[3],id+' plate covers the name height');
  assert(r.canvasCalls.indexOf(plate)<r.canvasCalls.indexOf(name),id+' plate is drawn before the name');}
 result.push('R70: 戦闘でことばカードが出ている間、召喚の名前と効果の文字がカードの下に出る PASS');
 // R150: the word card lines up with the panels above and below it: the enemy name and HP card in battle, the HUD on the field.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const side=sel=>((html.match(new RegExp(sel.replace('.','\\.')+'\\{[^}]*\\}'))||[''])[0].match(/left:(\d+)px;right:(\d+)px/)||[]).slice(1).map(v=>v+'px');
  const [bl,br]=side('.battle-top'),[hl,hr]=side('.hud');assert(bl&&hl,'panel sides found: '+bl+' '+hl);assert.deepEqual(side('.hp-card'),[bl,br],'enemy name and HP card share their sides');
  const card=r.els.get('word-card');r.g.debugWarp('room',5,5);r.tick(16);assert.equal(r.g.screen,'field');r.g.debugLearn('bpm');r.tick(16);assert(!card.hidden,'card shows on the field');assert.equal(card.style.left,hl,'field card left = HUD left');assert.equal(card.style.right,hr,'field card right = HUD right');
  r.g.debugStartBattle('crow','r150');r.tick(300);if(card.hidden)r.g.debugLearn('temperature');r.tick(16);assert(!card.hidden,'card shows in battle');assert.equal(r.g.screen,'battle');
  assert.equal(card.style.left,bl,'battle card left = enemy name left');assert.equal(card.style.right,br,'battle card right = enemy name right');}
 result.push('R150: ことばカードの左右の端が、上と下の窓（戦闘は敵の名前とHP、フィールドは上の表示）とそろう PASS');
 // R151: on a phone the hover sticks to the last tapped spot, so only the focused button gets the gold frame.
 {const css=(html.match(/<style>([\s\S]*?)<\/style>/)||['',''])[1];const top=css.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g,'');
  for(const rule of top.match(/[^{}]+\{[^}]*\}/g)||[]){const [sel]=rule.split('{');if(/:hover/.test(sel))assert.fail('hover rule outside @media (hover:hover): '+sel);}
  assert(/@media \(hover:hover\)\{button:hover\{[^}]*\}\}/.test(css),'button hover sits under @media (hover:hover)');
  const hov=css.match(/@media \(hover:hover\)\{button:hover\{([^}]*)\}\}/)[1];assert(!/outline/.test(hov),'hover has no outline, so it never looks like the focus');
  assert(/button:focus-visible\{[^}]*outline:3px solid #f5cf78/.test(css),'focused button keeps the gold frame');}
 result.push('R151: モードを えらぶ窓で、指の下に残ったボタンが選ばれているように見えない（金の枠は選んでいるボタンだけ） PASS');
 // R152: the word card sits above the modal (z-index), so starting the review quiz puts any card away instead of leaving it lit over the question.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();r.g.debugWarp('room',5,5);r.tick(16);
  ['jikkou','item','cost','prompt'].forEach(id=>r.g.debugLearn(id));r.tick(16);const card=r.els.get('word-card');assert(!card.hidden,'a word card is up before the quiz');
  r.g.debugOpenNote();r.setRandom(()=>0);r.button('おさらい');assert.equal(r.g.modal,'quiz');assert(card.hidden,'word card is hidden while the quiz asks');
  r.tick(3000);assert(card.hidden,'no queued card comes back over the quiz');}
 result.push('R152: おさらいを始めると、ことばカードを片づけ、問題の上に光ったまま残さない PASS');
 // R159: the review quiz (ことばノートの おさらい) read all in hiragana in adult mode; it now reads in kanji there (SPEC_V7_MANABU.md 9), and kids mode keeps the hiragana one.
 {const title=r=>r.els.get('modal-title').textContent,copy=r=>r.els.get('modal-copy').textContent,labels=r=>r.els.get('modal-buttons').children.map(b=>b.textContent);
  const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();r.g.debugWarp('room',5,5);r.tick(16);
  ['jikkou','item','cost','prompt'].forEach(id=>r.RYW.learnQuiet(id));r.tick(1000);r.g.debugOpenNote();assert(copy(r).startsWith('集めた言葉 '),copy(r));
  r.setRandom(()=>0);r.button('おさらい');assert(/の意味は？$/.test(copy(r))&&!/いみ/.test(copy(r)),copy(r));
  for(let i=1;i<=3;i++){r.els.get('modal-buttons').children[0].onclick();assert.equal(title(r),'正解！');assert(/^[^\n]+の意味は\n[^\n]+$/.test(copy(r)),'R487: the right answer repeats the question: '+copy(r));assert.deepEqual(labels(r),[i<3?'次へ':'結果']);r.button(i<3?'次へ':'結果');}
  assert(copy(r).startsWith('3問中 3問正解\n'),copy(r));assert(!/もん|せいかい\n/.test(copy(r).split('\n')[0]),copy(r));r.key('Escape');
  r.g.debugOpenNote();r.button('おさらい');r.els.get('modal-buttons').children[1].onclick();assert.equal(title(r),'不正解');assert(copy(r).includes('の意味は\n')&&!/こたえ|いみ|の答えは/.test(copy(r)),'R174: the wrong answer names the meaning, as the question asked '+copy(r));assert.deepEqual(labels(r),['次へ']);r.key('Escape');
  r.g.debugOpenNote();r.button(r.RYW.words.jikkou.adult.word);assert.equal(r.g.modal,'word-detail');assert.equal(r.els.get('modal-copy').children[0].textContent,'種類');r.key('Escape');
  r.g.state.mode='kids';r.RYW.setMode('kids');r.tick(16);r.g.debugOpenNote();assert(copy(r).startsWith('あつめた ことば '),copy(r));r.button('おさらい');assert(/ の いみは？$/.test(copy(r)),copy(r));
  r.els.get('modal-buttons').children[1].onclick();assert.equal(title(r),'ざんねん…');assert(copy(r).includes(' の いみは\n')&&!/こたえは/.test(copy(r).split('\n\n')[1]),copy(r));assert.deepEqual(labels(r),['つぎへ']);r.key('Escape');r.setRandom(Math.random);}
 // R174: the wrong-answer copy said 「〜の答えは」 for a question that asked the meaning, and its last line could be a lone 「こと。」; it says 意味 and the copy wraps with text-wrap:pretty.
 {assert(/#modal-copy\{[^}]*text-wrap:pretty/.test(html),'R174: modal copy avoids a short last line');}
 result.push('R174: おさらいで間違えた時、「〜の答えは」を「〜の意味は」にし、最後の行が「こと。」だけにならないようにした PASS');
 result.push('R159: おとなモードの ことばノートの おさらいを漢字かな交じりで出し、こどもモードは ひらがなのまま PASS');
 // R73: in the tower, the floor pad's 「うえへ」 sits on a plate (R304: the exit plate's yellow) instead of straight on the white cloud; the park board keeps its plain sign.
 for(const mode of ['おとなモード','こどもモード']){const r=await runtime();r.tick();r.click('start-btn');r.button(mode);while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();r.g.debugWarp('tower1',5,9);r.canvasCalls.length=0;r.tick(16);
  const plated=sign=>{const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===sign).at(-1);assert(txt,sign+' is drawn');
   assert(r.canvasCalls.some(c=>c[0]==='exitplate'&&c[1]<=txt[2]-signHalfOf(sign)&&c[1]+c[3]>=txt[2]+signHalfOf(sign)&&c[2]<=txt[3]-24&&c[2]+c[4]>=txt[3]+6),sign+' has a plate behind all of its letters');};
  plated(signText(mode,'うえへ'));r.g.debugWarp('tower2',5,9);r.canvasCalls.length=0;r.tick(16);plated(signText(mode,'したへ'));
  r.g.debugWarp('town',5,32);r.canvasCalls.length=0;r.tick(16);const park=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===signText(mode,'こうえん')).at(-1);
  assert(park,'the park board sign is drawn');assert(!r.canvasCalls.some(c=>c[0]==='tag'&&c[1]<=park[2]&&c[1]+c[3]>=park[2]&&c[2]<=park[3]&&c[2]+c[4]>=park[3]),'the park board has no plate');}
 result.push('R73: ノイズのとうの「うえへ」は下じきの上に出る PASS');
 // R302: the pad signs start with an arrow (↑ うえへ / ↓ したへ) like the 「↓ そとへ」 exit; the arrow sits left of the words, inside the same plate.
 for(const mode of ['おとなモード','こどもモード']){const r=await runtime();r.tick();r.click('start-btn');r.button(mode);while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();
  const arrowed=(kana,arrow)=>{const sign=signText(mode,kana);const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===sign).at(-1),ar=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===arrow).at(-1);assert(txt&&ar,sign+' has its '+arrow);
   assert(ar[2]<txt[2]-signHalfOf(sign)&&ar[2]>txt[2]-signHalfOf(sign)-36&&ar[3]===txt[3],arrow+' sits just left of '+sign);
   assert(r.canvasCalls.some(c=>c[0]==='exitplate'&&c[1]<=ar[2]-12&&c[1]+c[3]>=txt[2]+signHalfOf(sign)),arrow+' and '+sign+' share one plate');};
  r.g.debugWarp('tower1',5,9);r.canvasCalls.length=0;r.tick(16);arrowed('うえへ','↑');
  r.g.debugWarp('tower2',5,9);r.canvasCalls.length=0;r.tick(16);arrowed('したへ','↓');arrowed('うえへ','↑');}
 result.push('R302: 塔の「うえへ」「したへ」の札に、出口の札と同じく ↑ ↓ を付けた PASS');
 // R304: on とう1F the pad's ↑ うえへ and the ↓ そとへ exit are the same kind of plate: the exit's yellow, with dark words (no dark green plate left on the floor).
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();r.g.debugWarp('tower1',5,9);r.canvasCalls.length=0;r.tick(16);
  const words=r.canvasCalls.filter(c=>c[0]==='fillText'&&(c[1]===A('うえへ')||c[1]===A('そとへ')));assert(words.some(c=>c[1]===A('うえへ'))&&words.some(c=>c[1]===A('そとへ')),'both plates are drawn');
  const plateOf=c=>r.canvasCalls.find(p=>p[0]==='exitplate'&&p[1]<=c[2]-30&&p[1]+p[3]>=c[2]+30&&p[2]<=c[3]-20&&p[2]+p[4]>=c[3]);
  for(const c of words)assert(plateOf(c),c[1]+' sits on the yellow exit plate');
  const dark=()=>{for(const c of r.canvasCalls.filter(c=>c[0]==='signcolor'))assert.equal(c[2],/[↑↓]/.test(c[1])?'#2f423d':'#24302c',c[1]+' is drawn dark on the yellow plate');};dark();
  r.g.debugWarp('tower2',5,9);r.canvasCalls.length=0;r.tick(16);const w2=r.canvasCalls.filter(c=>c[0]==='fillText'&&(c[1]===A('うえへ')||c[1]===A('したへ')));assert(w2.length>=2,'both tower2 pads are drawn');
  for(const c of w2)assert(plateOf(c),c[1]+' on とう2F sits on the yellow exit plate');dark();
  assert(!r.canvasCalls.some(c=>c[0]==='tag'&&words.some(w=>c[1]<=w[2]&&c[1]+c[3]>=w[2]&&c[2]<=w[3]&&c[2]+c[4]>=w[3])),'no dark green plate under the pad or exit words');}
 result.push('R304: 塔の「↑ うえへ」の札を、出口の「↓ そとへ」と同じ黄色の札にした PASS');
 // R558: the words and arrows on the yellow exit plates are bold, so they read as clearly as the rest of the UI on a phone.
 for(const mode of ['おとなモード','こどもモード']){const r=await runtime();r.tick();r.click('start-btn');r.button(mode);while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();
  for(const [map,want] of [['tower1',['うえへ','そとへ']],['tower2',['うえへ','したへ']]]){r.g.debugWarp(map,5,9);r.canvasCalls.length=0;r.tick(16);
   const fonts=r.canvasCalls.filter(c=>c[0]==='signfont');
   for(const k of want){const f=fonts.filter(c=>c[1]===signText(mode,k));assert(f.length,signText(mode,k)+' is drawn on '+map);for(const c of f)assert(/^700 /.test(c[2]),signText(mode,k)+' on '+map+' is bold ('+c[2]+')');}
   const arrows=fonts.filter(c=>/^[↑↓←→]$/.test(c[1]));assert(arrows.length,'the plate arrows are drawn on '+map);for(const c of arrows)assert(/^700 /.test(c[2]),c[1]+' on '+map+' is bold');}}
 result.push('R558: 出口の黄色い札の字と矢印を太字にした PASS');
 // R560: the wooden boards (こうえん / ミナモ) are bold too, with light cream ink, so they read as clearly as the exit plates (R558).
 for(const mode of ['おとなモード','こどもモード']){const r=await runtime();r.tick();r.click('start-btn');r.button(mode);while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  for(const [map,x,y,want] of [['town',7,33,/^(こうえん|公園)$/],['minamo',11,27,/^ミナモ$/]]){r.g.debugWarp(map,x,y);r.canvasCalls.length=0;r.tick(16);
   const f=r.canvasCalls.filter(c=>c[0]==='signfont'&&want.test(c[1]));assert(f.length,want+' board is drawn on '+map+' ('+mode+')');
   for(const c of f){assert(/^700 /.test(c[2]),c[1]+' on '+map+' is bold ('+c[2]+')');assert(c[3]==='#fff6e0',c[1]+' on '+map+' uses the light cream ink ('+c[3]+')');}}}
 result.push('R560: 木の看板（こうえん・ミナモ）の字を太字にして明るくした PASS');
 // R561: while a helper is summoned, Sora's light ball floats to the right of the helper, not half hidden behind its head.
 for(const id of ['nao','code','whale']){const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  r.g.debugStartBattle('crow','r561-'+id);r.tick(300);if(!r.g.summons.includes(id))r.g.summons.push(id);r.g.state.battery=100;r.g.command('cast',id);assert(r.g.battle.cast,id+' cast starts');
  for(const t of [100,700,1500]){r.tick(t===100?100:t===700?600:800);r.canvasCalls.length=0;r.tick(16);
   const sora=r.canvasCalls.filter(c=>c[0]==='radial'&&c[1]===c[4]&&c[2]===c[5]&&c[3]===0);assert(sora.length,id+' Sora drawn during the cast at '+t+'ms');
   for(const c of sora){assert(c[1]-c[6]/2*.25>=270+285/2,id+' Sora core x '+c[1]+' sits right of the helper box (right edge '+(270+285/2)+')');assert(c[1]+c[6]/2<=540,id+' Sora glow stays inside the screen');}}}
 result.push('R561: 召喚の間、ソラの光の玉を呼んだ仲間の右に出し、頭の後ろに隠れないようにした PASS');
 // R76: the walk help at the bottom fades out after about 2.5 s of walking, so it stops hiding exits and people; a short step keeps it.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  r.g.debugWarp('town',5,32);r.tick(16);const help=r.els.get('walk-help');assert(help&&!help.classes.has('learned'),'the walk help shows at first');
  for(const k of ['ArrowRight','ArrowLeft']){r.key(k);r.tick(500);r.key(k,true);}r.tick(16);assert(!help.classes.has('learned'),'one second of walking keeps the help');
  for(let i=0;i<4;i++){const k=i%2?'ArrowLeft':'ArrowRight';r.key(k);r.tick(500);r.key(k,true);}r.tick(16);assert(help.classes.has('learned'),'after 3 s of walking the help fades out');}
 result.push('R76: 2.5秒ほど歩くと「ドラッグで あるく」が消える PASS');
 // R131: once learned, the walk help stays gone after a reload (the flag is saved), and a player at level 3 or more never sees it covering exits.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  r.g.debugWarp('town',5,32);r.tick(16);const help=r.els.get('walk-help');assert(!help.classes.has('learned'),'a new player sees the help');assert(!r.g.state.flags.walkLearned,'not learned yet');
  for(let i=0;i<6;i++){const k=i%2?'ArrowLeft':'ArrowRight';r.key(k);r.tick(500);r.key(k,true);}r.tick(16);assert(!help.classes.has('at-once'),'R609: walking out the help still fades it');assert(help.classes.has('learned')&&r.g.state.flags.walkLearned===true,'walking 3 s saves the learned flag');}
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  r.g.state.flags.walkLearned=true;r.g.debugWarp('electric',5,8);r.tick(16);const help=r.els.get('walk-help');assert(help.classes.has('at-once'),'R609: a saved learned flag hides the help at once, without the 0.6 s fade');assert(help.classes.has('learned')&&!help.classes.has('behind'),'a saved learned flag hides the help without walking');}
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  r.g.state.level=3;r.g.debugWarp('electric',5,8);r.tick(16);assert(r.els.get('walk-help').classes.has('learned'),'level 3 or more: the help is already gone');assert(r.els.get('walk-help').classes.has('at-once'),'R609: level 3 or more: no fade either');
  assert(/\.walk-help\.learned\{opacity:0\}\.walk-help\.learned\.at-once\{transition:none\}/.test(html),'R609: the at-once rule turns off the fade');}
 result.push('R609: 歩き方を知っている人（保存の印かレベル3以上）がフィールドに入っても、「ドラッグで歩く」が0.6秒かけて消える所を見せず、すぐ消す PASS');
 {const idle=html.match(/#talk-btn\.idle\{([^}]*)\}/)[1],panel='#16353b8c';assert(idle.includes('background:'+panel)&&html.includes('#hud.over .panel{background:'+panel),'R520: the idle talk button uses the same dark see-through plate as the top panel when someone is behind it');}
 result.push('R520: 近くに相手がいない時の「話す」の地を、上の札と同じ濃い透ける地にした PASS');
 result.push('R131: 歩き方を覚えた人（保存に残る）とレベル3以上の人には「ドラッグで あるく」を出さない PASS');
 // R77: with nobody close enough to talk to, the 「はなす」 button's background turns see-through (its letters stay solid) so the people under it stay visible.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(/#talk-btn\.idle\{background:#[0-9a-f]{6}([4-7][0-9a-f]|8[0-9a-c])[;}]/.test(html)&&!/#talk-btn\.idle\{[^}]*opacity/.test(html),'idle talk button: see-through background, solid letters');
  // R116: the idle letters are light with a hard dark outline, not dark letters blurred by a white glow that read as a disabled button.
  {const idle=html.match(/#talk-btn\.idle\{([^}]*)\}/)[1];assert(/color:#fff5d6/.test(idle),'idle talk letters are light');assert(/text-shadow:-2px -2px #173e3c/.test(idle)&&!/0 0 \d+px #fff5d6/.test(idle),'idle talk letters have a dark outline and no white glow');}
  const btn=r.els.get('talk-btn');assert(btn,'the talk button exists');const town=r.g.GAME_DATA.maps.town;
  const objs=town.objects.filter(x=>x.dialogue||x.action||x.enter||x.event);let freeSpot=null;
  for(let y=2;y<town.h-2&&!freeSpot;y++)for(let x=2;x<town.w-2&&!freeSpot;x++)if(objs.every(q=>Math.hypot(q.x-x,q.y-y)>4))freeSpot=[x,y];
  assert(freeSpot,'a spot far from people');r.g.debugWarp('town',freeSpot[0],freeSpot[1]);r.tick(16);assert(btn.classes.has('idle'),'nobody near: the button is see-through');assert.equal(btn.textContent,'話す','adult mode: 「話す」 (R324)');
  const p=town.objects.find(x=>(x.kind==='npc'||x.kind==='npc2')&&x.dialogue);assert(p,'a person in town');r.g.debugWarp('town',p.x,p.y+1);r.g.debugFace(3);r.tick(16);
  assert.equal(btn.textContent,'話す','still 「話す」, so only the near flag changes the hud');assert(!btn.classes.has('idle'),'someone near: the button is solid');
  r.click('talk-btn');assert(r.g.dialogue,'the button starts the talk');r.tick(16);assert(btn.hidden,'the button hides while talking');
  while(r.g.dialogue)r.dialogue();r.g.state.mode='kids';r.RYW.setMode('kids');r.g.debugWarp('town',p.x,p.y+1);r.g.debugFace(3);r.tick(16);assert.equal(btn.textContent,'はなす','kids mode: 「はなす」 (R324)');
  const sign=town.objects.find(x=>x.dialogue&&x.kind!=='npc'&&x.kind!=='npc2'&&x.kind!=='door');assert(sign,'a thing to look at in town');{r.g.debugWarp('town',sign.x,sign.y+1);r.g.debugFace(3);r.tick(16);assert.equal(btn.textContent,'しらべる','kids mode: 「しらべる」 by a thing (R324) '+sign.id);r.g.state.mode='adult';r.RYW.setMode('adult');r.tick(16);assert.equal(btn.textContent,'調べる','adult mode: 「調べる」 by a thing (R324)');}}
 result.push('R324: はなすボタンは、おとなでは「話す」「調べる」、こどもでは「はなす」「しらべる」 PASS');
 result.push('R77: 近くに誰もいない時、「はなす」ボタンが透けて下の人が見える PASS');
 // R78: the chapter name and the continue hint under the title buttons sit on a dark band, because the pale green ground (#6c927e) left them at about 2.3:1.
 {const cap=(html.match(/\.caption\{([^}]*)\}/)||[])[1]||'';const bg=cap.match(/background:rgba\((\d+),(\d+),(\d+),([\d.]+)\)/);
  assert(bg,'the title captions have a background band');const [r,g,b,a]=bg.slice(1).map(Number);assert(a>=0.7&&r+g+b<120,'the band is dark and mostly solid');
  assert(/font-size:24px/.test(cap),'caption letters stay 24px');const m=cap.match(/margin:0 -(\d+)px/);const col=Number((html.match(/\.title-actions\{position:absolute;left:(\d+)px;/)||[])[1]);const left=col-(m?Number(m[1]):0);assert(col>0&&left>=16,'the band stays inside the 540 screen');
  assert(/id="title-caption" class="caption"/.test(html)&&/id="title-hint" class="caption"/.test(html),'both lines use the band');
  // R299: the band ran the full width of the buttons and read as a third button under つづきから; it now hugs its words, centred.
  assert(/justify-self:center/.test(cap),'the caption band is only as wide as its words, so it does not look like a button');}
 result.push('R78: タイトルの章の名前と「つづきから」の案内が、暗い帯の上に出る PASS');
 // R309: the continue hint wrapped across the whole button width and read as a third button; its lines now break on purpose and stay short, so the band hugs them.
 {assert(/id="title-hint" class="caption" style="[^"]*white-space:pre-line/.test(html),'the hint keeps its own line breaks');
  const body=(html.match(/function titleHint\(\)\{[^\n]*?\n?[^\n]*?あそべるよ'[^}]*\}/)||[''])[0];const texts=[...body.matchAll(/'([^']*あそべるよ)'/g)].map(m=>m[1].replace(/\\n/g,'\n'));
  assert(texts.length>=3,'one hint text for each mix of challenge and notebook');
  for(const t of texts)for(const line of t.split('\n'))assert([...line].length<=14,'each hint line is short ('+line+'), well inside the 480px buttons');}
 result.push('R309: タイトルの「つづきから」の案内が短い行に分かれ、ボタンと同じ幅にならない PASS');
 // R559: with a save, the chapter line and the hint were two plates of different widths stacked with a gap; they now join as one plate.
 {const w=html.match(/#title-actions\.with-hint>#title-caption,#title-actions\.with-hint>#title-hint\{width:(\d+)px;max-width:100%\}/);assert(w,'R559: both lines take one width when the hint shows');
  const col=Number((html.match(/\.title-actions\{position:absolute;left:(\d+)px;/)||[])[1]);assert(Number(w[1])<540-2*col,'R559: the joined plate stays narrower than the buttons (R299)');
  const gap=Number((html.match(/\.title-actions\.with-hint\{top:\d+px;bottom:auto;gap:(\d+)px\}/)||[])[1]);const pad=Number((html.match(/\.caption\{[^}]*padding:(\d+)px 10px/)||[])[1]);assert(gap>0&&pad>0,'R559: gap and caption padding found');
  /* R1372: the hint plate now reaches up behind the chapter line by gap + its height (1.65em + 2*pad), so the two lines still read as one plate with no gap, now without a seam */
  assert(html.includes('#title-actions.with-hint>#title-hint{margin-top:calc(-'+(gap+2*pad)+'px - 1.65em);padding-top:calc('+(3*pad)+'px + 1.65em);border-radius:10px}'),'R559: the hint plate starts at the top of the chapter line, so there is no gap');
  assert(/#title-actions\.with-hint>#title-caption\{position:relative;z-index:1;background:none\}/.test(html),'R559: the chapter line sits on the top of the one plate');}
 result.push('R559: タイトルの章の行と案内が、1枚の同じ幅の板になった PASS');
 // R79: the title moon sat on 「A LITTLE LIGHT」 (top 110px) on the right; it now hangs in the top left, clear of that line and of 「♪ タップで音楽」 (top right).
 {const m=html.match(/function drawTitle\(\)\{[^]*?ellipse\((\d+),(\d+),(\d+),(\d+),'#f6dda2'\)/);assert(m,'the title draws a moon');const [x,y,rx,ry]=m.slice(1).map(Number);
  const top=Number((html.match(/\.title-copy\{[^}]*top:(\d+)px/)||[])[1]);assert(top>0,'the title copy has a top');
  assert(y+ry<=top-8,'the moon ends above the English line');assert(x+rx<540/2-60,'the moon stays on the left, away from the music hint');assert(x-rx>=8&&y-ry>=8,'the moon stays on screen');}
 result.push('R79: タイトルの月が英字の一行と「♪ タップで音楽」に重ならない PASS');
 // R787: the moon keeps at least 32px from the left edge of the top right buttons (two 190px buttons, 8px apart, 30px from the right edge).
 {const m=html.match(/function drawTitle\(\)\{[^]*?ellipse\((\d+),(\d+),(\d+),(\d+),'#f6dda2'\)/);const [x,,rx]=m.slice(1).map(Number);
  const L=html.match(/#title-links\{[^}]*right:(\d+)px[^}]*gap:(\d+)px/),B=html.match(/#title-links button\{[^}]*width:(\d+)px/);assert(L&&B,'the title links have a right edge, gap and button width');
  const max=Number((require('node:fs').readFileSync(path.join(__dirname,'../v5/js/outgame.js'),'utf8').match(/title: \{ host: 'title-links', max: (\d+)/)||[])[1]);assert(max>0,'the title links have a max');
  const left=540-Number(L[1])-max*Number(B[1])-(max-1)*Number(L[2]);assert(left-(x+rx)>=32,'the moon keeps 32px from the title buttons '+JSON.stringify({moonRight:x+rx,left}));}
 result.push('R787: タイトルの月が右上のボタンから32px以上はなれている PASS');
 // R485: the English line sat 10px under 「アニメを見る」「実績」 (top 62 + 54 tall); it now starts at least 20px below them.
 {const l=html.match(/#title-links\{[^}]*top:(\d+)px/),b=html.match(/#title-links button\{[^}]*min-height:(\d+)px/),c=html.match(/\.title-copy\{[^}]*top:(\d+)px/);assert(l&&b&&c,'title link row and copy have sizes');
  const gap=Number(c[1])-(Number(l[1])+Number(b[1]));assert(gap>=20,'the English line keeps clear of the title link buttons (gap '+gap+'px)');}
 result.push('R485: タイトルの英字の一行が上のボタンから20px以上離れている PASS');
 // R292: the title hero rode over the trees' trunks on a strip the title buttons (top 640px) hide; it now rides a visible sidewalk in front of the tree row.
 {const c=html.match(/const TITLE_TREE_FOOT=(\d+),TITLE_WALK_TOP=(\d+),TITLE_RIDE_FOOT=(\d+);/);assert(c,'the title ground has named heights');const [tree,walk,ride]=c.slice(1).map(Number);
  const body=(html.match(/function drawTitle\(\)\{[^\n]*/)||[''])[0];assert(/TITLE_TREE_FOOT\+\(i%2\)\*(\d+)/.test(body)&&/hero_ride',[^;]*TITLE_RIDE_FOOT/.test(body)&&/rect\(0,TITLE_WALK_TOP,/.test(body),'drawTitle uses the named heights');
  const step=Number(body.match(/TITLE_TREE_FOOT\+\(i%2\)\*(\d+)/)[1]);const btn=Number((html.match(/\.title-actions\.with-hint\{top:(\d+)px/)||[])[1]);
  assert(tree+step<=walk,'the trees stand behind the sidewalk');assert(ride>walk+16&&ride<=btn-4,'the hero rides on the visible sidewalk above the buttons');
  // R794: with the continue hint the buttons start at y=640 and the wheels stood 6px above 「始めから」, so the hero looked like riding on the button; the wheels now keep at least 16px above it.
  assert(btn-ride>=16,'R794: the hero rides at least 16px above the pinned buttons: '+(btn-ride));}
 result.push('R292: タイトルの主人公が木の上でなく、ボタンの上に見える歩道を走る PASS');
 result.push('R794: 続きの案内があるタイトルでも、主人公の車輪がボタンの16px以上上を走る PASS');
 // R297: the road band and its white dashes behind the title buttons poked out at the left and right of 「はじめから」. The title buttons start at y=640 with the hint and lower without it, so the sidewalk runs to the bottom of the screen and no strip starts or ends behind or beside them.
 {const btn=Number((html.match(/\.title-actions\.with-hint\{top:(\d+)px/)||[])[1]);const end=Number((html.match(/const TITLE_WALK_END=(\d+);/)||[])[1]);const walk=Number((html.match(/TITLE_WALK_TOP=(\d+)/)||[])[1]);const ride=Number((html.match(/TITLE_RIDE_FOOT=(\d+)/)||[])[1]);
  const body=(html.match(/function drawTitle\(\)\{[^\n]*\}/)||[''])[0];
  assert(btn>0&&end===960,'the sidewalk runs to the bottom of the screen, so its lower edge never shows beside the buttons');assert(walk>0&&walk<btn&&ride>walk&&ride<end,'the hero rides on the sidewalk');
  assert(/rect\(0,TITLE_WALK_TOP,W,TITLE_WALK_END-TITLE_WALK_TOP,/.test(body),'the sidewalk is drawn from TITLE_WALK_TOP to TITLE_WALK_END');const rects=[...body.matchAll(/rect\(([^,]+),([^,]+),([^,]+),([^,]+),/g)];assert(rects.length>=3,'drawTitle rects are read: '+rects.length);
  for(const m of rects){if(m[2]==='TITLE_WALK_TOP')continue;const y=Number(m[2]),h=Number(m[4]);assert(Number.isFinite(y)||/%/.test(m[2]),'every other title rect has a plain top: '+m[0]);if(!Number.isFinite(y))continue;assert(!(y>=btn&&y<960)&&!(Number.isFinite(h)&&y+h>=btn&&y+h<960),'no strip starts or ends behind the title buttons: '+m[0]);}}
 result.push('R297: タイトルのボタンの左右から道路の線がはみ出さない PASS');
 // R80: the walk help box (bottom left) turns see-through while the exit arrow of でんきや is behind it, and solid again when the exit is clear of it.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(/\.walk-help\.behind\{opacity:\.55;[^}]*\}\.walk-help\.learned\{opacity:0\}/.test(html),'see-through rule, and learned still wins');const help=r.els.get('walk-help');help.offsetWidth=236;help.offsetHeight=82;const seen=[];
  // R677: the shop is 14 rows and still now, so its exit never reaches the box; a 17-row copy with the old exit (16.2) checks the see-through rule.
  {const e=r.g.GAME_DATA.maps.electric;r.g.GAME_DATA.maps.r677tall={...e,h:17,objects:[],portals:[{...e.portals[0],y:16.2}]};}
  for(let y=3;y<=14;y++){r.g.debugWarp('r677tall',5,y);r.tick(16);seen.push(help.classes.has('behind'));}
  delete r.g.GAME_DATA.maps.r677tall;
  assert(seen.some(Boolean),'somewhere in the tall room the exit arrow sits behind the help box: '+seen);assert(!seen.at(-1),'by the exit the map scrolls up and the box is solid: '+seen);
  r.g.debugWarp('electric',...r.g.GAME_DATA.maps.electric.spawn);r.tick(16);assert(!help.classes.has('behind'),'R677: by the door of the 14-row shop the exit is clear of the box');
  r.g.debugWarp('room',5,5);r.tick(16);assert(!help.classes.has('behind'),'in the room nothing is behind the box');}
 result.push('R80: 出口の矢印や敵・人が「ドラッグで あるく」の箱の後ろに来ると、箱が薄くなる PASS');
 // R107: the talk button (bottom right) turns its plate see-through (letters stay solid, as in R77) while a person, an enemy or an exit is behind it, like the walk help box.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  {const css=(html.match(/#talk-btn\.behind\{[^}]*\}/)||[''])[0];assert(/background:#f1cd7c1a/.test(css)&&!/opacity/.test(css),'only the plate turns see-through, the word stays solid (R77): '+css);}const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;const seen=[];
  for(let y=3;y<=11;y++){r.g.debugWarp('electric',5,y);r.tick(16);seen.push(btn.classes.has('behind'));}
  for(let x=2;x<=20;x++)for(let y=4;y<=30;y+=2){r.g.debugWarp('town',x,y);r.tick(16);seen.push(btn.classes.has('behind'));}
  assert(seen.some(Boolean),'somewhere a person or exit sits behind the talk button: '+seen.filter(Boolean).length);
  r.g.debugWarp('room',5,5);r.tick(16);assert(!btn.classes.has('behind'),'in the room nothing is behind the talk button');}
 result.push('R107: 人や敵・出口が「はなす」ボタンの後ろに来ると、ボタンの地が薄くなる（字は濃いまま） PASS');
 // R109: the words of a sign (こうえん in ミナモ) behind the walk help box or the talk button make them see-through too.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const help=r.els.get('walk-help');help.offsetWidth=236;help.offsetHeight=82;const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;
  const sweep=()=>{let h=0,b=0;for(let x=2;x<=24;x++)for(let y=14;y<=36;y++){r.g.debugWarp('minamo',x,y);r.tick(16);h+=help.classes.has('behind');b+=btn.classes.has('behind');}return [h,b];};
  const sign=r.g.GAME_DATA.maps.minamo.objects.find(o=>o.sign==='こうえん');assert(sign,'ミナモ has the こうえん sign');
  const at=(x,y)=>{r.g.debugWarp('minamo',x,y);r.tick(16);return help.classes.has('behind');};
  // R275: the ミナモ board (props 11) now counts with its board and posts too, so the spot is looked up instead of fixed at (13,16).
  const spots=[];for(let x=2;x<=24;x++)for(let y=14;y<=36;y++)if(at(x,y))spots.push([x,y]);
  const withSign=sweep();delete sign.sign;let without,onlySign;try{without=sweep();onlySign=spots.filter(([x,y])=>!at(x,y));}finally{sign.sign='こうえん';}
  assert(withSign[0]>without[0],'the sign words behind the walk help box turn it see-through: '+withSign+' / '+without);
  assert(onlySign.length>0,'somewhere only the こうえん sign sits behind the walk help box: '+onlySign.length);
  assert(!at(13,30),'far from the sign the box stays solid');}
 result.push('R109: 看板の字が「ドラッグで あるく」の箱やボタンの後ろに来ても、箱が薄くなる PASS');
 // R275: at the start of town the park board's posts sit behind the walk help box (bottom left), so the box turns see-through, not only for its words.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const help=r.els.get('walk-help');help.offsetWidth=226;help.offsetHeight=46;
  const sign=r.g.GAME_DATA.maps.town.objects.find(o=>o.sign==='こうえん');assert(sign&&sign.kind==='props'&&sign.frame===11,'town has the big こうえん board');
  r.g.debugWarp('town',6,23.6);r.tick(16);assert(help.classes.has('behind'),'at the start of town the board behind the walk help box turns it see-through');
  // R545: grandpa now stands whole beside the pond (feet y 32.8), so on the wide desktop box (226px) he too sits behind it and turns it see-through, as a person should.
  // With the sign words and grandpa both taken away nothing else sits there; on the phone's narrow two-line box (143x82) grandpa stays right of it.
  const gp=r.g.GAME_DATA.maps.town.objects.find(o=>o.id==='grandpa'),gpx=gp.x;
  delete sign.sign;try{r.g.debugWarp('town',6,23.2);r.tick(16);r.g.debugWarp('town',6,23.6);r.tick(16);assert(help.classes.has('behind'),'R545: grandpa behind the wide box turns it see-through');
   gp.x=-20;r.g.debugWarp('town',6,23.2);r.tick(16);r.g.debugWarp('town',6,23.6);r.tick(16);assert(!help.classes.has('behind'),'nothing else sits behind the box there');gp.x=gpx;
   help.offsetWidth=143;help.offsetHeight=82;r.g.debugWarp('town',6,23.2);r.tick(16);r.g.debugWarp('town',6,23.6);r.tick(16);assert(!help.classes.has('behind'),'R545: grandpa stays right of the phone box');
   r.g.debugWarp('town',...r.g.GAME_DATA.maps.town.spawn);r.tick(16);assert(!help.classes.has('behind'),'R545: at the spawn grandpa stays right of the phone box');}finally{sign.sign='こうえん';gp.x=gpx;help.offsetWidth=226;help.offsetHeight=46;}
  r.g.debugWarp('town',6,12);r.tick(16);assert(!help.classes.has('behind'),'far from the board the box stays solid');}
 result.push('R275: 町の始めで、公園の看板の柱が「ドラッグで あるく」の箱の後ろに来ると、箱が薄くなる PASS');
 // R303: on a phone (touch-only) the walk help is two lines, ドラッグで / あるく, so the box (140 wide, 83 high, sizes given by hand) ends left of the park board's posts at the start of town; smoke mobile-10 shows the real layout.
 {assert(/ドラッグで<span class="sp" id="walk-sp"> <\/span><br class="tbr"><span id="walk-verb">あるく<\/span><span class="kbd">/.test(html),'the walk help breaks after ドラッグで');
  assert(/\.walk-help \.tbr\{display:none\}\.touch-only \.walk-help \.tbr\{display:inline\}\.touch-only \.walk-help \.sp\{display:none\}/.test(html),'the break is only on a phone, and the space goes there');
  const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const help=r.els.get('walk-help');help.offsetWidth=140;help.offsetHeight=83;
  r.g.debugWarp('town',6,23.6);r.tick(16);assert(!help.classes.has('behind'),'at the start of town the two-line box is clear of the board');
  help.offsetWidth=226;help.offsetHeight=46;r.g.debugWarp('town',6,23.2);r.tick(16);r.g.debugWarp('town',6,23.6);r.tick(16);assert(help.classes.has('behind'),'the old one-line phone box (226x46) was over the posts there');}
 result.push('R303: スマホでは「ドラッグで あるく」を2行にし、町の始めで公園の看板の柱にかからない PASS');
 // R315: the town walk help reads in kanji in adult mode (歩く, 矢印・WASDでも), like the boss fight's move hint (R314); kids mode keeps the hiragana words, and the settings switch changes it at once.
 {const r=await runtime();r.tick();r.g.debugStartChapter(1);r.tick(4000);for(let k=0;k<80&&r.g.dialogue;k++)r.dialogue();
  const t=()=>['walk-sp','walk-verb','walk-kbd'].map(id=>r.els.get(id).textContent);
  assert.equal(r.g.state.mode,'adult');assert(JSON.stringify(t())===JSON.stringify(['','歩く','矢印・WASDでも歩く']),'adult mode: ドラッグで歩く / 矢印・WASDでも歩く '+t());
  assert(!r.g.dialogue,'no talk left');r.click('menu-btn');r.button('設定');{const lab=[...r.els.get('modal-buttons').children].map(b=>b.textContent);assert(lab.includes('こどもモードにする')&&!lab.some(t=>/モード: /.test(t)),'R639: the mode switch names what it does: こどもモードにする '+lab);assert.equal(r.els.get('modal-copy').textContent,'今のモード：おとな','R639: the text above the buttons shows the mode in use');}r.button('こどもモードにする');assert.equal(r.g.state.mode,'kids','the settings switch went to kids mode');assert.equal(r.els.get('modal-copy').textContent,'いまの モード：こども','R639: kids mode shows いまの モード：こども above the buttons');r.button('おとなモードに する');assert.equal(r.g.state.mode,'adult','R639: the switch reads おとなモードに する in kids mode and goes back');r.button('こどもモードにする');assert.equal(r.g.state.mode,'kids');
  assert(JSON.stringify(t())===JSON.stringify([' ','あるく','やじるし・WASDで あるく']),'R477: kids mode reads ドラッグで あるく / やじるし・WASDで あるく (やじるし・ like the boss fight) '+t());}
 result.push('R315: 町の「ドラッグで あるく」の案内が、おとなモードでは「ドラッグで歩く」になり、こどもモードは今までどおり PASS');
 result.push('R450: 設定のモードの切り替えが「今のモード：おとな」「いまの モード：こども」と今の値を言い、押すと切り替わる PASS');
 result.push('R639: 設定では今のモードを上の文に出し、ボタンは「こどもモードにする」「おとなモードに する」と押すと何が起きるかを言う PASS');
 // R276: the see-through talk button keeps a dark plate behind its letters, so a signal pole behind it does not run through 「はなす」.
 {const rule=(html.match(/#talk-btn\.behind\{([^}]*)\}/)||[])[1]||'';assert(/background-image:radial-gradient\([^)]*#173e3c[0-9a-f]{2} \d+%/.test(rule),'the see-through talk button has a dark plate in the middle');assert(/#f1cd7c1a/.test(rule),'its edges stay see-through');}
 {const idle=(html.match(/#talk-btn\.idle\{([^}]*)\}/)||[])[1]||'',ib=(html.match(/#talk-btn\.idle\.behind\{([^}]*)\}/)||[])[1]||'';const c=(s,re)=>(s.match(re)||[]);const a=c(idle,/background:#([0-9a-f]{6})([0-9a-f]{2})/),d=c(ib,/background-color:#([0-9a-f]{6})([0-9a-f]{2})/);assert(a[1]&&a[1]===d[1]&&parseInt(d[2],16)<parseInt(a[2],16),'R521: with nobody to talk to and someone behind it, the talk button keeps the idle plate colour, only thinner: '+a[0]+' / '+d[0]);assert(html.indexOf('#talk-btn.idle.behind{')>html.indexOf('#talk-btn.behind{'),'R521: the idle+behind rule comes after the behind rule');assert(/#talk-btn\.behind\{background:#f1cd7c1a;background-image:radial-gradient/.test(html),'R521: a button that can talk keeps its gold see-through plate and the dark middle (R276)');}
 result.push('R521: 相手がいない時に後ろへ人が来ても「話す」の地は金色にならず、同じ濃い色のまま薄くなる PASS');
 result.push('R276: 透けた「はなす」の字の後ろに暗い板があり、後ろの柱が字を横切らない PASS');
 // R525: the dark middle fills the button out past the corners (no small oval stain), and with nobody to talk to its middle is thinner, so the plate stays no darker than the idle plate (R521).
 {const re=sel=>new RegExp(sel+'\\{[^}]*radial-gradient\\(ellipse (\\d+)% (\\d+)%[^,]*,#173e3c([0-9a-f]{2}) \\d+%');const g=html.match(re('#talk-btn\\.behind'))||[],ib=html.match(re('#talk-btn\\.idle\\.behind'))||[];assert(g[0]&&+g[1]>=80&&+g[2]>=100,'R525: the dark middle of the see-through talk button is wide enough to reach the corners: '+g[0]);assert(ib[0]&&+ib[1]>=80&&+ib[2]>=100,'R525: the idle+behind middle is just as wide: '+ib[0]);const a=x=>parseInt(x,16)/255,idle=a((html.match(/#talk-btn\.idle\{background:#16353b([0-9a-f]{2})/)||[])[1]||'ff'),base=a((html.match(/#talk-btn\.idle\.behind\{background-color:#16353b([0-9a-f]{2})/)||[])[1]||'ff'),mid=1-(1-base)*(1-a(ib[3]||'ff'));assert(mid<=idle+0.05,'R525: with nobody to talk to, the middle of the plate ('+mid.toFixed(2)+') is no darker than the idle plate ('+idle.toFixed(2)+')');}
 result.push('R525: 透けた「話す」の中の暗い地がボタン全体に広がり、楕円のしみに見えない PASS');
 // R141: the number people in ネオン (いいね 3204 etc.) behind the talk button make it see-through too, not only their sign.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;
  const nums=r.g.GAME_DATA.maps.neon.objects.filter(o=>o.kind==='numberperson');assert(nums.length>=4,'ネオン has the number people: '+nums.length);
  const sweep=()=>{let b=0;for(let x=2;x<=26;x++)for(let y=12;y<=36;y++){r.g.debugWarp('neon',x,y);r.tick(16);b+=btn.classes.has('behind');}return b;};
  const signs=nums.map(o=>o.sign);nums.forEach(o=>delete o.sign);let withPeople,without;try{withPeople=sweep();nums.forEach(o=>o.kind='numberperson_off');without=sweep();}finally{nums.forEach((o,i)=>{o.kind='numberperson';o.sign=signs[i];});}
  assert(withPeople>without,'(signs taken away) a number person body behind the talk button turns it see-through: '+withPeople+' / '+without);}
 result.push('R141: ネオンの「かずの ひと」が「はなす」ボタンの後ろに来ると、ボタンの地が薄くなる PASS');
 // R143: the pond (~) and the sandbox (:) draw a rim only on the sides that face other ground, so they are not plain squares.
 {const src=(html.match(/function rim\(m,x,y,t,w,c,d(?:,k)?\)\{.*\}\n/)||[''])[0];assert(src,'index.html has rim()');const rects=[];const rim=new Function('rect','TILE','return '+src.trim())((x,y,w,h,c)=>rects.push([x,y,w,h,c]),48);
  const m={tiles:['....','.~~.','.~~.','....'].map(r=>[...r])};const rimAt=(x,y)=>{rects.length=0;rim(m,x,y,'~',8,'#c','#d');return rects.filter(r=>r[4]==='#c');};
  const corner=rimAt(1,1);assert(corner.length===2&&corner.some(r=>r[0]===48&&r[1]===48&&r[3]===8)&&corner.some(r=>r[0]===48&&r[2]===8),'the top left water tile gets a top and a left rim: '+JSON.stringify(corner));
  const m2={tiles:['~~~','~~~','~~~'].map(r=>[...r])};rects.length=0;rim(m2,1,1,'~',8,'#c','#d');assert(rects.length===0,'a water tile inside the pond has no rim');rim(m2,0,0,'~',8,'#c','#d');assert(rects.length===0,'the map edge does not count as other ground');
  rects.length=0;rim({tiles:[['.','.','.'],['.','~','.'],['.','.','.']]},1,1,'~',8,'#c','#d');assert(rects.filter(r=>r[4]==='#c').length===4&&rects.findIndex(r=>r[4]==='#c')>rects.findLastIndex(r=>r[4]==='#d'),'a lone tile gets all four rims, drawn after the dark lines so no dark line crosses a corner');
  const g=(html.match(/function ground\(m\)\{.*/)||[''])[0];assert(/rim\(m,x,y,'~'/.test(g)&&/rim\(m,x,y,':'/.test(g),'ground() draws the rim for the pond and the sandbox');}
 result.push('R143: 町の池と砂場に、ほかの地面と接する辺だけ縁を描く PASS');
 // R762: the pond rim had square corners and one flat band, so the town pond read as a framed picture. With a corner colour its outer corners are cut in steps and the band gets stone seams.
 {const src=(html.match(/function rim\(m,x,y,t,w,c,d,k\)\{.*\}\n/)||[''])[0];assert(src,'rim() takes a corner colour');const rects=[];const rim=new Function('rect','TILE','return '+src.trim())((x,y,w,h,c)=>rects.push([x,y,w,h,c]),48);
  const m={tiles:['....','.~~.','.~~.','....'].map(r=>[...r])};rects.length=0;rim(m,1,1,'~',8,'#c','#d','#g');const cut=rects.filter(r=>r[4]==='#g');
  assert(cut.length===3&&cut.every(r=>r[0]===48&&r[1]>=48&&r[1]+r[3]<=48+9)&&cut[0][2]>cut[2][2],'the top left water tile cuts its outer corner in three shrinking steps: '+JSON.stringify(cut));
  assert(rects.filter(r=>r[4]==='#d'&&r[2]===2&&r[3]===8).length>=2,'the left rim gets stone seams');
  rects.length=0;rim(m,2,1,'~',8,'#c','#d','#g');assert(rects.filter(r=>r[4]==='#g').every(r=>r[0]+r[2]===3*48),'the top right tile cuts only its right corner');
  rects.length=0;rim({tiles:['~~~','~~~','~~~'].map(r=>[...r])},1,1,'~',8,'#c','#d','#g');assert.equal(rects.length,0,'a water tile inside the pond still draws nothing');
  const g=(html.match(/function ground\(m\)\{.*/)||[''])[0];assert(/rim\(m,x,y,'~',8,'#d8cfa8','#9c9677','#7eaa8a'\)/.test(g),'the pond cuts its corners with the grass colour');assert(/rim\(m,x,y,':',[^)]*'\)/.test(g)&&!/rim\(m,x,y,':',\d+,'[^']*','[^']*','/.test(g),'the sandbox keeps its square wooden rim');}
 result.push('R762: 池の縁の角を段で丸め、石の継ぎ目を入れた PASS');
 // R144: the boss fight buttons (skill and beat) on the bottom right keep about 22px from the right edge, like the hearts on the left.
 {const sh=fs.readFileSync(path.join(root,'js/shooter.js'),'utf8');for(const c of ['rs-skill','rs-beat']){const m=sh.match(new RegExp('\\.'+c+'\\{position:absolute;left:(\\d+)px;top:\\d+px;width:(\\d+)px'));assert(m,c+' has a left and a width');const right=540-Number(m[1])-Number(m[2]);assert(right>=18&&right<=26,c+' keeps about 22px from the right edge: '+right);}}
 // R624: the beat button ended 6px above the bottom edge; it now ends 10px up, which is the most the R95/R135/R375 sizes allow, and stays 16px under the skill button (R375).
 {const sh=fs.readFileSync(path.join(root,'js/shooter.js'),'utf8');const g=c=>{const m=sh.match(new RegExp('\\.'+c+'\\{position:absolute;left:\\d+px;top:(\\d+)px;width:\\d+px;height:(\\d+)px'));assert(m,c+' has a top and a height');return [Number(m[1]),Number(m[1])+Number(m[2])];};const k=g('rs-skill'),b=g('rs-beat');assert(960-b[1]>=10&&960-b[1]<=30,'R624: the beat button keeps 10px or more from the bottom edge: '+(960-b[1]));assert(k[1]-k[0]>=44,'R624: the skill button keeps 44px for its words and gauge (R95): '+(k[1]-k[0]));assert(b[1]-b[0]>=56,'R624: the beat button keeps 56px for a thumb (R135): '+(b[1]-b[0]));assert(b[0]-k[1]>=16,'R624: the beat button stays 16px under the skill button: '+(b[0]-k[1]));assert(k[0]>=826,'R624: the skill button stays under the play area');assert(/\.rs-beat\{[^}]*min-height:0/.test(sh),'R624: the beat button sets min-height:0 so the 58px button rule does not stretch it');}
 result.push('R144: ボス戦の右下のボタンが、画面の右端から22pxはなれる PASS');
 // R145: the cloud gate above the neon station sits under the HUD at the station; the HUD plate turns see-through there, and stays solid where no building is under it.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const hud=r.els.get('hud'),at=(map,x,y)=>{r.g.debugWarp(map,x,y);r.tick(16);return hud.classes.has('over');};
  assert(at('neon',15,13.6),'at the neon station the cloud gate is under the HUD, so the HUD turns see-through');
  assert(!at('neon',15,30),'far below the gate the HUD stays solid');
  assert(!at('room',5,9),'inside a room the HUD stays solid');
  const css=(html.match(/#hud\.over \.panel\{[^}]*\}/)||[''])[0];assert(/background:#16353b[0-9a-f]{2}/.test(css)&&/text-shadow/.test(css),'the see-through HUD keeps an outline on its words: '+css);assert(!/#hud\.over \.quest/.test(html),'the goal line keeps its solid backing (R67)');
  assert(/(^|;)backdrop-filter:blur\([2-8]px\)/.test(css.replace(/^[^{]*\{/,''))&&/-webkit-backdrop-filter:blur\([2-8]px\)/.test(css),'R555: the see-through HUD blurs the building under it so the place name does not sit on its lines: '+css);
  {const base=(html.match(/#hud \.panel\{[^}]*\}/)||[''])[0],hudRule=(html.match(/\.hud\{[^}]*\}/)||[''])[0];assert(base&&hudRule&&!/backdrop-filter:blur/.test(base+hudRule),'R555: only the see-through panel blurs, the solid HUD does not: '+base);assert(/transition:[^}]*backdrop-filter \.3s/.test(base),'R555: the blur fades in and out with the plate colour: '+base);}}
 result.push('R555: 上の表示の地が薄い間は、後ろの建物をぼかして場所の名前を読みやすくする PASS');
 result.push('R145: ネオンの駅で、くもの もんが上の表示の後ろに来ると、表示の地が薄くなる PASS');
 // R492: at the start of 2しょう the ミナモ board (a big board sign) sat behind the HUD with only its posts showing; the HUD turns see-through over it, and stays solid when the board is lower on screen.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const hud=r.els.get('hud'),at=(map,x,y)=>{r.g.debugWarp(map,x,y);r.tick(16);return hud.classes.has('over');};
  // R505 moved the board's feet south (22.9 -> 25.9) so it no longer goes under the HUD near the spawn (the camera stops at the map's bottom).
  // The see-through rule is still checked here with the board put back at its old feet in this test's copy of the map.
  const mb=r.g.GAME_DATA.maps.minamo.objects.find(o=>o.id==='minamo_sign');for(const y of [29,30,31,32,33,34])assert(!at('minamo',12.5,y),'R505: at the new board place the HUD stays solid (hero row '+y+')');
  const keepY=mb.y;mb.y=22.9;
  const seen=[];for(const y of [26,27,28,29,30,31])seen.push(y+':'+at('minamo',12.5,y));
  assert(at('minamo',12.5,30),'with the hero below the ミナモ board, the board is under the HUD, so the HUD turns see-through: '+seen.join(' '));
  assert(!at('minamo',12.5,26),'with the board in the middle of the screen the HUD stays solid');
  assert(!at('town',12,28),'by the town ちず board the HUD stays solid');
  mb.y=keepY;
  const ch=(html.match(/function coverHud\(m,list\)\{.*/)||[''])[0];assert(/SIGN_BOARD\[/.test(ch),'coverHud counts the big board signs');}
 result.push('R492: ミナモの看板が上の表示の後ろに来ると、表示の地が薄くなる PASS');
 // R146: the mode choice puts each mode on its own line, so こども＝ is not left at the end of a line apart from ひらがな中心.
 {const r=await runtime();r.tick();r.click('start-btn');assert.equal(r.g.modal,'mode-select');const rows=r.els.get('modal-copy').textContent.split('\n'),wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
  assert(rows.includes('おとな＝漢字まじりで学ぶ')&&rows.includes('こども＝ひらがな中心'),'each mode has its own line: '+JSON.stringify(rows));
  for(const row of rows)assert(wide(row)<=17,'the row fits the 540px window without wrapping: '+row);}
 // R371/R406: with an adult save (and, since R406, with no save), the confirm before reads kanji but the mode screen fell back to 「モードを えらぶ」「あとで 設定からも かえられる。」. Adult save shows 「モードを選ぶ」「後で設定からも変えられる。」; R406: no save reads kanji too, a kids save keeps kana.
 // R406: a save without mode (made before 9.1) counts as adult, so the title reads in kanji.
 {const m=await runtime();m.tick();m.start('adult');await settle();await m.g.save(false);const data=JSON.parse(m.saved.get('ryoseiworld-rpg-v5'));delete data.mode;const r=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(data)]])});r.tick();assert.equal(r.els.get('start-btn').textContent,'始めから','R406 save without mode: start button');assert.equal(r.els.get('continue-btn').textContent,'続きから','R406 save without mode: continue button');assert(r.els.get('title-genre').innerHTML.startsWith('遊びながら'),'R406 save without mode: genre line');}
 // R418: the mode choice also says the story lines are the same in both modes (SPEC_V7_MANABU 9.1), so おとな＝漢字まじり does not promise a kanji prologue.
 {const r=await runtime();r.tick();r.click('start-btn');const rows=r.els.get('modal-copy').textContent.split('\n');assert(rows.includes('物語の台詞はどちらも同じ。'),'R418 adult says story lines are shared: '+JSON.stringify(rows));assert.equal(rows[rows.length-1],'後で設定からも変えられる。','R418 adult last row');
  const k=await runtime();k.tick();k.start('kids');await settle();await k.g.save(false);const t2=await runtime({saved:new Map(k.saved)});t2.tick();t2.click('start-btn');t2.button('はじめる');const kr=t2.els.get('modal-copy').textContent.split('\n');assert(kr.includes('おはなしは どちらも おなじ。'),'R418 kids says story lines are shared: '+JSON.stringify(kr));}
 result.push('R418: モードを選ぶ画面に「物語の台詞はどちらも同じ。」を出す PASS');
 result.push('R406: 記録が無い時と mode の無い記録では、タイトルとモード選択が おとなの漢字まじりになる PASS');
 {const fresh=await runtime();fresh.tick();fresh.click('start-btn');assert.equal(fresh.g.modal,'mode-select');assert.equal(fresh.els.get('modal-title').textContent,'モードを選ぶ','R406 no save reads adult (9.1 starts on おとな)');assert(fresh.els.get('modal-copy').textContent.endsWith('後で設定からも変えられる。'),'R406 no save copy');
  for(const [mode,title,last] of [['adult','モードを選ぶ','後で設定からも変えられる。'],['kids','モードを えらぶ','あとで 設定からも かえられる。']]){const r=await runtime();r.tick();r.start(mode);await settle();await r.g.save(false);assert(r.saved.get('ryoseiworld-rpg-v5'),'R371 saved');
   const keep=new Map(r.saved);const t2=await runtime({saved:keep});t2.tick();t2.click('start-btn');assert.equal(t2.g.modal,'confirm');t2.button(mode==='adult'?'始める':'はじめる');assert.equal(t2.g.modal,'mode-select');
   assert.equal(t2.els.get('modal-title').textContent,title,'R371 '+mode+' title');const rows=t2.els.get('modal-copy').textContent.split('\n');assert.equal(rows[rows.length-1],last,'R371 '+mode+' last row');assert(rows.includes('おとな＝漢字まじりで学ぶ')&&rows.includes('こども＝ひらがな中心'),'R371 mode lines stay');
   t2.button('こどもモード');assert.equal(t2.g.screen,'prologue','R371 '+mode+' still starts');}
  result.push('R371: おとなの記録があるとき、モードを選ぶ画面を「モードを選ぶ」「後で設定からも変えられる。」にし、記録なしとこどもは かなのまま PASS');}
 // R372: adult mode listed bonds as 「しゅうりやさん」「ゲームの こ」 beside kanji 「守護霊」「お小遣い」. Adult shows adultName in the きずな menu and bond lines; kids keep kana.
 {const read=r=>r.g.dialogue.lines.map(l=>l[1]).join('\n'),wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
  for(const [mode,names,gone,gave,deep] of [['adult',['〔家〕お母さん','〔家〕妹','〔友〕修理屋さん','〔友〕ゲームの子','〔友〕店員さん','〔友〕ハッカーさん','〔恋〕ミオ'],['しゅうりやさん','ゲームの こ','おかあさん'],'修理屋さんに\n','修理屋さんとの\nきずなが深まった！'],['kids',['〔家〕おかあさん','〔家〕いもうと','〔友〕しゅうりやさん','〔友〕ゲームの こ','〔友〕てんいんさん'],['修理屋さん','ゲームの子'],'しゅうりやさんに\n','しゅうりやさんとの\nきずなが ふかまった！']]){
   const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
   for(const id of ['mother','sister','repair','kid','hacker','clerk','mio'])r.g.debugBond(id,2);
   r.click('menu-btn');r.button('きずな');assert.equal(r.g.modal,'bonds');const c=r.els.get('modal-copy').textContent;
   for(const n of names)assert(c.includes(n),'R372 '+mode+' lists '+n+': '+c);for(const n of gone)assert(!c.includes(n),'R372 '+mode+' no '+n);for(const row of c.split('\n'))assert(wide(row)<=17,'R372 row fits '+row);
   r.button(mode==='adult'?'戻る':'もどる');r.button(mode==='adult'?'戻る':'もどる');
   r.g.state.items.drink=1;r.g.debugEvent([{gift:'drink',to:'repair'}]);assert(read(r).startsWith(gave),'R372 '+mode+' gift line: '+read(r));
   for(let i=0;i<6&&r.g.dialogue&&!read(r).includes('きずなが');i++)r.click('dialogue');assert(read(r).includes(deep),'R372 '+mode+' deepen line: '+read(r));
   if(mode==='adult')for(const row of read(r).split('\n'))assert(wide(row)<=12||/〔/.test(row),'R372 adult bond line fits '+row);while(r.g.dialogue)r.dialogue();}
  result.push('R372: おとなモードのきずなの一覧と、きずなの台詞で、人の名前を「修理屋さん」「ゲームの子」などの漢字にし、こどもは かなのまま PASS');}
 result.push('R146: モードを えらぶ窓で、おとなと こどもの説明が1行ずつに分かれ、「こども＝」が行の終わりで切れない PASS');
 // R147: the tap-for-music hint on the title is full gold (it was 70% see-through and sank into the night sky) with a dark outline.
 {const css=(html.match(/#music-hint\{[^}]*\}/)||[''])[0];assert(/color:#f1cd7c;/.test(css),'the hint is solid gold, not see-through: '+css);
  for(const d of ['-2px -2px','2px -2px','-2px 2px','2px 2px'])assert(css.includes(d+' #173e3c'),'dark outline at '+d+': '+css);assert(/font-size:24px/.test(css),'the hint stays at 24px: '+css);}
 result.push('R147: タイトルの「♪ タップで音楽」が透けない金色になり、ふちも付いて夜空に沈まない PASS');
 // R600: a star of the title sky showed between the letters of the hint, so it sits on a dark plate like the title captions.
 {const css=(html.match(/#music-hint\{[^}]*\}/)||[''])[0];assert(/right:24px;/.test(css),'R619: the music hint keeps 24px from the right edge, like the other corner buttons: '+css);}
 {const css=(html.match(/#music-hint\{[^}]*\}/)||[''])[0];assert(/background:rgba\(16,30,36,\.74\)/.test(css),'the hint has the captions\' dark plate: '+css);
  assert(/padding:0 10px/.test(css)&&/right:24px/.test(css)&&/top:22px/.test(css),'the plate grows only sideways, so the words stay at right 34px / top 22px (R619 moved the plate to 24px from the edge): '+css);
  const lh=Number((css.match(/line-height:([\d.]+)/)||[])[1]);const links=Number(((html.match(/#title-links\{[^}]*\}/)||[''])[0].match(/top:(\d+)px/)||[])[1]);
  assert(lh>0&&22+24*lh+4<=links,'the plate ends at least 4px above the title links: line-height '+lh+', links top '+links);}
 result.push('R600: タイトルの「♪ タップで音楽」に暗い札を敷き、夜空の星が字の間に見えない PASS');
 // R112: while the talk button is see-through, its word turns light with a dark outline on all four sides, so a person behind it does not hide はなす.
 {const css=(html.match(/#talk-btn\.behind\{[^}]*\}/)||[''])[0];assert(/color:#fff5d6/.test(css),'the word is light while the plate is see-through: '+css);
  for(const d of ['-2px -2px','2px -2px','-2px 2px','2px 2px'])assert(css.includes(d+' #173e3c'),'dark outline at '+d+': '+css);}
 result.push('R112: 「はなす」の地が薄い間は、字が明るい色と濃いふちになり、後ろの人に溶けない PASS');
 // R114: while the walk help box is see-through, it fades only half way (smoke R67 keeps its plate itself near-solid), and the words get a dark outline on all four sides.
 {const css=(html.match(/\.walk-help\.behind\{[^}]*\}/)||[''])[0];const op=Number((css.match(/opacity:([\d.]+)/)||[])[1]);assert(op>=.5&&op<1,'the box fades only half way (it was .3): '+css);assert(/color:#fff5d6/.test(css),'light words: '+css);
  for(const d of ['-2px -2px','2px -2px','-2px 2px','2px 2px'])assert(css.includes(d+' #173e3c'),'dark outline at '+d+': '+css);}
 result.push('R114: 「ドラッグで あるく」の箱が薄い間も、字は濃いふちで読める PASS');
 // R81: the title captions break only at spaces, so 「ことばノートの」 is not cut into 「ことばノー」「トの」.
 {const css=(html.match(/\.caption\{[^}]*\}/)||[''])[0];assert(/word-break:keep-all/.test(css)&&/line-break:strict/.test(css),'captions keep words whole: '+css);
  const fn=(html.match(/function titleHint\(\)\{[^]*?\n/)||[''])[0];const lines=[...fn.matchAll(/'([^']*あそべるよ)'/g)].flatMap(m=>m[1].split('\\n'));assert(lines.length>=3&&lines.every(l=>/^\S+(　\S+)*$/.test(l)),'the hint lines have a space between their words, where they can wrap: '+lines.join(' / '));
  assert(lines.some(l=>l.includes('ことばノートの')),'「ことばノートの」 stays whole on one line');}
 result.push('R81: タイトルの案内が「ことばノー」「トの」のように言葉の途中で折り返さない PASS');
 // R113: the genre line on the title keeps a margin from the screen edges and wraps after ゲームづくりと, so RPG is not left alone on a line.
 {const css=(html.match(/\.title-copy \.genre-tag\{[^}]*\}/)||[''])[0];assert(/padding:0 32px/.test(css)&&/word-break:keep-all/.test(css),'the genre line keeps off the edges: '+css);
  assert(/<p class="genre-tag"[^>]*>遊びながらゲーム作りと<br>AIを学ぶRPG<\/p>/.test(html),'the genre line wraps after ゲーム作りと (R406: the static default is the adult line)');}
 // R527: the genre line sits on the houses behind the title, so it takes the caption's dark plate, sized to its letters and centred.
 {const css=(html.match(/#title-genre\{[^}]*\}/)||[''])[0];assert(/display:table/.test(css)&&/margin:-12px auto 0/.test(css)&&Number((css.match(/background:rgba\(16,30,36,([\d.]+)\)/)||[])[1])>=.9,'R527/R550: the genre line has a dark plate the houses do not show through: '+css);}
 {const m=html.match(/#stage:has\(#modal:not\(\[hidden\]\)\) #title-actions,#stage:has\(#modal:not\(\[hidden\]\)\) #title-hint\{visibility:hidden\}/);assert(m,'R551: the title buttons hide while a window (mode select) is open, so no band of 続きから peeks out under it');}
 result.push('R113: タイトルの「遊びながら …」の行が画面の端に着かず、ゲームづくりと の後で折り返す PASS');
 // R407: the settings and the end-screen menu open with an empty copy, and the empty <p> kept its margins, leaving a blank band under the heading. An empty copy is now hidden.
 {assert(/\.panel>#modal-copy:empty\{display:none\}/.test(html),'R407: an empty modal copy is hidden');assert(/function openSettings\(\)\{openModal\('設定',g\.mode==='adult'\?'今のモード：おとな':'いまの モード：こども'/.test(html),'R639: settings shows the mode in use as its copy, so no blank band either');assert(html.includes("openModal(menuLabel('メニュー','めにゅー'),'',"),'R407: the end-screen menu opens with an empty copy (hidden by the rule)');}
 result.push('R407: 設定と終わりの画面のメニューの窓で、見出しの下に空きが出ない PASS');
 // R82: when a summon is called, its ring and the squares of Naoslime and paint stay above the RYOSEI/HP card, so they never cross its text.
 {const m=html.match(/const SUMMON_Y=(\d+),SUMMON_RING_Y=(\d+),SUMMON_RING_RY=(\d+);/);assert(m,'summon positions are named');const [y,ringY,ringRy]=m.slice(1).map(Number);
  const card=Number((html.match(/\.hp-card\{[^}]*top:(\d+)px/)||[])[1]);assert(card>0,'the HP card has a top');
  assert(html.includes('ctx.ellipse(270,SUMMON_RING_Y,104*Math.min(1,t/400),SUMMON_RING_RY,'),'the ring uses the named position');assert(/rect\(225\+i\*30[^,]*,SUMMON_RING_Y-11\+Math\.sin\(i\)\*10\*k(-\(1-k\)\*\(\d+\+i%2\*\d+\))?,22,22/.test(html),'the squares use the named position (R799: they may only rise from there)');
  assert(y+4<card,'the summon stands above the card');assert(ringY+ringRy+3<card,'the ring (with its 5px line) ends above the card');assert(ringY-11+10+22<card,'the squares end above the card');assert(/rect\(222\+i\*24[^;]*,SUMMON_RING_Y-8\+Math\.sin\(i\+gameTime\/150\)\*8\*k,16,16/.test(html),'paint squares use the named position');assert(ringY-8+8+16<card,'paint squares end above the card');assert(!/rect\([^;]*,5[0-9]{2}\+Math\.sin\(i/.test(html.match(/if\(b\.cast\)\{[^\n]*/)[0]),'no summon squares are left at a fixed y over the card');
  assert(ringY-ringRy<y&&ringY+ringRy>y-30,'the ring sits under the summon’s feet');}
 result.push('R82: 呼び出した仲間の足元の輪と四角が「RYOSEI」「HP」の欄に重ならない PASS');
// R83: in the ヒカクマオウ fight the neon city's sign (bright bars) hung at the top of the field, right behind Sora's and the boss's lines, and showed through them.
 {const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');const pt=Number((sh.match(/PLAY_T = (\d+)/)||[])[1]);const off=Number((sh.match(/var NEON_SIGN_Y = PLAY_T \+ (\d+);/)||[])[1]);assert(pt>0&&off>0,'the neon sign has a named y');
  const neon=(sh.match(/theme === 'neon'\) \{\n[^]*?\n    \} else/)||[''])[0];assert(neon.includes('sy = NEON_SIGN_Y')&&!/PLAY_T \+ (40|100|120)/.test(neon),'the sign and its pole use the named y');
  // Lines start at PLAY_T+8, pushed down by a two-line word card (about 130px); a three-line line (113px) plus a two-line notice (74px) and their gaps follow.
  assert(off>8+130+113+6+74+6,'the sign hangs below a word card, a three-line line and a two-line notice');
  const plate=sh.match(/var INTRO_PLATE_T = (\d+), INTRO_PLATE_H = (\d+);/);assert(plate,'the entrance plate has a named place');assert(pt+off>Number(plate[1])+Number(plate[2]),'the sign hangs below the entrance plate');
  assert(pt+off+70<666,'the sign ends above the move hint');}
 result.push('R83: ヒカクマオウ戦の背景の看板が、上の台詞やお知らせの後ろに来ない PASS');
// R161: the sign at the hero's height had bright bars jumping each beat, which looked like the attack meter or a pickup.
 {const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');const neon=(sh.match(/theme === 'neon'\) \{\n[^]*?\n    \} else/)||[''])[0];assert(neon,'the neon block is found');
  assert(!/Math\.floor\(t \*/.test(neon),'the sign does not change with time');
  for(const a of neon.match(/hsla\([^)]*?,(0?\.\d+)\)'/g)||[])assert(Number(a.match(/,(0?\.\d+)\)'$/)[1])<=0.4,'the sign stays faint: '+a);}
 result.push('R161: ヒカクマオウ戦の背景の看板を薄くして中の棒を止め、こうげきの棒や拾う物に見えないようにした PASS');
// R181: the faint sign was an orange rounded box at the hero's height, the same shape and color as a number block with its digits gone.
 {const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');const neon=(sh.match(/theme === 'neon'\) \{\n[^]*?\n    \} else/)||[''])[0];
  assert(!/\brr\(/.test(neon),'the sign has square corners, unlike a number block');
  const hue=(neon.match(/var hue = ([^;]+);/)||[])[1];assert(hue,'the sign hue is found');
  for(let x=-900;x<=900;x+=7){const h=Function('x','return '+hue)(x);assert(h>=180&&h<=300,'the sign stays blue to purple: '+h+' at x='+x);}
  const w=neon.match(/fillRect\(x - (\d+), sy \+ \d+, (\d+), (\d+)\)/);assert(w&&Number(w[2])>=140&&Number(w[2])>Number(w[3])*2,'the sign is a wide board');}
 result.push('R181: ヒカクマオウ戦の背景の看板を青から紫の横長の板にして、すうじの箱に見えないようにした PASS');
// R182: the store clerk stood so low behind the register that only the top of the head showed over the counter.
// The clerk is drawn higher (raise) but keeps the old spot, so talking from the front of the counter still reaches the clerk.
 {const r=await runtime();r.tick();r.start();r.tick(1000);const objs=r.g.GAME_DATA.maps.store.objects,c=objs.find(o=>o.id==='clerk'),k=objs.find(o=>o.id==='register');
  assert(c.y<k.y,'the clerk is still drawn behind the counter');const top=c.y*48-(c.raise||0);
  assert(top-c.h*0.5<=k.y*48-k.h*0.55,'the clerk shows down to the waist over the counter top');
  assert(top-c.h>=48,'the clerk head stays on the floor area, under the wall');
  r.g.debugWarp('store',6.5,4.92);r.g.debugFace(3);r.tick(16);r.click('talk-btn');assert(r.g.dialogue,'talk from the front of the counter');
  assert(r.g.dialogue.lines.some(l=>l[0]==='コンビニの ひと'&&/プリンター/.test(l[1])),'the clerk request starts from the front of the counter: '+JSON.stringify(r.g.dialogue.lines));}
 result.push('R182: コンビニの店員がレジの後ろで頭しか見えなかったので、上半身が見える位置に立たせた PASS');
 // R88: after the ending the quest line in every map was 「とうの なかが しずかに なった。」, which told nothing to do next.
 // During the rooftop scene it stays as is; once the ending ran (and on a save from after it) the line points to the challenge.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();const ended=r.g.GAME_DATA.chapters[4].quests.ended;
  assert(ended&&ended.text.includes('チャレンジ')&&[...ended.text].length<=18,'chapter 4 has an ended line to the challenge');
  r.g.state.bosses.push('zero');r.tick(16);assert.equal(r.g.questStep,'cleared');assert.equal(r.els.get('quest').textContent,'塔の中が静かになった','rooftop scene (R318: adult mode reads in kanji)');
  const ev=r.g.GAME_DATA.events.zeroJoin;assert(ev.some(e=>e.flag===ended.flag)&&ev.findIndex(e=>e.flag===ended.flag)<ev.findIndex(e=>e.save),'the join event sets the flag before it saves');
  r.g.debugEvent([{flag:ended.flag}]);r.tick(16);assert.equal(r.g.questStep,'ended');assert.equal(r.els.get('quest').textContent,ended.adult,'R312: adult mode shows the kanji line');
  r.g.debugEvent([{save:'quiet'}]);r.tick(16);const sv=JSON.parse(r.saved.get('ryoseiworld-rpg-v5'));delete sv.flags[ended.flag];assert(sv.bosses.includes('zero'));
  const back=await runtime({saved:new Map([['ryoseiworld-rpg-v5',JSON.stringify(sv)]])});back.tick();back.click('continue-btn');while(back.g.dialogue)back.dialogue();back.tick(16);
  assert.equal(back.g.questStep,'ended','a save from after the ending (made before R88) shows the challenge line');}
 result.push('R88: 4章を終えた後の目的の文が、メニューのチャレンジへ案内する PASS');
 // R92: after a win the enemy stayed bright and bobbing under 「おとなしく なった！」; now it settles and fades to about half.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();r.tick(3000);while(r.g.dialogue)r.dialogue();
  r.g.debugStartBattle('vending','calm');r.tick(1500);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'battle','a vending battle');
  const enemyAlpha=()=>{r.imageLog.length=0;r.imageAlpha.length=0;r.tick(16);const art=r.g.GAME_DATA.enemies[r.g.battle.type].art||'enemies';const i=r.imageLog.findIndex(s=>String(s).includes(art));assert(i>=0,'the enemy is drawn: '+art+' '+r.imageLog.slice(0,8));return r.imageAlpha[i];};
  assert.equal(enemyAlpha(),1,'during the fight the enemy is solid');r.g.debugWin();assert(r.g.battle&&r.g.battle.over,'the battle shows its result');
  r.tick(1000);const a=enemyAlpha();assert(a<=0.5&&a>=0.3,'after the win the enemy fades: '+a);
  assert(/b\.wonAt=gameTime/.test(html)&&/seen=\(1-\.6\*calm\)\*\(1-hide\)/.test(html)&&/ctx\.globalAlpha=seen;sprite\([^;]*\);ctx\.globalAlpha=1;/.test(html),'the fade is put back to 1 right after the enemy');
  assert(/def\.animCols\?Math\.floor\(\(calm\?b\.wonAt:gameTime\)\/200\)%def\.animCols:def\.frame/.test(html),'bosses with animCols keep the frame they had at the win (they have no frame of their own)');}
 result.push('R92: 勝った後、敵がゆれを止めて少し沈み、うすくなる PASS');
 // R93: the card's first line read 「● HP　ソラ」 as if ソラ were part of the word (SPEC_V7 4.1: line 1 is the dot and the word).
 // The name now sits in its own tag at the right end of line 1, so the card keeps its two-line height over the enemy and the loop numbers.
 {const r=await runtime();r.tick();r.g.debugStartChapter(2);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugLearn('temperature'),'a word not met yet');r.tick(16);assert(!r.els.get('word-card').hidden,'the card shows');assert.equal(r.els.get('word-title').textContent,'● '+r.RYW.word('temperature'),'line 1 holds only the dot and the word');
  assert.equal(r.els.get('word-who').textContent,'ソラ','the speaker is in its own tag');assert.equal(r.els.get('word-copy').textContent,r.RYW.card('temperature'),'line 2 is the line alone');
  assert(/<span class="word-head"><span id="word-title" class="word-title"><\/span><span id="word-who" class="word-who"><\/span><\/span>/.test(html),'title and name share line 1');
  const head=(html.match(/\.word-card \.word-head\{([^}]*)\}/)||[])[1]||'';assert(/display:flex/.test(head)&&/space-between/.test(head),'the name is pushed to the right end');
  const who=(html.match(/\.word-card \.word-who\{([^}]*)\}/)||[])[1]||'';assert(who&&!/font-size/.test(who),'the name keeps the 24px card letters');
  // R300: a framed name looked like a button to tap; it is plain text now.
  assert(!/border/.test(who),'the name on the word card has no frame');
  // R498: the name was grey, unlike the gold speaker name in talk; it is gold like the talk name now.
  assert(/color:#f1cd7c/.test(who),'the name on the word card is gold like the speaker name');}
 result.push('R93: ことばの札の1行目で、ソラの名前をことばから離して右端の札に出す PASS');
 // R556: in a battle ソラ glows under the enemy with its own name tag, so the card's name (ソラ again) steps back there; on the field it stays.
 {const r=await runtime();r.tick();r.g.debugStartChapter(2);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugLearn('temperature'),'a word not met yet');r.tick(16);assert(!r.els.get('word-card').hidden,'the card shows on the field');
  assert.equal(r.els.get('word-who').style.visibility,'','on the field the card names its speaker');
  r.g.debugStartBattle('crow','tutorial',true);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'battle');
  assert(r.g.debugLearn('hp')||r.g.debugLearn('jikkou'),'a word to show in the battle');r.tick(16);
  assert(!r.els.get('word-card').hidden,'the card shows in the battle');assert(!r.g.battle.cast,'ソラ is drawn under the enemy');
  assert.equal(r.els.get('word-who').style.visibility,'hidden','in the battle the card does not write ソラ a second time');
  if(!r.g.state.summons.includes('nao'))r.g.state.summons.push('nao');r.g.command('cast','nao');r.tick(16);assert(r.g.battle.cast,'ナオスライム is called');assert.equal(r.els.get('word-who').style.visibility,'','while ソラ is away (a summon) the card names its speaker again');}
 result.push('R556: 戦いの中では、ことばの札の右のソラの名前を隠し、ソラの名前が2つ並ばない PASS');
 // R99: on とう2F the card no longer covers the stairs signs (うえへ / したへ) at the top of the floor: it moves to the bottom of the map band, clear of the hero.
 // In battle a quiz answer (おさらい) puts the card under the enemy name instead of over it.
 // R344: the card checks run in both modes (おとな draws 上へ / 下へ, a shorter plate); the battle quiz part runs once, in こども mode.
 for(const mode of ['kids','adult']){const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();const stairs=mode==='adult'?[A('うえへ'),A('したへ')]:['うえへ','したへ'];
  assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();r.g.debugWarp('tower2',5,10);r.tick(1300);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'tower2');
  const fresh=()=>Object.keys(r.RYW.words).find(id=>!r.g.debugWords().includes(id));
  assert(r.g.debugLearn(fresh()),'a new word');r.canvasCalls.length=0;r.tick(16);r.tick(16);const card=r.els.get('word-card');assert(!card.hidden,'the card shows on the field');
  // R136: the stairs signs now sit on the floor under their clouds, so a normal card keeps the top spot and the goal line stays readable.
  {const t0=parseFloat(card.style.top),h0=card.offsetHeight||96,cy0=r.g.camera.y,s0=r.canvasCalls.filter(c=>c[0]==='strokeText'&&stairs.includes(c[1]));
   assert(s0.length>=2,'both stairs signs drawn');assert.equal(t0,Math.max(190,r.g.hudTop),'a normal card keeps the top spot (R136)');assert.equal(r.els.get('quest').style.visibility,'','the goal line stays (R136)');
   for(const c of s0){const y=c[3]-cy0;assert(y+10<=t0||y-30>=t0+h0,c[1]+' sign at '+Math.round(y)+' is not under the card '+t0+'..'+(t0+h0));}
   // the sign is drawn after the hero, so the hero walking up to the pad never hides its letters.
   r.g.debugWarp('tower2',8.4,4.1);r.canvasCalls.length=0;r.tick(16);const at=r.canvasCalls.findIndex(c=>c[0]==='strokeText'&&c[1]===stairs[0]);
   assert(at>=0,'the '+stairs[0]+' sign is drawn with the hero under it');assert(r.canvasCalls.slice(at).every(c=>c[0]!=='drawImage'),'no sprite is drawn over the うえへ sign');r.g.debugWarp('tower2',5,10);r.tick(16);}
  // R108 still holds when the top spot does cover the signs: a tall card (two lines more) goes up over the goal line. R199: the pads moved down 0.9 tile onto the floor, so the tall card is 215 high to still reach their signs.
  card.offsetHeight=215;r.canvasCalls.length=0;r.tick(16);r.tick(16);
  const top=parseFloat(card.style.top),h=card.offsetHeight,cy=r.g.camera.y,signs=r.canvasCalls.filter(c=>c[0]==='strokeText'&&stairs.includes(c[1]));
  assert(signs.length>=2,'both stairs signs drawn');assert(top<Math.max(190,r.g.hudTop),'the card left the top spot over the stairs signs for the goal line above it (R108)');for(const c of signs){const y=c[3]-cy;assert(y+10<=top||y-30>=top+h,c[1]+' sign at '+Math.round(y)+' is not under the card '+top+'..'+(top+h));}
  assert(top+h<=960-130,'the card stays above the bottom buttons');const hy=r.g.state.y-cy;assert(hy<=top||hy-100>=top+h,'the card does not cover the hero');
  r.tick(16);assert.equal(parseFloat(card.style.top),top,'the card stays put between frames');
  // R108: the card goes up over the goal line (hidden meanwhile) rather than down over the floor, and the line comes back with the card gone.
  const minY=Math.min(...signs.map(c=>c[3]-cy))-30;assert(top+h<=minY,'the card sits above the stairs signs, not over the floor ('+top+'..'+(top+h)+' vs '+Math.round(minY)+')');
  const quest=r.els.get('quest');assert.equal(quest.style.visibility,'hidden','the goal line hides under the card');
  for(let i=0;i<40&&!card.hidden;i++)r.tick(500);assert(card.hidden,'the card goes away');card.offsetHeight=0;assert.equal(quest.style.visibility,'','the goal line is back');
  if(mode==='adult')continue;
  r.g.debugStartBattle('crow','r99-quiz');r.tick(300);for(let i=0;i<4;i++)r.g.debugLearn(fresh());r.tick(16);
  const bt=r.els.get('battle-top');bt.offsetTop=28;bt.offsetHeight=82;r.els.get('modal').querySelector=()=>({offsetTop:400});
  r.setRandom(()=>0);r.g.debugOpenNote();r.button('おさらい');r.els.get('modal-buttons').children[0].onclick();assert.equal(r.g.modal,'quiz-feedback');r.setRandom(Math.random);
  if(card.hidden)r.g.debugLearn(fresh());r.tick(16);assert(!card.hidden,'the card shows over the quiz answer');assert.equal(card.style.top,(28+82+8)+'px','the card sits under the enemy name, not over it');
  r.els.get('modal').querySelector=()=>({offsetTop:150});r.tick(16);assert.equal(card.style.top,'16px','a tall answer panel keeps the card at the top so the panel is not covered');}
 result.push('R99: ことばの札が とう2F の階段の札と、戦闘中のクイズの敵の名前を隠さない PASS');
 result.push('R108: とう2F でことばの札が床を隠さず、目標の帯の上に出て、その間は目標の字を隠す PASS');
 result.push('R136: とうの階段の札が雲の下の床に出て、ふつうのことばの札は上のままで目標の字を隠さない PASS');
 // R101: in battle the word card sat over the enemy's head (バグったじはんき lost its top). While the card shows, the enemy eases down between the card and the HP panel.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const fresh=()=>Object.keys(r.RYW.words).find(id=>!r.g.debugWords().includes(id));
  for(const type of ['vending','bugking']){
   r.g.debugStartBattle(type,'r101');r.tick(300);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'battle',type+' battle');
   const card=r.els.get('word-card'),def=r.g.GAME_DATA.enemies[type],art=def.art||'enemies';
   const enemy=()=>{r.canvasCalls.length=0;r.tick(16);const c=r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).includes(art)).at(-1);assert(c,type+' is drawn');return c;};
   if(!card.hidden)r.tick(3000);if(!card.hidden)card.hidden=true;let e=enemy();for(let i=0;i<40;i++)e=enemy();const freeBottom=e[3]+e[5];
   assert(Math.abs(freeBottom-385)<=8,type+' stands at its usual place without a card: '+freeBottom);
   assert(r.g.debugLearn(fresh()),'a new word');card.offsetTop=137;card.offsetHeight=90;r.tick(16);assert(!card.hidden,'the card shows in battle');
   for(let i=0;i<40;i++)e=enemy();const cardBottom=137+90;
   assert(e[3]>=cardBottom,type+' top '+Math.round(e[3])+' is below the card '+cardBottom);assert(e[3]+e[5]<=446,type+' stays above the ちらつき label (y=466) and the HP panel: '+Math.round(e[3]+e[5]));
   for(let i=0;i<8&&!card.hidden;i++)r.tick(3000);assert(card.hidden,'the card goes away by itself');for(let i=0;i<40;i++)e=enemy();assert(Math.abs(e[3]+e[5]-freeBottom)<=14,type+' goes back to its place in the same battle once the card is gone: '+Math.round(e[3]+e[5]));
   r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(3000);while(r.g.dialogue)r.dialogue();}
  assert(/let enemyEase=null;/.test(html)&&/enemyEase\.bot\+=\(bot-enemyEase\.bot\)\*k/.test(html),'the move is eased, not a jump');}
 result.push('R101: 戦闘でことばの札が出ている間、敵が札の下へ寄り、頭が札に隠れない PASS');
 // R137: the battle hero's feet sat 4px into the RYOSEI/HP card (top 488px). The hero now ends above the card, also while ちらつき shakes it.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  r.g.debugStartBattle('vending','r137');r.tick(300);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'battle','vending battle');
  let low=0;for(let i=0;i<60;i++){r.canvasCalls.length=0;r.tick(16);const c=r.canvasCalls.filter(c=>c[0]==='drawImage'&&/\/ryosei\//.test(String(c[1]))).at(-1);assert(c,'the hero is drawn in battle');low=Math.max(low,c[3]+c[5]);}
  assert(low<=482,'the hero ends above the HP card (top 488): '+Math.round(low));
  {const y=Number((html.match(/const HERO_BATTLE_Y=(\d+);/)||[])[1]);assert(y&&html.includes("sprite('ryosei',Math.floor(gameTime/180)%4,96+(g.status?Math.sin(gameTime/35)*4:0),HERO_BATTLE_Y+(g.status?Math.cos(gameTime/47)*2:0),112,140)"),'the battle hero stands on HERO_BATTLE_Y');
   assert(y+2<=484,'while ちらつき shakes the hero by 2px, it still ends above the HP card: '+(y+2));}
  r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();}
 result.push('R137: 戦闘の主人公の足が、RYOSEI と HP の欄の枠にかからない PASS');
 // R221: the hero had no shadow in battle while the enemy had one, so the hero floated over the RYOSEI/HP card. A shadow sits under the wheels, above the card (top 488).
 {const y=Number((html.match(/const HERO_BATTLE_Y=(\d+);/)||[])[1]);assert(html.includes("ellipse(96,HERO_BATTLE_Y,46,10,HERO_SHADOW);sprite('ryosei'"),'the battle hero has a shadow under the wheels');
  assert(y+10<=486,'the hero shadow ends above the HP card (top 488): '+(y+10));assert(/const HERO_SHADOW='#[0-9a-f]{6}[0-9a-f]{2}';/.test(html),'the hero shadow is see-through');}
 result.push('R221: 戦闘の主人公の足元に影があり、HP の欄にかからない PASS');
 // R618: the shadow ended 2px above the card, so on a phone the feet looked pressed onto its frame. It now leaves at least 12px.
 {const y=Number((html.match(/const HERO_BATTLE_Y=(\d+);/)||[])[1]);assert(y>0&&y+10<=488-12,'the hero shadow leaves 12px above the HP card (top 488): '+(y+10));}
 result.push('R618: 戦闘の主人公の影と HP の欄の間に12px以上のすき間がある PASS');
 // R620: 「タップ ▾」 showed while the prologue line was still typing, so the line looked cut off. It now waits for the line to finish.
 {assert(/\.dialogue\.typing \.next\{visibility:hidden\}/.test(html),'the hint hides (keeping its place) while the dialogue is typing');
  const st=(html.match(/function startTypewriter\([^)]*\) \{[\s\S]*?\n  \}/)||[''])[0];assert(/typingMark\(true\)/.test(st),'starting a line marks the box as typing: '+st);
  assert((html.match(/typewriter\.done = true; typingMark\(false\);/g)||[]).length===2,'both the natural end and the skip show the hint again');
  const tm=(html.match(/function typingMark\([^)]*\) \{[\s\S]*?\n  \}/)||[''])[0];assert(/'dialogue-text'/.test(tm),'only the dialogue box is marked, not other typed text: '+tm);}
 result.push('R620: 会話の「タップ ▾」は文が出きってから出る PASS');
 // R622: after the vending machine win the dialogue box was caught with no letter in it (mobile-49), because a line opened empty for one typing step.
 {const st=(html.match(/function startTypewriter\([^)]*\) \{[\s\S]*?\n  \}/)||[''])[0];assert(/typewriter\.idx = Math\.min\(1, typewriter\.text\.length\);/.test(st)&&/el\.textContent = typewriter\.text\.slice\(0, typewriter\.idx\);/.test(st),'a new line shows its first letter at once: '+st);
  const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  r.g.debugStartBattle('vending','r622');r.tick(300);while(r.g.dialogue)r.dialogue();r.g.debugWin();let seen=false;for(let i=0;i<300&&!seen;i++){r.tick(16);if(!r.els.get('dialogue').hidden){seen=true;assert(r.els.get('dialogue-text').textContent.length>0,'the win line is not an empty box when the dialogue opens');}}
  assert(seen,'the win line opens the dialogue');while(r.g.dialogue)r.dialogue();}
 result.push('R622: 会話の窓が文字の無い空の箱で開かない PASS');
 // R233: Sora's light by the enemy (glow radius twice 22) ran under the RYOSEI/HP card (top 488), so the card's frame cut it off.
 {const m=html.match(/const SORA_BATTLE_X=(\d+),SORA_BATTLE_Y=(\d+);/)||[],x=Number(m[1]),y=Number(m[2]);assert(y&&html.includes('drawSora(SORA_BATTLE_X,SORA_BATTLE_Y,22)'),'Sora in battle is drawn at SORA_BATTLE_Y');
  assert(y+44<=486,'the glow of Sora ends above the HP card (top 488): '+(y+44));
  assert(x-44>=410&&x+44<=540,'the glow of Sora stays right of a big boss (to x 407) and on screen: '+(x-44)+'..'+(x+44));}
 result.push('R233: 戦闘のソラの光が、RYOSEI と HP の欄で切れない PASS');
 // R512: the partner name under the battle Sora ended about 10px over the HP card's top line (488) and read as sitting on the frame.
 {const y=Number((html.match(/SORA_BATTLE_Y=(\d+)/)||[])[1]),m=html.match(/function soraTag\(n\)\{[^]*?y=SORA_BATTLE_Y\+(\d+);/),base=y+Number(m&&m[1]);
  assert(base+6+24<=488,'the partner name (baseline '+base+', 6px under it) keeps a 24px gap above the HP card (top 488)');}
 result.push('R512: 戦闘のソラの名前と HP の欄の上の線の間に、24px 以上の間がある PASS');
 // R234: the battle hero looked about half the size of the vending machine. It is drawn taller now, still inside the left edge and above the HP card.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  for(const type of Object.entries(r.g.GAME_DATA.enemies).filter(([,e])=>!e.boss).map(([k])=>k)){r.g.debugStartBattle(type,'r233');r.tick(300);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'battle',type+' battle');
   r.canvasCalls.length=0;r.tick(16);const imgs=r.canvasCalls.filter(c=>c[0]==='drawImage');const hero=imgs.filter(c=>/\/ryosei\//.test(String(c[1]))).at(-1),enemy=imgs[0];
   assert(hero&&enemy&&enemy!==hero,type+': the hero and the enemy are drawn');
   assert(hero[5]>=130,type+': the hero is drawn at least 130px tall: '+Math.round(hero[5]));
   assert(hero[3]+hero[5]<=482,type+': the hero still ends above the HP card (top 488): '+Math.round(hero[3]+hero[5]));
   assert(hero[2]>=24,type+': the hero stays inside the left edge: '+Math.round(hero[2]));
   r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();}}
 result.push('R234: 戦闘の主人公が前より大きく、左はしと HP の欄の中に収まる PASS');
 // R222: in ミナモ's boss fight the riverside rail was drawn after the hero, so its posts covered the hero's feet and board. The rail now goes behind the hero.
 {const sh=scripts.find(s=>s.file==='v5/js/shooter.js').code;const front=sh.slice(sh.indexOf('function drawThemeFront('),sh.indexOf('function drawThemeFront(')+2000);
  assert(/function drawThemeRail\(ctx, S, w\) \{\s*if \(S\.theme !== 'minamo'\) return;/.test(sh),'the ミナモ rail has its own layer');
  const rail=sh.indexOf('drawThemeRail(ctx, S, w);'),hero=sh.indexOf('drawPlayer(ctx, S, w);');assert(rail>0&&hero>0&&rail<hero,'the rail is drawn before the hero');
  assert(!/theme === 'minamo'\)[^}]*fillRect/.test(front),'the front layer draws no ミナモ rail over the hero');}
 result.push('R222: ミナモのボス戦で、川の柵が主人公の足とキックボードの上に描かれない PASS');
 // R223: in ミナモ's boss fight the street lamp's pole ran from the lamp down through the river to the rail. It now stops on the bank top.
 {const sh=scripts.find(s=>s.file==='v5/js/shooter.js').code;const bank=Number((sh.match(/var MINAMO_BANK_Y = (\d+);/)||[])[1]);
  assert(bank>=420&&bank<=460,'the bank top sits where the stone bank of bg_minamo starts: '+bank);
  const back=sh.slice(sh.indexOf("} else if (theme === 'minamo') {",sh.indexOf('function drawThemeBack(')),sh.indexOf("} else if (theme === 'neon') {",sh.indexOf('function drawThemeBack(')));
  assert(back.includes('ctx.fillRect(x - 5, PLAY_T + 150, 10, MINAMO_BANK_Y - PLAY_T - 150);'),'the lamp pole ends on the bank top');
  assert(!/PLAY_B - PLAY_T - 150/.test(back),'the lamp pole no longer reaches the bottom of the play area');}
 result.push('R223: ミナモのボス戦で、街灯の柱が川の中まで立たない PASS');
 // R229: in BUG KING's boss fight the town poles ran from the wires down over the guardrail and the stone wall to the road. They now stop at the guardrail top.
 {const sh=scripts.find(s=>s.file==='v5/js/shooter.js').code;const rail=Number((sh.match(/var TOWN_RAIL_Y = (\d+);/)||[])[1]);
  assert(rail>=630&&rail<=670,'the rail top sits where the guardrail of bg_town is: '+rail);
  const back=sh.slice(sh.indexOf("if (theme === 'town') {",sh.indexOf('function drawThemeBack(')),sh.indexOf("} else if (theme === 'minamo') {",sh.indexOf('function drawThemeBack(')));
  assert(back.includes('ctx.fillRect(x - 6, top, 12, TOWN_RAIL_Y - top);'),'the town pole ends at the guardrail top');
  assert(!/PLAY_B - top/.test(back),'the town pole no longer reaches the bottom of the play area');}
 result.push('R229: BUG KING 戦で、町の電柱がガードレールと石垣の前まで立たない PASS');
 // R224: the bicycle and car frames end far above the bottom of their cells, so they floated over their shadows. sprite() draws them lower by the extra empty rows.
 {assert(html.includes('const SPRITE_FOOT_PAD={props:{8:48,9:42},hero_ride:{8:52,9:52,10:52,11:52},tower:{11:64}};'),'the bicycle, the car, the right-facing ride frames and the floppy pile (R739) have a foot pad');
  assert(html.includes('y+=(SPRITE_FOOT_PAD[kind]?.[index]||0)*f.h/248*s;'),'sprite() lowers a padded frame onto its foot');
  assert(html.includes('y:o.y*TILE-d.h+d.h*band.top+pad,'),'the collider moves down with the drawn frame');
  const r=await runtime();r.tick();r.g.debugStartChapter(1);r.tick(300);while(r.g.dialogue)r.dialogue();
  const bike=r.g.GAME_DATA.maps.town.objects.find(o=>o.id==='bike');assert(bike&&bike.frame===8,'the town has the bicycle (props 8)');}
 result.push('R224: 町の自転車と車が、影より上に浮かない PASS');
 // R138: the tower's way out was only a ↓ plate while the pads read うえへ / したへ. It now reads そとへ under the plate, inside the floor, and other rooms keep the plain ↓.
 {const r=await runtime();r.tick();r.g.debugStartChapter(4);r.tick(300);while(r.g.dialogue)r.dialogue();r.g.debugWarp('tower1');r.tick(300);while(r.g.dialogue)r.dialogue();
  const p=r.g.GAME_DATA.maps.tower1.portals[0];assert.equal(p.sign,'そとへ');r.canvasCalls.length=0;r.tick(16);
  const arrow=r.canvasCalls.filter(c=>c[0]==='fillText'&&c[1]==='↓').at(-1),words=r.canvasCalls.filter(c=>c[0]==='fillText'&&c[1]===A('そとへ')).at(-1);
  assert(arrow&&words,'the ↓ plate and its words are drawn');
  // R287: the ↓ and そとへ were two plates, one under the other. They now share one plate, the words right of the arrow on the same row.
  assert(Math.abs(words[3]-arrow[3])<=2,'the words sit on the arrow row: '+words[3]+' / '+arrow[3]);assert(words[2]-signHalfOf(A('そとへ'))>=arrow[2]+14,'the words start right of the arrow: '+words[2]+' / '+arrow[2]);
  assert.equal(arrow[2],p.x*48,'the ↓ stays over the exit, where the hero steps out');
  const plateW=[...A(p.sign)].length*24+58;assert(arrow[2]-14>=p.x*48-26&&words[2]+signHalfOf(A('そとへ'))<=p.x*48-26+plateW&&p.x*48-26+plateW<=r.g.GAME_DATA.maps.tower1.w*48,'the arrow and the words fit on the one plate, inside the floor');
  assert(!r.canvasCalls.some(c=>c[0]==='strokeText'&&c[1]===A('そとへ')),'no second dark plate with outlined words under the ↓');
  assert(words[3]+9<=r.g.GAME_DATA.maps.tower1.h*48,'the words stay inside the floor: '+words[3]);
  // R226: the own room's exit is the stairs picture, so the plain-↓ check uses the shop (an exit without stairs).
  r.g.debugWarp('store');r.tick(300);while(r.g.dialogue)r.dialogue();r.canvasCalls.length=0;r.tick(16);
  // R296: a bare ↓ in the shops and houses did not read as the way out, so they now carry the same one 「↓ そとへ」 plate as the tower.
  const sa=r.canvasCalls.filter(c=>c[0]==='fillText'&&c[1]==='↓').at(-1),sw=r.canvasCalls.filter(c=>c[0]==='fillText'&&c[1]===A('そとへ')).at(-1);
  assert(sa&&sw&&Math.abs(sw[3]-sa[3])<=2,'a room exit shows ↓ and そとへ on one row');
  assert(!r.canvasCalls.some(c=>c[0]==='strokeText'&&c[1]===A('そとへ')),'the room exit has no second outlined そとへ plate');}
 result.push('R138: とう1Fと部屋の出口の ↓ と「そとへ」が1枚の札に並ぶ PASS');
 // R139: 「バグったじはんきは おとなしく なった！」 wrapped before なった！ in the battle log. A long name now breaks after は; a short one stays on one row.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  r.g.state.mode='kids';r.RYW.setMode('kids'); // R348: keep this check on the long kana name (kids mode); the adult name is checked under R348
  r.g.debugStartBattle('vending','r139');r.tick(300);while(r.g.dialogue)r.dialogue();r.g.debugWin();r.tick(300);
  const log=r.g.battle?.log||r.els.get('battle-log').textContent,name=r.g.GAME_DATA.enemies.vending.name;
  assert(log.startsWith(name+'は\nおとなしく なった！\n'),log);for(const row of log.split('\n'))assert([...row].length<=18,'row fits: '+row);
  r.tick(2100);while(r.g.dialogue)r.dialogue();}
 assert(/return wide>room\?name\+'は\\n'\+calmText\(\)\.slice\(g\.mode==='adult'\?1:2\):text;/.test(html),'a short name keeps the line on one row'); // R349: the win words come from calmText (kids: は おとなしく なった！)
 // R310: 「BUG KINGは おとなしく なった！」「BUG KINGが あらわれた！」 had no gap after the Latin name, while the boss fight writes 「BUG KING は」. A Latin name now gets a space before は / が; a kana name does not.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const name=r.g.GAME_DATA.enemies.bugking.name;assert(/[A-Za-z]$/.test(name),'the case this check is for: '+name);
  r.g.debugStartBattle('bugking','r310');r.tick(300);const met=r.els.get('battle-log').textContent;assert(met.includes(name+' が あらわれた！'),met);
  while(r.g.dialogue)r.dialogue();r.g.debugWin();r.tick(300);const log=r.g.battle?.log||r.els.get('battle-log').textContent;
  assert(log.startsWith(name+' は'),log);assert(!log.includes(name+'は'),log);
  r.g.debugStartBattle('vending','r310b');r.tick(300);const v=r.g.GAME_DATA.enemies.vending.name,vm=r.els.get('battle-log').textContent;assert(!vm.includes(v+' が'),'a kana name keeps no gap: '+vm);}
 result.push('R310: 英字の名前（BUG KING）と「は」「が」の間を空けた PASS');
 // R463: only the cleared goals of chapters 2-4 ended with 「。」 (町に声が戻った。), unlike every other goal line.
 {const r=await runtime();r.tick();const C=r.g.GAME_DATA.chapters;let n=0;
  for(const [id,ch] of Object.entries(C))for(const [step,q] of Object.entries(ch.quests||{}))for(const t of [q.text,q.adult].filter(Boolean)){n++;assert(!/[。.]$/.test(t),'ch'+id+' '+step+': '+t);}
  assert(n>=40,'goal lines checked: '+n);
}
 result.push('R463: 目標の帯の文を、章の終わりの行も「。」なしにそろえた PASS');
 // R348: battle messages were kanji in adult mode (現れた・経験値) but the foe's name stayed kana (バグったじはんき). Adult now shows adultName; kids keeps name.
 {const E=r=>r.g.GAME_DATA.enemies;
  for(const mode of ['adult','kids']){const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
   r.g.state.mode=mode;r.RYW.setMode(mode);const adult=mode==='adult',want=adult?'バグった自販機':'バグったじはんき';
   r.g.debugStartBattle('vending','r348'+mode);r.tick(300);assert.equal(r.els.get('enemy-name').textContent,want,'R348 name box '+mode);
   const met=r.els.get('battle-log').textContent;assert(met.startsWith(want+(adult?'が現れた！':'が あらわれた！')),met);
   while(r.g.dialogue)r.dialogue();r.g.debugWin();r.tick(300);const log=r.g.battle?.log||r.els.get('battle-log').textContent;
   assert(log.startsWith(want+'は'),log);for(const row of log.split('\n'))assert([...row].reduce((n,c)=>n+(c===' '?.3:c.charCodeAt(0)<127?.55:1),0)<=18,'row fits (same width rule as wonLine): '+row);
   r.tick(2100);while(r.g.dialogue)r.dialogue();
   if(adult){for(const k of ['popup','spam','cable','infload','vacuum','virusball','infload2'])if(E(r)[k])assert(E(r)[k].adultName&&E(r)[k].adultName!==E(r)[k].name,'R348 adultName '+k);}}}
 result.push('R348: おとなモードの戦闘で、敵の名前を「バグった自販機」「暴走掃除機」など漢字まじりにした PASS');
 // R349: the foe's move line (まっすぐ とつげきした！), the owl's next-move hint and the win line stayed kana in adult mode. Adult now reads adultActions / adultHints and 「はおとなしくなった！」; kids keep the kana.
 {const kana=/とつげき|すいこんだ|おくってきた|はねた|ふやした|まちがえた|とばした|もどった|ふるえた/;
  for(const mode of ['adult','kids']){const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
   const adult=mode==='adult',E=r.g.GAME_DATA.enemies,st=r.g.state;
   for(const k of Object.keys(E)){const d=E[k];if(d.boss)continue;assert(d.adultActions&&d.adultActions.length===d.actions.length,'R349 adultActions '+k);assert(d.adultHints&&d.adultHints.length===d.hints.length,'R349 adultHints '+k);
    if(adult)for(const a of [...d.adultActions,...d.adultHints])assert(!kana.test(a)&&!/[ぁ-ん] [ぁ-ん]/.test(a),'R349 adult text has no kana spacing '+k+': '+a);}
   for(const k of ['vacuum','spam']){r.g.debugStartBattle(k,'r349'+mode+k);r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);Object.assign(r.g.battle.enemy,{hp:999,maxHp:999,displayHp:999});st.hero.hp=st.hero.maxHp=999;
    r.cmd('attack');r.tick(3000);const l=r.g.battle.log,want=(adult?E[k].adultActions:E[k].actions)[0];assert(l.includes(want),mode+' '+k+' move line: '+l);r.g.state.battle=null;}
   st.summons=[...new Set([...(st.summons||[]),'owl'])];st.battery=100;r.g.debugStartBattle('spam','r349owl'+mode);r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);Object.assign(r.g.battle.enemy,{hp:999,maxHp:999,displayHp:999});
   r.cmd('summon');r.button('サーチフクロウ');r.tick(1000);const ol=r.g.battle.log,hs=adult?E.spam.adultHints:E.spam.hints;assert(hs.some(h=>ol.includes(h)),mode+' owl hint: '+ol);r.tick(3000);r.g.state.battle=null;
   r.g.debugStartBattle('crow','r349win'+mode);r.tick(1500);while(r.g.dialogue)r.dialogue();r.g.debugWin();r.tick(300);const wl=r.g.battle?.log||r.els.get('battle-log').textContent;
   assert(wl.startsWith(E.crow.name+(adult?'はおとなしくなった！':'は おとなしく なった！')),mode+' win line: '+wl);r.tick(2100);while(r.g.dialogue)r.dialogue();}}
 result.push('R349: おとなモードの戦闘で、敵の行動の文・フクロウの次の動き・勝った時の文を漢字まじりにし、こどもモードは かなのまま PASS');
 // R350: the chapter card said 「2しょう / ミナモちょう へ / つづく」 and its button 「つぎの しょうへ」 in adult mode, while the title already reads 「続きは 第3章」.
 // Adult now reads 第2章 / 続く / 次の章へ (and the next chapter's titleAdult, e.g. ノイズの塔); the finale cards read 直った町 / 次へ and the epilogue button 送る. Kids keep the kana.
 {const wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
 for(const mode of ['adult','kids']){const adult=mode==='adult';
  for(const [from,head] of [[1,adult?'第2章\nミナモちょうへ\n続く':'2しょう\nミナモちょう へ\nつづく'],[2,adult?'第3章\nネオンシティへ\n続く':'3しょう\nネオンシティ へ\nつづく'],[3,adult?'第4章\nノイズの塔へ\n続く':'4しょう\nノイズのとう へ\nつづく']]){
   const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugStartChapter(from);r.tick(100);r.g.state.mode=mode;
   r.g.debugEvent([{chapterClear:true}]);assert.equal(r.g.screen,'ending',mode+' chapter card');
   assert.equal(r.els.get('ending-heading').textContent,head,mode+' R350 heading');assert.equal(r.els.get('ending-title').textContent,adult?'次の章へ':'つぎの しょうへ',mode+' R350 button');
   for(const row of head.split('\n'))assert(wide(row)<=12.5,'R350 heading row fits '+row);}
  const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.state.mode=mode;r.g.debugEvent([{finale:{towns:[{heading:'A',bg:'bg_town',copy:'x'}]}}]);
  assert.equal(r.els.get('ending-eyebrow').textContent,adult?'直った町':'なおった まち');assert.equal(r.els.get('ending-title').textContent,adult?'次へ':'つぎへ');
  r.click('ending-title');assert.equal(r.g.screen,'epilogue');assert.equal(r.els.get('epilogue-send').textContent,adult?'送る':'おくる',mode+' R350 send button');}}
 // R411: the shop heading follows the mode: adult 「コンビニ・夜の川」, kids keep 「コンビニ・よるの かわ」.
 for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugStartChapter(1);r.tick(100);r.g.state.mode=mode;
  r.g.debugWarp('store',5,5.6);r.g.debugFace(3);r.tick(16);r.click('talk-btn');assert(r.g.dialogue,mode+' R411 register talk');while(r.g.dialogue)r.dialogue();assert.equal(r.g.modal,'shop',mode+' R411 shop opens');
  assert.equal(r.els.get('modal-title').textContent,adult?'コンビニ・夜の川':'コンビニ・よるの かわ',mode+' R411 shop heading');}
 result.push('R411: おとなモードの店の窓の見出しを「コンビニ・夜の川」にした（こどもは「コンビニ・よるの かわ」のまま） PASS');
 // R412: the きずな hint names what a weapon reward is: adult 「次は♥3で新しい武器」, kids 「つぎ ♥3で あたらしい ぶき」. The old 「武器の力」 is gone.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  r.g.debugBond('mother',3);r.tick(300);r.click('menu-btn');r.button('きずな');let c=r.els.get('modal-copy').textContent;
  assert(c.includes(adult?'次は♥5で新しい武器':'つぎ ♥5で あたらしい ぶき'),mode+' R412 bond hint '+c);assert(!c.includes('武器の力')&&!c.includes('ぶきの ちから'),mode+' R412 old hint gone '+c);r.button(adult?'戻る':'もどる');r.button(adult?'戻る':'もどる');
  // onigiri is also the ♥3 reward of minamo's grandpa: once owned, the mother's ♥5 hint must not promise a new weapon (bondRewards gives only the money then).
  r.g.state.weapons.push('onigiri');r.tick(300);r.click('menu-btn');r.button('きずな');c=r.els.get('modal-copy').textContent;
  assert(c.includes(adult?'次は♥5でお小遣い':'つぎ ♥5で おこづかい'),mode+' R412 owned weapon falls back to money '+c);}
 result.push('R412: きずなの画面の次のごほうびを「武器の力」から「新しい武器」にした PASS');
 // R936: the sister is younger than the hero, so she gives へそくり, not お小遣い, in the hint and the reward line. The mother keeps お小遣い.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  r.g.debugBond('mother',1);r.g.debugBond('sister',1);r.tick(300);r.click('menu-btn');r.button('きずな');let c=r.els.get('modal-copy').textContent;
  assert(c.includes(adult?'次は♥2でへそくり':'つぎ ♥2で へそくり'),mode+' R936 sister hint '+c);assert(c.includes(adult?'次は♥2でお小遣い':'つぎ ♥2で おこづかい'),mode+' R936 mother keeps お小遣い '+c);r.button(adult?'戻る':'もどる');r.button(adult?'戻る':'もどる');
  r.g.debugBond('sister',0);const all=[];r.g.debugEvent([{bond:'sister',n:2}]);while(r.g.dialogue){all.push(...r.g.dialogue.lines.map(l=>l[1]));r.click('dialogue');}
  const text=all.join('\n');assert(text.includes(adult?'へそくりを\n50円もらった。':'へそくりを\n50えん もらった。'),mode+' R936 sister reward line '+text);assert(!text.includes('お小遣い')&&!text.includes('おこづかい'),mode+' R936 no pocket money from the sister '+text);}
 result.push('R936: 妹のきずなのごほうびのお金を「お小遣い」から「へそくり」にした（12歳の主人公が年下の妹からお小遣いをもらう形だった） PASS');
 result.push('R410: おとなモードの章クリアの札は「ネオンシティへ」のように、名前と「へ」の間を空けない PASS');
 result.push('R350: おとなモードの章クリアの札を「第2章」「続く」「次の章へ」にし、町のカードは「直った町」「次へ」、エピローグのボタンは「送る」にした。こどもモードは かなのまま PASS');
 // R376: the hearts of the きずな list started where each name ended; one-row names are now padded so the hearts start in one column (ASCII counts half).
 {const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
 for(const mode of ['adult','kids']){const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  for(const id of ['mother','sister','repair','kid','clerk'])r.g.debugBond(id,2);while(r.g.dialogue)r.dialogue();r.tick(300);
  r.click('menu-btn');r.tick(400);r.button('きずな');const rows=r.els.get('modal-copy').textContent.split('\n').filter(l=>/^〔/.test(l)&&/[♥♡]/.test(l));
  assert(rows.length>=3,mode+' R376 rows '+rows.join('|'));const starts=new Set(rows.map(l=>wide(l.slice(0,l.search(/[♥♡]/)))));
  assert.equal(starts.size,1,mode+' R376 hearts in one column: '+rows.join('|'));for(const l of rows)assert([...l].length<=17,'R376 row fits '+l);}}
 result.push('R376: きずなの一覧で、名前の長さがちがってもハートが同じ列から始まる PASS');
 // R351: the first battle's log opened with 「グリッチカラスが まどから きた！」 in adult mode while its next row (「呼び出す」で ナオスライムを呼ぼう。) was kanji.
 // Adult now reads 「グリッチカラスが窓から来た！」; kids keep the kana. Each row still fits the 16-wide tutorial log.
 {const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
 for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);
  assert(r.g.battle&&r.g.battle.tutorial,mode+' R351 tutorial battle');const rows=r.g.battle.log.split('\n');
  assert.equal(rows[0],adult?'グリッチカラスが窓から来た！':'グリッチカラスが まどから きた！',mode+' R351 first row');
  for(const row of rows)assert(wide(row)<=16,'R351 row fits '+row);}}
 result.push('R351: おとなモードの最初の戦闘のお知らせを「グリッチカラスが窓から来た！」にし、こどもモードは かなのまま PASS');
 // R352: the bond lines 「おかあさんとの きずなが ふかまった！」「守護霊が ちからを かしてくれた！」「おこづかいを 100えん もらった。」 were kana in adult mode,
 // while the 武器 menu already said 「きずなが深まると増える。」. Adult now reads 深まった・力を貸してくれた・お小遣い・100円; kids keep the kana. きずな stays a kana word (SPEC_V7 9).
 {const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
 for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const all=[];r.g.debugEvent([{bond:'mother',n:3}]);while(r.g.dialogue){all.push(...r.g.dialogue.lines.map(l=>l[1]));r.click('dialogue');}const text=all.join('\n');
  // R372: the adult name is お母さん (adultName).
  const want=adult?['お母さんとの\nきずなが深まった！','お母さんの守護霊が\n力を貸してくれた！\n〔ifバリア〕','お小遣いを\n100円もらった。']:['おかあさんとの\nきずなが ふかまった！','おかあさんの 守護霊が\nちからを かしてくれた！\n〔if バリア〕','おこづかいを\n100えん もらった。'];
  for(const w of want)assert(text.includes(w),mode+' R352 '+w+' in '+text);
  if(adult)assert(!/ふかまった|ちからを かして|えん もらった|おこづかい/.test(text),'R352 adult has no kana bond line '+text);else assert(!/深まった|力を貸して|円もらった|お小遣い/.test(text),'R352 kids keep kana '+text);
  for(const row of text.split('\n'))assert(wide(row)<=12,'R352 row fits '+row);
  {const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();const id=Object.keys(r.g.GAME_DATA.bonds).find(k=>Object.values(r.g.GAME_DATA.bonds[k].rewards||{}).some(x=>x.weapon==='rapid'));
   if(id){const all=[];r.g.debugEvent([{bond:id,n:5}]);while(r.g.dialogue){all.push(...r.g.dialogue.lines.map(l=>l[1]));r.click('dialogue');}const cd=all.find(l=>/→/.test(l));assert(cd,mode+' R352 rapid cooldown line '+all.join('|'));assert(adult?/秒$/.test(cd)&&!/びょう/.test(cd):/ びょう$/.test(cd),mode+' R352 cooldown '+cd);}}}}
 result.push('R352: おとなモードのきずなのお知らせを「きずなが深まった！」「守護霊が力を貸してくれた！」「お小遣いを100円もらった。」にし、こどもモードは かなのまま PASS');
 // R353: the gift refusals 「もう あげた」「いまは いらない みたい」「もう いちばんの なかよし」「もっていない」 stayed kana in adult mode after R352 made the bond lines kanji.
 // Adult now reads もうあげた・今はいらないみたい・もう一番の仲良し・持っていない; kids keep the kana, and every row still fits 12 full-width characters.
 {const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
 for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const st=r.g.state,lines=ev=>{const all=[];r.g.debugEvent(ev);while(r.g.dialogue){all.push(...r.g.dialogue.lines.map(l=>l[1]));r.click('dialogue');}return all.join('\n');};
  st.items.rice=2;st.items.drink=0;lines([{gift:'rice',to:'mother'}]);
  const got={again:lines([{gift:'rice',to:'mother'}]),dislike:lines([{gift:'drink',to:'mother'}]),none:lines([{gift:'drink',to:'sister'}])};
  r.g.debugBond('kid',5);st.items.rice=1;got.full=lines([{gift:'rice',to:'kid'}]);
  const want=adult?{again:'おにぎりは\nもうあげた。',dislike:'お母さんは\n今はいらないみたい。',none:'エナジードリンクを\n持っていない。',full:'とは\nもう一番の仲良し。'}:{again:'おにぎりは\nもう あげた。',dislike:'おかあさんは\nいまは いらない みたい。',none:'エナジードリンクを\nもっていない。',full:'とは\nもう いちばんの なかよし。'};
  for(const k of Object.keys(want)){assert(got[k].includes(want[k]),mode+' R353 '+k+' '+got[k]);if(adult)for(const row of got[k].split('\n'))assert(wide(row)<=12,'R353 row fits '+row);}
  const text=Object.values(got).join('\n');if(adult)assert(!/もう あげた|いらない みたい|いちばんの なかよし|もっていない/.test(text),'R353 adult has no kana gift line '+text);else assert(!/今は|一番の仲良し|持っていない/.test(text),'R353 kids keep kana '+text);}}
 result.push('R353: おとなモードの贈り物のお知らせを「もうあげた。」「今はいらないみたい。」「もう一番の仲良し。」「持っていない。」にし、こどもモードは かなのまま PASS');
 // R354: the gift question 「おにぎりを あげる？」 kept the kids' space in adult mode, right before R353's 「もうあげた。」. A choice step may carry adult:'…',
 // which adult mode asks instead; ch1 and ch2 gifts use it, kids keep the spaced kana, and a choice without adult reads the same in both modes.
 {const findAll=(x,out=[])=>{if(!x||typeof x!=='object')return out;if(typeof x.choice==='string'&&/^.+を あげる？$/.test(x.choice)&&!out.includes(x))out.push(x);for(const v of Object.values(x))findAll(v,out);return out;};
 for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const steps=findAll(r.g.GAME_DATA.events),to=steps.map(x=>x.options[0].then?.[0]?.to);assert(steps.length>=7&&to.includes('mother')&&to.includes('minamo_grandpa'),'R354 ch1 and ch2 gift choices '+to);
  for(const step of steps){const label=step.choice.replace(/を あげる？$/,'');assert.equal(step.adult,label+'をあげる？','R354 adult text '+label);
   r.g.debugEvent([step]);r.tick(100);assert.equal(r.g.modal,'event','R354 choice opens');const copy=r.els.get('modal-copy').textContent;assert.equal(copy,adult?label+'をあげる？':label+'を あげる？',mode+' R354 '+copy);r.button('やめておく');r.tick(100);while(r.g.dialogue)r.dialogue();}
  r.g.debugEvent([{choice:'どうする？',options:[{text:'はい'},{text:'いいえ'}]}]);r.tick(100);assert.equal(r.els.get('modal-copy').textContent,'どうする？',mode+' R354 plain choice');r.button('いいえ');r.tick(100);}
 }
 result.push('R354: おとなモードの贈り物の確認を「おにぎりをあげる？」にし、こどもモードは「おにぎりを あげる？」のまま PASS');
 // R373: the IT-like event choices (the kid's save and Wi-Fi, the clerk's printer) asked and answered in spaced kana in adult mode too. Their options may carry
 // adult:'…' like the question; adult mode shows those, kids keep the kana. Story choices (net cafe, mural, Mio's umbrella) stay as they are, like the lines above them.
 {const findAll=(x,out=[])=>{if(!x||typeof x!=='object')return out;if(typeof x.choice==='string'&&Array.isArray(x.options)&&!/を あげる？$/.test(x.choice)&&!out.includes(x))out.push(x);for(const v of Object.values(x))findAll(v,out);return out;};
 for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const steps=findAll(r.g.GAME_DATA.events),asks=steps.map(s=>s.choice);assert(steps.length>=6&&asks.includes('セーブは いつ する？')&&asks.includes('どう なおす？'),'R373 choices found '+asks);const withAdult=steps.filter(s=>s.adult).map(s=>s.choice);assert.equal(withAdult.join('/'),'セーブは いつ する？/パスワードは どこ？/どう なおす？','R373 only the ch1 learning choices have adult text '+withAdult);
  for(const step of steps){const bare={choice:step.choice,adult:step.adult,options:step.options.map(o=>({text:o.text,adult:o.adult}))};
   r.g.debugEvent([bare]);r.tick(100);assert.equal(r.g.modal,'event','R373 choice opens '+step.choice);
   assert.equal(r.els.get('modal-copy').textContent,adult?(step.adult??step.choice):step.choice,mode+' R373 question '+step.choice);
   const names=r.els.get('modal-buttons').children.map(b=>b.textContent),want=step.options.map(o=>adult?(o.adult??o.text):o.text);assert.equal(JSON.stringify(names.slice(0,want.length)),JSON.stringify(want),mode+' R373 options '+names);
   if(adult&&step.adult)for(const s of [r.els.get('modal-copy').textContent,...want])assert(!/[ぁ-ん] [ぁ-ん]/.test(s),'R373 adult has no kana gap: '+s);
   r.button(want[want.length-1]);r.tick(100);while(r.g.dialogue)r.dialogue();assert.equal(r.g.modal,'','R373 choice closes');}
  r.g.debugEvent([{choice:'どうする？',options:[{text:'はい',adult:'はい。'},{text:'いいえ'}]}]);r.tick(100);const names=r.els.get('modal-buttons').children.map(b=>b.textContent);assert(names.includes(adult?'はい。':'はい')&&names.includes('いいえ'),mode+' R373 plain options '+names);r.button('いいえ');r.tick(100);}
 }
 result.push('R373: おとなモードのセーブ・Wi-Fi・プリンターの選択肢を「セーブはいつする？」「全部終わってから」「紙を入れ直す」などにし、こどもモードは かなのまま PASS');
 // R355: Search Owl's IT quiz is a learning part (SPEC_V7_MANABU.md 9), but adult mode still asked 「もんだい 1 / 3」「つよい パスワードは？」 in kana.
 // Each question carries adult:{q,options}; adult mode shows those with 「問題 1 / 3」, kids keep the kana, the answer index is the same and a wrong answer still asks again.
 {for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const step=r.g.GAME_DATA.events.owlQuiz[0].else[0].then.find(x=>x.quiz);assert.equal(step.quiz.length,3,'R355 three questions');let done=false;r.g.debugEvent([step],()=>{done=true;});r.tick(100);
  const read=()=>{for(let i=0;i<5;i++){while(r.g.dialogue)r.dialogue();r.tick(400);}};
  step.quiz.forEach((q,n)=>{assert(q.adult&&q.adult.options.length===3,'R355 adult text for '+q.q);const t=adult?q.adult:q;
   assert(wide(q.adult.q)<=16,'R355 fits '+q.adult.q);for(const o of q.adult.options)assert(o.length<=16,'R355 option fits '+o);
   const copy=r.els.get('modal-copy').textContent;assert.equal(copy,(adult?'問題 ':'もんだい ')+(n+1)+' / 3\n'+t.q,mode+' R355 '+copy);
   assert.equal(r.els.get('modal-buttons').children.map(b=>b.textContent).join('|'),t.options.join('|'),mode+' R355 options');
   if(n===0){r.button(t.options[0]);read();assert.equal(r.els.get('modal-copy').textContent,copy,mode+' R355 wrong asks again');}
   r.button(t.options[q.answer]);read();});
  assert(done,mode+' R355 quiz finishes');
  if(adult)for(const q of step.quiz)assert(!/[ ]/.test(q.adult.q+q.adult.options.join('')),'R355 adult text has no kids spaces '+q.adult.q);
  r.g.debugEvent([{quiz:[{q:'1+1は？',options:['1','2','3'],answer:1}],who:'テスト'}]);r.tick(100);assert.equal(r.els.get('modal-copy').textContent,'1+1は？',mode+' R355 one question has no header');r.button('3');
  assert.equal(r.g.dialogue.lines[0][1],adult?'違うみたい。\nもう一度。':'ちがうみたい。\nもう いちど。',mode+' R355 default wrong line');read();r.button('2');read();}}
 result.push('R355: おとなモードのサーチフクロウの問題を「問題 1 / 3」「強いパスワードは？」などの漢字まじりにし、こどもモードは かなのまま PASS');
 // R356: the review quiz result (ことばノートの おさらい) showed 「3問中 3問正解」 in kanji but the partner's adult line under it in kids' spaced kana.
 // Adult mode now reads 「全部正解。いいペースだね」/「また次やってみよう」; kids keep 「ぜんぶ せいかい！ すごいね」/「また こんど やってみよう」.
 {for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  ['jikkou','item','cost','prompt'].forEach(id=>r.RYW.learnQuiet(id));r.tick(1000);const copy=()=>r.els.get('modal-copy').textContent,ai=r.g.state.aiName;
  for(const wrongAt of [-1,0]){r.setRandom(()=>0);r.g.debugOpenNote();r.button('おさらい');
   for(let i=0;i<3;i++){r.els.get('modal-buttons').children[i===wrongAt?1:0].onclick();r.els.get('modal-buttons').children[0].onclick();}
   assert.equal(r.g.modal,'quiz-result',mode+' R356 result shown');const line=copy().split('\n')[1];
   const want=wrongAt<0?(adult?'「全部正解。いいペースだね」':'「ぜんぶ せいかい！ すごいね」'):(adult?'「また次やってみよう」':'「また こんど やってみよう」');
   assert.equal(line,ai+want,mode+' R356 '+copy());if(adult)assert(!/ /.test(line),'R356 adult line has no kids spaces '+line);r.key('Escape');}
  r.setRandom(Math.random);}}
 result.push('R356: おとなモードのおさらいの結果で、ソラの一言を「全部正解。いいペースだね」「また次やってみよう」にし、こどもモードは かなのまま PASS');
 // R363: the pause card read 「ひとやすみ」「つづける」 in adult mode too, right after the menu's 「一休み」 button. Adult mode now reads 「一休み」「続ける」; kids keep kana.
 {for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(3000);r.g.debugWin();r.tick(2000);r.dialogue();r.tick(300);
  r.click('menu-btn');r.button(adult?'一休み':'ひとやすみ');assert(r.g.paused,mode+' R363 paused');
  assert.equal(r.els.get('pause-label').textContent,adult?'一休み':'ひとやすみ',mode+' R363 pause label');assert.equal(r.els.get('resume-btn').textContent,adult?'続ける':'つづける',mode+' R363 resume button');
  r.click('resume-btn');assert(!r.g.paused,mode+' R363 resumed');}}
 result.push('R363: おとなモードの一休みの画面を「一休み」「続ける」にし、こどもモードは「ひとやすみ」「つづける」のまま PASS');
 // R362: the epilogue card's eyebrow 「THE END のあと」 and the input hint 「なんでも かいてね」 stayed in kids' kana in adult mode, next to the 送る button.
 // Adult mode now reads 「THE END の後」「何でも書いてね」 (aria-label 「次に作るもの」); kids keep the kana. Sora's question is story text and stays the same in both modes.
 {for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.state.mode=mode;
  r.g.debugEvent([{finale:{towns:[{heading:'A',bg:'bg_town',copy:'x'}]}}]);r.click('ending-title');assert.equal(r.g.screen,'epilogue',mode+' R362 epilogue');
  const inp=r.els.get('epilogue-input');assert.equal(r.els.get('epilogue-eyebrow').textContent,adult?'THE END の後':'THE END のあと',mode+' R362 eyebrow');
  assert.equal(inp.placeholder,adult?'何でも書いてね':'なんでも かいてね',mode+' R362 placeholder');assert.equal(inp.getAttribute('aria-label'),adult?'次に作るもの':'つぎに つくるもの',mode+' R362 aria-label');
  assert.equal(r.els.get('epilogue-text').textContent,'つぎは なにを つくる?',mode+' R362 story line unchanged');assert.equal(r.els.get('epilogue-send').textContent,adult?'送る':'おくる',mode+' R362 send button');
  if(adult)assert(!/[ぁ-ん] [ぁ-ん]/.test(inp.placeholder+r.els.get('epilogue-eyebrow').textContent),'R362 adult hint has no kids spaces');}}
 result.push('R362: おとなモードのエピローグの見出しを「THE END の後」、入力欄の案内を「何でも書いてね」にし、こどもモードは かなのまま PASS');
 // R361: the review quiz window titles were 「おさらい　1/3」 and 「おさらい　終わり」 with the kids' full-width gap in adult mode too.
 // Adult mode now reads 「おさらい 1 / 3」 (like the owl's 「問題 1 / 3」) and 「おさらい終わり」; kids keep the old titles.
 {for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  ['jikkou','item','cost','prompt'].forEach(id=>r.RYW.learnQuiet(id));r.tick(1000);const title=()=>r.els.get('modal-title').textContent;
  r.setRandom(()=>0);r.g.debugOpenNote();r.button('おさらい');
  for(let i=0;i<3;i++){assert.equal(r.g.modal,'quiz',mode+' R361 quiz shown');assert.equal(title(),adult?`おさらい ${i+1} / 3`:`おさらい　${i+1} / 3`,mode+' R361/R516 quiz title');
   r.els.get('modal-buttons').children[0].onclick();r.els.get('modal-buttons').children[0].onclick();}
  assert.equal(r.g.modal,'quiz-result',mode+' R361 result shown');assert.equal(title(),adult?'おさらい終わり':'おさらい　おわり',mode+' R361 result title');
  if(adult)assert(!/　/.test(title()),'R361 adult title has no kids gap '+title());r.key('Escape');r.setRandom(Math.random);}}
 result.push('R361: おとなモードのおさらいの見出しを「おさらい 1 / 3」「おさらい終わり」にし、こどもモードは そのまま PASS');
 // R357: a key item's note opened from the item menu (はじめて つくった ゲーム → 調べる, かえしわすれた ほん) stayed in kids' spaced kana in adult mode,
 // under the menu's 「ポケットは小さな倉庫。」. Adult mode now reads descAdult (「四角がジャンプすると…」「返却日は先月。」); kids keep desc. Item names stay.
 {for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const I=r.g.GAME_DATA.items,st=r.g.state,back=adult?'戻る':'もどる',wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
  for(const id of ['firstgame','minamoBook']){assert(I[id].descAdult&&I[id].desc,'R357 '+id+' has both notes');assert(!/[ぁ-ん] [ぁ-んァ-ヶ]/.test(I[id].descAdult),'R357 adult note has no kids spaces '+I[id].descAdult);for(const row of I[id].descAdult.split('\n'))assert(wide(row)<=15,'R357 note row fits '+row);}
  st.items.firstgame=1;st.items.minamoBook=1;r.tick(300);r.click('menu-btn');r.button('アイテム');r.button(I.firstgame.name);r.button(adult?'調べる':'しらべる');
  assert.equal(r.els.get('modal-copy').textContent,adult?'四角がジャンプすると\nピコッと鳴る。\n二人の作品。':I.firstgame.desc,mode+' R357 firstgame note');r.button(back);r.button(back);
  r.button(I.minamoBook.name);assert(r.g.dialogue,mode+' R357 book note shown');assert.equal(r.g.dialogue.lines[0][1],adult?'「はじめての\nプログラミング」\n返却日は先月。':I.minamoBook.desc,mode+' R357 book note');}}
 result.push('R357: おとなモードのアイテムで、大事な物の説明を「四角がジャンプすると…」「返却日は先月。」の漢字まじりにし、こどもモードは かなのまま PASS');
 // R358: ことばノート's kind heading and the 種類 line in a word's page read 「ゲームづくり」 in kids' kana in adult mode, under 「集めた言葉」 and beside 「種類」.
 // Adult mode now reads 「ゲーム作り」 (like the title's 「ゲーム作りと AIを学ぶ」); kids keep 「ゲームづくり」. The other kinds (コード・AI・ネット) stay.
 {for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  r.RYW.learnQuiet('item');r.tick(16);r.g.debugOpenNote();const heads=r.els.get('modal-buttons').children.filter(c=>c.className==='word-kind').map(c=>c.textContent);
  assert.deepEqual(heads,adult?['コード','ゲーム作り','AI','ネット']:['コード','ゲームづくり','AI','ネット'],mode+' R358 note headings');
  r.button(r.RYW.words.item[mode].word);assert.equal(r.g.modal,'word-detail');const kids=r.els.get('modal-copy').children;
  assert.equal(kids[0].textContent,adult?'種類':'しゅるい',mode+' R358 kind title');assert.equal(kids[1].textContent,adult?'ゲーム作り':'ゲームづくり',mode+' R358 kind value');r.key('Escape');}}
 result.push('R358: おとなモードのことばノートで、言葉の種類の見出しと「種類」を「ゲーム作り」にし、こどもモードは「ゲームづくり」のまま PASS');
 // R359: 出会った場所 in a word's page read kids' spaced kana in adult mode (「アイテムの いちらん」) under kanji lines like 「実務では」.
 // Adult mode now reads RYW.WHERE_ADULT (「アイテムの一覧」「ボス戦の当たり判定チップ」); kids keep e.where. Every learnable word's adult place has no kids' spaces.
 {for(const mode of ['adult','kids']){const adult=mode==='adult';const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const W=r.RYW.words;if(adult)for(const [id,e] of Object.entries(W)){const w=r.RYW.whereOf(e);assert(!/[ぁ-んァ-ヶ一-龠] [ぁ-んァ-ヶ一-龠]/.test(w),'R359 adult place has no kids spaces '+id+' '+w);assert([...w].length<=16,'R359 adult place fits '+w);}
  r.RYW.learnQuiet('item');r.tick(16);r.g.debugOpenNote();r.button(W.item[mode].word);assert.equal(r.g.modal,'word-detail');const kids=r.els.get('modal-copy').children,last=kids.length;
  assert.equal(kids[last-2].textContent,adult?'出会った場所':'であった ところ',mode+' R359 place title');assert.equal(kids[last-1].textContent,adult?'アイテムの一覧':'アイテムの いちらん',mode+' R359 place value');r.key('Escape');}}
 result.push('R359: おとなモードのことばノートで、言葉の「出会った場所」を「アイテムの一覧」「ボス戦の当たり判定チップ」などの漢字まじりにし、こどもモードは かなのまま PASS');
 result.push('R360: おとなモードのタイトルのお知らせと、きずなの「次は♥5で武器の力」から、分かち書きの空白を取った PASS');
 // R311: the boss-fight line panel drew the speaker in plain gold right before the line (「カテイノジジョウ しょうらい」), so the name read as the line's first word.
 // The name now sits on its own filled gold tag with dark text, and the tag stays inside the 14px the wrap already leaves for it (R119/R120 keep their widths).
 {const src=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8'),m=src.match(/function drawPanelText[\s\S]*?\n  \}\n/);assert(m,'R311: drawPanelText found');const f=m[0];
  assert(/measureText\(speaker\)\.width \+ 14/.test(f),'R311: the name still takes its width + 14px');
  assert(/rr\(ctx, tx - 5, y \+ pad - 1, sw - 4, 30, 7\); ctx\.fill\(\)/.test(f),'R311: a filled tag behind the name ends 9px before the line text');
  assert(/fillStyle = '#1b2440'; ctx\.fillText\(speaker/.test(f),'R311: the name is dark text on the gold tag');}
 result.push('R311: ボス戦の台詞で、話し手の名前を金色の札に入れ、台詞の始めの言葉に見えないようにした PASS');
 // R547: the line panel under the word card was 3px wider on each side (path at 16 with a 2px edge vs the card's 18px), so the stacked boxes did not line up.
 {const src=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');const x0=Number((src.match(/var PANEL_X0 = (\d+), PANEL_TX = (\d+);/)||[])[1]),tx=Number((src.match(/PANEL_TX = (\d+);/)||[])[1]);
  const card=src.match(/\.rs-word\{[^}]*left:(\d+)px;right:(\d+)px/);assert(x0&&tx&&card,'R547: panel and card sizes found');
  const lw=Number((src.match(/function drawPanelText[\s\S]*?ctx\.lineWidth = (\d+)/)||[])[1]);assert(lw>0,'R547: panel edge width found');
  assert.equal(x0-lw/2,Number(card[1]),'R547: the panel outer edge meets the word card left edge');assert.equal(Number(card[1]),Number(card[2]),'R547: the card is centred');
  assert.equal(tx,32,'R547: the line text keeps its old x, so wraps do not change');
  assert(/x0 = PANEL_X0, tx = PANEL_TX/.test(src),'R547: drawPanelText uses the named x');}
 result.push('R547: ボス戦で、ことばの札の下に出る台詞の枠を札と同じ左右の端にそろえた PASS');
 // R140: the きずな list was cut after the first row of an entry (［友］ゲームの こ showed, its 守護霊 and 次は rows were under the dashed line).
 // A scrolling list of blocks parted by blank lines now ends on a blank line, and ▼ つづき scrolls by that many whole rows (the browser check is in smoke_v5.cjs).
 {const fit=(html.match(/function fitModalCopy\(\)\{[^\n]*/)||[''])[0];
  assert(/all=text\.split\('\\n'\)/.test(fit)&&/!text\.endsWith\('\\n'\)&&Math\.abs\(h-all\.length\*lh\)<2/.test(fit),'only a list without wrapped rows is cut by its text rows');
  assert(/if\(k\*2>=n&&k\*lh\+3>=Math\.min\(h,120\)\)n=k;/.test(fit),'the cut moves up to a blank row, never below half the box or the 120px floor (R66)');
  assert(/cp\.scrollTo\(\{top:blockEnd\(rows,t,n\)\*lh/.test(fit),'▼ scrolls to the first entry not shown whole');
  const sb={};vm.runInNewContext((html.match(/function blockEnd\([^\n]*/)||[''])[0]+';this.f=blockEnd;',sb);const R=['a','b','c','','d','e','','f','g','h','','i'];
  assert.equal(sb.f(R,0,9),7,'page 1 ends after the blank row under d e');assert.equal(sb.f(R,7,9),11,'page 2 starts at f and ends after its blank row');assert.equal(sb.f(['a','b','c','d'],0,3),3,'no blank row keeps the full page');
  const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();for(const id of Object.keys(r.g.GAME_DATA.bonds))r.g.debugBond(id,2);while(r.g.dialogue)r.dialogue();r.tick(300);r.click('menu-btn');r.tick(400);r.button('きずな');assert.equal(r.els.get('modal-title').textContent,'きずな','the list still opens without a real layout');assert(r.els.get('modal-copy').textContent.includes('〔家〕'),'with its entries');}
 result.push('R140: きずなの一覧が長い時、項目の途中ではなく空いた行で切れ、▼ つづきで次の項目から出る PASS');
 // R142: 「押した時間とビートのずれを測ること。」 has no spaces, so keep-all could not break it and it ran past the right edge of the quiz panel.
 // fitModalCopy now lets such a text break by phrase (auto-phrase, else normal) only when it is wider than the box (the browser check is in smoke_v5.cjs).
 {const fit=(html.match(/function fitModalCopy\(\)\{[^\n]*/)||[''])[0];
  assert(/cp\.style\.wordBreak='';for\(const b of bs\)b\.style\.wordBreak='';if\(cp\.scrollWidth>cp\.clientWidth\+1\)cp\.style\.wordBreak=wb;/.test(fit),'an over-wide text switches off keep-all, and the next modal starts from keep-all again');
  assert(/if\(pw&&pw\.scrollWidth>pw\.clientWidth\+1\)for\(const b of bs\)b\.style\.wordBreak=wb;/.test(fit),'an over-wide choice button (the same answer in the question) breaks too');
  assert(/'auto-phrase'\)\?'auto-phrase':'normal'/.test(fit),'break by phrase where the browser can');
  assert(/\.modal p,\.menu-list button\{word-break:keep-all/.test(html),'normal texts keep words whole');}
 result.push('R142: 空白のない長い答えの文が、クイズの窓と選択肢のボタンの右からはみ出さず、文節で折り返す PASS');
 result.push('R139: 戦いに勝った時、長い名前は「は」の後で折り返し、「なった！」だけが次の行に残らない PASS');
 // R103: the challenge result listed "チートつき さいこう ステージ 0" to a player who never used cheats.
 result.push('R103: チートを使っていない人には、チャレンジのきろくに「チートつき」の0の行を出さない PASS');
 // R117: chapters 1 to 3 all showed 「まちの ノイズを しずめよう 0/3」, so the goal line did not tell which town you were in.
 {const r=await runtime();const C=r.g.GAME_DATA.chapters,texts=[1,2,3,4].map(n=>C[n].quests.zako.text);
  assert.equal(new Set(texts).size,4,'each chapter has its own noise goal: '+texts.join(' / '));
  assert(texts[1].startsWith('ミナモの')&&texts[2].startsWith('ネオンの'),texts.join(' / '));
  for(const t of texts)assert([...t.replace('{n}/{goal}','0/3')].length<=19,'the goal stays short: '+t);}
 result.push('R117: ノイズの目標に章ごとの町の名前を入れ、1〜3章で同じ文にならない PASS');
 // R118: the win line read 「12けいけんち　30えん」, a number glued to the front of the word. Now it reads like the つよさ menu.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();r.tick(3000);while(r.g.dialogue)r.dialogue();
  r.g.debugStartBattle('vending','calm');r.tick(1500);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'battle','a vending battle');
  const def=r.g.GAME_DATA.enemies.vending;r.g.debugWin();const log=r.els.get('battle-log').textContent;
  // R126: in adult mode the win line reads in kanji like the status menu (R123); kids mode keeps the hiragana one.
  assert(log.includes('経験値 '+def.exp+'　お金 '+def.money+'円')&&!/けいけんち|えん/.test(log),'adult win line: '+log);assert(!/\d(けいけんち|経験値)/.test(log),'no number glued to the word: '+log);
  r.g.state.mode='kids';r.RYW.setMode('kids');r.tick(4000);while(r.g.dialogue)r.dialogue();r.g.debugStartBattle('vending','calm2');r.tick(1500);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'battle','a second vending battle');r.g.debugWin();const kidsLog=r.els.get('battle-log').textContent;
  assert(kidsLog.includes('けいけんち '+def.exp+'　おかね '+def.money+'えん'),'kids win line: '+kidsLog);assert(!/\dけいけんち/.test(kidsLog),'no number glued to けいけんち: '+kidsLog);
  for(const f of fs.readdirSync(path.join(root,'data')).filter(f=>f.endsWith('.js')))assert(!/\{exp\}けいけんち/.test(fs.readFileSync(path.join(root,'data',f),'utf8')),f+': the win dialogue also puts けいけんち before the number');}
 result.push('R118: 戦闘に勝った時の「けいけんち」の行を、数の前に言葉を出す形にした PASS');
 result.push('R126: おとなモードで勝った時の行を「経験値／円」で出し、こどもモードは「けいけんち／えん」のまま PASS');
 result.push('R439: 勝った時の行は円の前に「お金」（こどもモードは「おかね」）を付け、数字だけを並べない PASS');
 // R447: the battle HP read 「060」 with a leading zero that meant nothing; it now shows the same plain number as the field and status 「HP 60」.
 {const r=await runtime();r.tick();r.start('adult');r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  r.g.debugStartBattle('popup','r447');r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);const t=r.els.get('hp-number').textContent;
  assert(/^[1-9]\d*$|^0$/.test(t),'R447: battle HP has no leading zero: '+t);r.g.state.battle=null;}
 result.push('R447: 戦闘のHPを「060」ではなく「60」と、頭に0を付けずに出す PASS');
 // R496: the battle HP showed only the current number, so a player could not tell how hurt the hero was; it now adds 「/ 最大」 like the status menu.
 {const r=await runtime();r.tick();r.start('adult');r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  r.g.debugStartBattle('popup','r496');r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);const st=r.g.state;
  assert.equal(r.els.get('hp-max').textContent,' / '+st.hero.maxHp,'R496: battle shows the max HP');
  st.hero.hp=st.hero.displayHp=st.hero.rollTarget=Math.max(1,st.hero.maxHp-7);r.tick(300);assert.equal(r.els.get('hp-number').textContent,String(st.hero.maxHp-7),'R496: current HP stays a plain number');assert.equal(r.els.get('hp-max').textContent,' / '+st.hero.maxHp,'R496: max does not follow the hurt HP');
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),m=html.match(/\.hp-max\{font-size:(\d+)px/);assert(m&&+m[1]>=24,'R496: max HP text is 24px or more');r.g.state.battle=null;}
 result.push('R496: 戦闘のHPを「HP 60 / 60」と最大の値も出し、ステータスと同じ形にした PASS');
 // R127: the battle screen's battery label and the summon result lines read in kanji in adult mode (SPEC_V7_MANABU.md 9); kids mode keeps the hiragana ones.
 {const r=await runtime();r.tick();r.start('adult');r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();const st=r.g.state,S=r.g.GAME_DATA.summons,ids=Object.keys(S),wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
  st.summons=[...ids];const kidsWords=/よんだ|もどった|なおった|でどころ|ほんとう|みがわり|うけとめる|ほぞん|たおれ|わかった|やすみ|せいせい！|とじて|よわみ|ばい！|けんさく/;
  const cast=(id,tag)=>{r.g.debugStartBattle('popup',tag);r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);r.g.battle.enemy.hp=r.g.battle.enemy.displayHp=r.g.battle.enemy.maxHp=999;st.battery=100;st.summons=[...ids];r.cmd('summon');r.button(S[id].name);const first=r.g.battle.log;r.tick(1000);return[first,r.g.battle.log];};
  r.g.debugStartBattle('popup','r127');r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);assert(/^電池 \d+％$/.test(r.els.get('battle-battery').textContent),r.els.get('battle-battery').textContent);r.g.state.battle=null;
  for(const id of ids){const[first,msg]=cast(id,'r127'+id);assert(first.includes(S[id].name+'を呼んだ！'),id+': '+first);assert(msg&&!kidsWords.test(msg),id+' adult summon line: '+msg);assert(msg.split('\n').reduce((n,row)=>n+Math.ceil(wide(row)/15),0)<=3,id+' fits 3 rows: '+msg);r.tick(3000);r.g.state.battle=null;}
  st.mode='kids';r.RYW.setMode('kids');r.tick(300);const[kFirst,kMsg]=cast(ids[0],'r127kids');assert(kFirst.includes('を よんだ！'),kFirst);assert(kidsWords.test(kMsg),'kids summon line: '+kMsg);assert(/^でんち \d+％$/.test(r.els.get('battle-battery').textContent),r.els.get('battle-battery').textContent);}
 result.push('R127: おとなモードの戦いの画面の電池と召喚の結果の文を漢字かな交じりで出し、こどもモードは ひらがなのまま PASS');
 // R335: the attack, for loop, generate, item and run result lines, the tutorial hint and the encounter line read in kanji in adult mode; kids keep the hiragana ones.
 for(const mode of ['adult','kids']){const r=await runtime();r.tick();r.start(mode);const adult=mode==='adult',wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0),logs=[];const keep=()=>{const l=r.g.battle.log;logs.push(l);assert(l.split('\n').length<=3,mode+' 3 rows: '+l);for(const row of l.split('\n'))assert(wide(row)<=16,mode+' row fits: '+row);return l;};
  r.cmd('run');let l=keep();assert(l.includes(adult?'今は逃げられない！':'いまは にげられない！'),l);r.cmd('attack');l=keep();assert(l.includes(adult?'転がるHPも治せるよ。':'ころがる HPも なおせるよ。'),l);
  r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const fresh=tag=>{r.g.debugStartBattle('popup',tag);r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);r.g.battle.enemy.hp=r.g.battle.enemy.displayHp=r.g.battle.enemy.maxHp=999;r.g.state.items.rice=2;};
  fresh('r335a');assert(r.els.get('battle-log').textContent.includes(adult?'が現れた！':'が あらわれた！'),r.els.get('battle-log').textContent);
  r.cmd('attack');l=keep();assert(l.includes(adult?'キーボードでカタカタ！':'キーボードで カタカタ！')&&l.includes(adult?'のダメージ。':'の ダメージ。'),l);r.tick(3000);
  r.cmd('create');r.button(adult?'繰り返し攻撃':'くりかえし');l=keep();assert(l.startsWith('for ループ！')&&l.includes(adult?'のダメージ。':'の ダメージ。'),l);r.tick(400);l=keep();assert(l.includes('2　')&&l.includes(adult?'のダメージ。':'の ダメージ。'),l);r.tick(3000);
  r.cmd('create');r.button(adult?'何か作って':'なにか');l=keep();assert(adult?/が生成した！\n(しゃべる靴下|猫のクッション|小さなロボ)。\nHPが8戻った。/.test(l):/が せいせい！\n(しゃべる くつした|ねこの クッション|ちいさな ロボ)。\nHPが8 もどった。/.test(l),l);r.tick(3000);
  r.cmd('item');r.button('おにぎり');l=keep();assert(l.includes(adult?'おにぎりを使った。':'おにぎりを つかった。'),l);r.tick(3000);
  r.cmd('run');r.tick(600);assert.equal(r.g.screen,'field');assert.equal(r.els.get('toast').textContent,adult?'すたこら。ちょっと距離を置いた。':'すたこら。ちょっと きょりを おいた。');
  if(adult)for(const x of logs)assert(!/つかった|もどった|せいせい！|にげられない|なおせる|の ダメージ|で カタカタ/.test(x),'adult line in kanji: '+x);}
 result.push('R335: おとなモードの戦いで、実行・for ループ・生成・アイテム・逃げるの結果の文と、最初の戦いの案内を漢字かな交じりで出し、こどもモードは ひらがなのまま PASS');
 // R336: the save, look-the-other-way and charge toasts on the field read in kanji in adult mode; kids keep the hiragana ones.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
  await r.g.save(true);assert.equal(r.els.get('toast').textContent,adult?'テストソラがこの端末に保存した。':'テストソラが この たんまつに ほぞんした。');
  const b=await runtime({brokenStorage:true});b.tick();b.start(mode);await settle();await b.g.save(true);assert.equal(b.els.get('toast').textContent,adult?'今は保存できない。':'いまは ほぞんできない。');
  r.g.debugWarp('town',8,27);r.tick(300);r.g.state.battery=1;r.tick(300);assert.equal(r.els.get('toast').textContent,adult?'コンビニで充電できるよ':'コンビニで じゅうでん できるよ');
  r.g.state.battery=100;r.tick(300);r.g.interact();assert.equal(r.els.get('toast').textContent,adult?'向こうを向いて、もう一度。':'むこうを むいて、もう いちど。');}
 result.push('R336: おとなモードの町のお知らせ（保存した・保存できない・充電できる・向こうを向いて）を漢字かな交じりで出し、こどもモードは ひらがなのまま PASS');
 // R1463: in the empty room (nobody and nothing near) the talk button says that nothing is near instead of 「向こうを向いて」; with something near but behind, it still says to turn round.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
  r.g.debugWarp('town',8,27);r.tick(300);r.g.state.battery=100;r.tick(300);r.g.interact();assert.equal(r.els.get('toast').textContent,adult?'向こうを向いて、もう一度。':'むこうを むいて、もう いちど。');
  r.g.debugWarp('room',5,9);r.tick(300);while(r.g.dialogue)r.dialogue();r.tick(300);r.g.interact();assert.equal(r.els.get('toast').textContent,adult?'近くには何も無い。':'ちかくには なにも ない。');}
 result.push('R1463: 誰もいない部屋の真ん中で話すを押すと「近くには何も無い。」と出し、近くに何かあれば「向こうを向いて」のまま PASS');
 // R337: the bus and train stop menus read in kanji in adult mode (電車・どこへ行く？); kids keep でんしゃ・どこへ いく？. Place names stay.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
  for(const [ev,title] of [['busStop','バス'],['trainStop',adult?'電車':'でんしゃ']]){r.g.debugSetFlag('minamoVisited');r.g.debugSetFlag('neonVisited');r.g.debugWarp('town',8,27);r.tick(300);r.g.debugEvent(ev);r.tick(300);
   assert.equal(r.g.modal,'event',ev+' opens');assert.equal(r.els.get('modal-title').textContent,title);assert.equal(r.els.get('modal-copy').textContent,adult?'どこへ行く？':'どこへ いく？');
   const names=r.els.get('modal-buttons').children.map(b=>b.textContent);assert(names.includes('ミナモちょう'),'place names stay: '+names);r.button('やめる');r.tick(300);assert.equal(r.g.modal,'');}}
 result.push('R337: おとなモードのバスと電車の行き先の画面を「電車」「どこへ行く？」で出し、こどもモードは ひらがなのまま PASS');
 // R416: every chapterClear step in the data carries copyAdult; adult mode shows it on the chapter card (kanji), kids keep copy.
 {const steps=[];const walk=x=>{if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object'){if(x.chapterClear)steps.push(x);Object.values(x).forEach(walk);}};
  const r0=await runtime();r0.tick();walk(r0.g.GAME_DATA.events);assert(steps.length>=3,'chapterClear steps found: '+steps.length);
  for(const st of steps){assert(typeof st.copyAdult==='string'&&st.copyAdult!==st.copy,'copyAdult set: '+st.copy);assert(!/くもの|ひかりの|かわぞい|でんしゃ|はじめて/.test(st.copyAdult),'adult copy in kanji: '+st.copyAdult);
   for(const line of st.copyAdult.split('\n'))assert(line.length<=16,'adult line fits the card: '+line);}
  for(const [i,st] of steps.entries())for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
   r.g.debugEvent([{chapterClear:true,copy:st.copy,copyAdult:st.copyAdult}]);r.tick(300);assert.equal(r.g.screen,'ending',i+' card opens');assert.equal(r.els.get('ending-copy').textContent,adult?st.copyAdult:st.copy);}}
 result.push('R416: おとなモードの章の終わりの札の本文を漢字まじり（雲の門から…など）で出し、こどもモードは ひらがなのまま PASS');
 // R417: each chapter card has its own text; the chapter 2 card is about the park (not the chapter 1 game line), and the kids lines fit the card too.
 {const steps=[];const walk=x=>{if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object'){if(x.chapterClear)steps.push(x);Object.values(x).forEach(walk);}};
  const r0=await runtime();r0.tick();walk(r0.g.GAME_DATA.events);const kids=steps.map(s=>s.copy),adults=steps.map(s=>s.copyAdult);
  assert.equal(new Set(kids).size,kids.length,'kids chapter cards differ: '+kids);assert.equal(new Set(adults).size,adults.length,'adult chapter cards differ: '+adults);
  const ch2=r0.g.GAME_DATA.events.minamoPark.find(s=>s.chapterClear);assert(ch2.copy.includes('こうえん')&&!ch2.copy.includes('ゲーム'),'chapter 2 card: '+ch2.copy);assert(ch2.copyAdult.includes('公園'),'chapter 2 adult card: '+ch2.copyAdult);
  for(const st of steps)for(const line of st.copy.split('\n'))assert(line.length<=16,'kids line fits the card: '+line);}
 result.push('R417: 2章の終わりの札を「こうえんで みんな わらってた。」にし、章の札の本文が章ごとにちがう PASS');
 // R443: the chapter 2 card read 電車は光る町へ (next) before 公園でみんな笑っていた (what just happened); it now tells the park first and ends on the train, like the chapter 3 card ends on the lift.
 {const r0=await runtime();r0.tick();const ch2=r0.g.GAME_DATA.events.minamoPark.find(s=>s.chapterClear);
  assert.deepEqual(ch2.copyAdult.split('\n'),['公園でみんな笑っていた。','電車は光る町へ。'],'R443: adult chapter 2 card in time order: '+ch2.copyAdult);
  assert.deepEqual(ch2.copy.split('\n'),['こうえんで みんな わらってた。','でんしゃは ひかる まちへ。'],'R443: kids chapter 2 card in time order: '+ch2.copy);}
 result.push('R443: 2章の終わりの札を「公園でみんな笑っていた。」「電車は光る町へ。」の起きた順にした PASS');
 // R338: the field plates on the bus stops and stations read バス停・駅 in adult mode; kids keep バスてい・えき.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
  for(const [map,id] of [['town','bus'],['minamo','minamo_bus'],['minamo','minamo_station'],['neon','neon_station']]){const o=r.g.GAME_DATA.maps[map].objects.find(x=>x.id===id),want=o.event==='busStop'?(adult?'バス停':'バスてい'):(adult?'駅':'えき');
   r.g.debugWarp(map,o.x,o.y+1.6);r.tick(300);r.key('ArrowUp');r.tick(150);r.key('ArrowUp',true);r.tick(300);r.canvasCalls.length=0;r.tick(16);const t=r.canvasCalls.filter(c=>c[0]==='fillText').map(c=>c[1]);
   assert(t.includes(want),map+'/'+id+' plate reads '+want+': '+t.filter(x=>/バス|えき|駅/.test(x)));assert(!t.includes(adult?(o.event==='busStop'?'バスてい':'えき'):(o.event==='busStop'?'バス停':'駅')),map+'/'+id+' no other mode plate');}}
 result.push('R338: おとなモードで町のバス停と駅の札を「バス停」「駅」で出し、こどもモードは「バスてい」「えき」のまま PASS');
 // R339: after a town fight the field lines 「しゅうりされた」「けいけんち…えんを もらった」「レベル…に なった」 read in kanji in adult mode; kids keep the hiragana ones.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
  const st=r.g.state;st.exp=st.level*r.g.GAME_DATA.rules.expStep-1;r.g.debugStartBattle('popup','r339');r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);r.g.debugWin();const shown=r.els.get('battle-log').textContent;r.tick(2100);
  assert(r.g.dialogue,mode+' field lines after the win');const seen=[];while(r.g.dialogue){seen.push(...r.g.dialogue.lines.map(l=>l[1]));r.dialogue();}const all=seen.join('\n');
  if(adult){assert(all.includes('修理された。')&&/レベル \d+ になった！\nHP\+\d+ 攻撃力\+\d+/.test(all),all);assert(!/しゅうりされた|けいけんち|えんを もらった|に なった！|こうげき/.test(all),'adult lines in kanji: '+all);}
  else{assert(all.includes('しゅうりされた。')&&/レベル \d+ に なった！\nHP\+\d+ こうげき\+\d+/.test(all),all);assert(!/修理|経験値|円を|攻撃力/.test(all),'kids lines in hiragana: '+all);}
  // R394: the battle screen shows 経験値 and 円 under the win line; the field lines after it do not say them again.
  assert(adult?/経験値 \d+　お金 \d+円/.test(shown):/けいけんち \d+　おかね \d+えん/.test(shown),mode+' rewards on the battle screen: '+shown);
  assert(!/をもらった|を もらった|経験値|けいけんち/.test(all),mode+' rewards not repeated in the field: '+all);}
 result.push('R339: おとなモードで町の戦いの後の「修理された」「レベルになった」を漢字で出し、こどもモードは ひらがなのまま PASS');
 result.push('R394: 町の戦いで勝った後、戦闘の画面で出した経験値とお金を、マップの台詞でもう一度言わない PASS');
 // R394: the side-scrolling boss shows no rewards on its own screen, so its win in the field still says 経験値 and 円.
 // A rematch with a boss already beaten (no chapter clear, no winEvent) ends in bossWon's zakoWin lines.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
  r.g.state.bosses.push('bugking');r.g.debugStartBoss('bugking');if(r.g.modal==='cheats')r.button('はじめる');assert.equal(r.g.screen,'shooter',mode+' bugking rematch starts');
  r.shooterRuns.at(-1).cfg.onWin({boss:'bugking',seconds:150,hearts:2,maxHearts:3,hurts:1});const seen=[];for(let i=0;i<40&&(r.g.dialogue||!seen.length);i++){if(r.g.dialogue){seen.push(...r.g.dialogue.lines.map(l=>l[1]));r.dialogue();}r.tick(200);}const all=seen.join('\n'),def=r.g.GAME_DATA.enemies.bugking;
  assert(adult?all.includes('経験値 '+def.exp+'と\n'+def.money+'円をもらった。')&&all.includes('修理された。'):all.includes('けいけんち '+def.exp+'と\n'+def.money+'えんを もらった。')&&all.includes('しゅうりされた。'),mode+' boss rematch says the rewards in the field: '+all);}
 result.push('R394: 横スクロールのボス戦に勝った後は、マップで経験値とお金を言う（こどもとおとなの両方） PASS');
 // R340: the bus stop and the station sign speak in kanji in adult mode (バス停・駅の看板); Sora's line keeps the story kana, and kids keep the hiragana ones.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
  for(const ev of ['busStop','trainStop']){r.g.debugWarp('town',8,27);r.tick(300);r.g.debugEvent(ev);r.tick(300);assert(r.g.dialogue,mode+' '+ev+' says the wait lines');const l=r.g.dialogue.lines;
   const want=ev==='busStop'?(adult?['バス停','次のバスは\nノイズが晴れてから。']:['バスてい','つぎの バスは\nノイズが はれてから。']):(adult?['駅の看板','電車は\n止まっています。']:['えきの かんばん','でんしゃは\nとまって います。']);
   assert.equal(JSON.stringify(l[0].slice(0,2)),JSON.stringify(want),mode+' '+ev+' first line: '+JSON.stringify(l));assert.equal(r.els.get('speaker').textContent,want[0]);assert.equal(l[1][0],'ソラ');assert(/^(いまは|せんろの)/.test(l[1][1]),'sora line stays kana: '+l[1][1]);
   r.dialogue();assert(!r.g.dialogue,'wait lines end');r.tick(300);}}
 result.push('R340: おとなモードでバス停と駅の看板の「次のバスは…」「電車は止まっています」を漢字で出し、こどもモードは ひらがなのまま PASS');
 // R341: the town signs (地図の看板・貼り紙・ミナモとネオンの看板) speak in kanji in adult mode, like the R340 bus stop; Sora's lines and the narration keep the story kana, and kids keep the hiragana ones.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
  const signs=[['town',10.4,27.1,adult?['看板','← 家　　コンビニ →\n↑ 電気屋　↓ 公園']:['かんばん','← おうち　　コンビニ →\n↑ でんきや　↓ こうえん']],
   ['minamo',12.42,27.1,adult?['看板','ようこそ ミナモちょう。\n川と橋の町。']:['かんばん','ようこそ ミナモちょう。\nかわと はしの まち。'],'しずかすぎる。\nそとに だれも いない。'],
   ['minamo',20,8.6,adult?['看板','川で遊ぶときは\n大人と一緒に。']:['かんばん','かわで あそぶ ときは\nおとなと いっしょに。'],null,adult?['看板','（大人は\nスマホと一緒）']:['かんばん','（おとなは\nスマホと いっしょ）']],
   ['neon',11.4,15.4,adult?['看板','ようこそ ネオンシティ。\n光と数の町。']:['かんばん','ようこそ ネオンシティ。\nひかりと かずの まち。'],'みんなの あたまに\nかずが うかんでる…？']];
  for(const [map,x,y,want,sora,second] of signs){r.g.debugWarp(map,x,y);r.tick(300);walkUp(r,60);r.tick(100);if(!r.g.dialogue)r.g.interact();assert(r.g.dialogue,mode+' '+map+' sign speaks at '+x);const l=r.g.dialogue.lines;
   assert.equal(JSON.stringify(l[0].slice(0,2)),JSON.stringify(want),mode+' '+map+' sign: '+JSON.stringify(l));assert.equal(r.els.get('speaker').textContent,want[0]);
   if(sora){assert.equal(l[1][0],'ソラ');assert.equal(l[1][1],sora,'sora line stays kana');}if(second)assert.equal(JSON.stringify(l[1].slice(0,2)),JSON.stringify(second));while(r.g.dialogue)r.dialogue();r.tick(300);}
  const k=await runtime();k.tick();k.start(mode);await settle();k.tick(3000);while(k.g.dialogue)k.dialogue();k.tick(300);k.g.debugWarp('town',22,8.7);k.tick(1300);walkUp(k);assert.equal(k.g.map,'town');assert(k.g.dialogue,mode+' shutter speaks');
  assert.equal(JSON.stringify(k.g.dialogue.lines.map(l=>l.slice(0,2))),JSON.stringify(adult?[['','シャッターが しまっている。'],['貼り紙','ジャンクのカギは\n交番に預けた。修理屋']]:[['','シャッターが しまっている。'],['はりがみ','ジャンクの カギは\nこうばんに あずけた。しゅうりや']]),mode+' shutter lines');}
 result.push('R341: おとなモードで町の看板（地図・ミナモ・川・ネオン）と貼り紙を漢字で出し、こどもモードは ひらがなのまま PASS');
 // R342: the map label above the goal reads 塔1階・図書館・屋上 in adult mode (the goal under it was already kanji); kids keep kana (とう 1かい since R484), and katakana names stay as they are.
 for(const mode of ['adult','kids']){const adult=mode==='adult',r=await runtime();r.tick();r.start(mode);await settle();r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.tick(300);
  const want={room:['自分の部屋','じぶんの へや'],electric:['電気屋の奥','でんきやの おく'],minamo_library:['図書館','としょかん'],minamo_friend:['友達の家','ともだちの いえ'],tower1:['塔1階','とう 1かい'],tower2:['塔2階','とう 2かい'],tower3:['塔3階','とう 3かい'],tower_roof:['屋上','おくじょう'],store:['コンビニ','コンビニ'],neon:['ネオンシティ','ネオンシティ'],minamo:['ミナモちょう','ミナモちょう'],town:['ヒダマリちょう','ヒダマリちょう']}; // R481: the towns read by the same full name as the chapter titles and goals
  for(const [map,[a,k]] of Object.entries(want)){const m=r.g.GAME_DATA.maps[map];r.g.debugWarp(map,m.spawn[0],m.spawn[1]);r.tick(300);while(r.g.dialogue)r.dialogue();r.tick(100);assert.equal(r.g.map,map);assert.equal(r.els.get('map-label').textContent,adult?a:k,mode+' '+map+' label');}}
 result.push('R342/R484: おとなモードで地図名を「塔1階」「図書館」「屋上」などの漢字で出し、こどもモードは ひらがなのまま PASS');
 // R484: no map label uses the English floor letter F; each tower floor label carries the same floor number as the map name (ノイズのとう Nかい).
 {const r=await runtime();const M=r.g.GAME_DATA.maps;
  for(const id of Object.keys(M)){const m=M[id];for(const l of [m.short,m.shortAdult])if(l)assert(!/[0-9]F/.test(l),'R484: '+id+' label '+l);}
  for(const n of [1,2,3]){const m=M['tower'+n];assert(m.name.endsWith(n+'かい'),m.name);assert.equal(m.short,'とう '+n+'かい');assert.equal(m.shortAdult,'塔'+n+'階');}}
 result.push('R484: 塔の地図の見出しを「塔1F」から「塔1階」（こどもは「とう 1かい」）にし、地図の名前と階の書き方をそろえた PASS');
 // R466: the electric shop label read 電気屋・ジャンク (two words joined by a dot, unclear what place); it names the back room of the shop the town sign calls 電気屋.
 {const m=(await runtime()).g.GAME_DATA.maps.electric;assert.equal(m.shortAdult,'電気屋の奥');assert.equal(m.short,'でんきやの おく');assert(!/・/.test(m.shortAdult+m.short),'R466: no dot in the label');}
 result.push('R466: 電気屋の地図名を「電気屋・ジャンク」から「電気屋の奥」（こどもは「でんきやの おく」）にした PASS');
 // R128: the summon list in the menu read in hiragana in adult mode; it now reads descAdult there (SPEC_V7_MANABU.md 9), and kids mode keeps desc.
 {const r=await runtime();r.tick();r.start('adult');r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const st=r.g.state,S=r.g.GAME_DATA.summons,wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0),copy=()=>r.els.get('modal-copy').textContent,fits=t=>{for(const row of t.split('\n'))assert(wide(row)<=17,'menu row fits '+row);};
  for(const [id,s] of Object.entries(S)){assert(s.descAdult,id+' has descAdult');assert(!/かいふく|なおす|おおダメージ|よわみ|みがわり|こうげき|ほぞん|たおれ|もどれる|てきの|やすませ|こえを|おおきな/.test(s.descAdult),id+': '+s.descAdult);fits(s.descAdult);fits(s.desc);assert(!/ /.test(s.descAdult),'R455: おとなの説明に語の間の空白を残さない '+s.descAdult);}
  assert.equal(S.owl.descAdult,'弱みを見せる。\n2ターンの間ダメージ1.5倍。');
  st.summons=Object.keys(S);r.click('menu-btn');r.button('召喚獣');let c=copy();assert(c.includes('弱みを見せる。')&&c.includes('今のHPを保存。')&&c.includes('HPを38回復。')&&!/よわみ|ほぞん|かいふく/.test(c),c);r.button('もどる');r.button('もどる');
  st.mode='kids';r.tick(300);r.click('menu-btn');r.button('しょうかんじゅう');c=copy();assert(c.includes('よわみを みせる。')&&c.includes('いまの HPを ほぞん。')&&!/弱み|保存/.test(c),c);}
 result.push('R128: おとなモードのメニューの召喚獣の説明を漢字かな交じりで出し、こどもモードは ひらがなのまま PASS');
 result.push('R129: ネオンの数字の人を街灯の足元より下に立たせ、数字の札が街灯の絵に重ならない PASS');
 // R119: ヒカクマオウ's opening line 「おなじ としで もう しゃちょう」 broke between もう and しゃちょう on the 540-wide shooter canvas.
 // The shooter panel (24px, 476px wide, the speaker's name in front of the first line) must not have to wrap any boss's opening line.
 {const r=await runtime(),wd=s=>[...s].reduce((a,c)=>a+(c===' '?12:24),0);
  for(const [id,e] of Object.entries(r.g.GAME_DATA.enemies)){if(!e.intro)continue;const [who,text]=e.intro;
   text.split('\n').forEach((para,i)=>assert(wd(para)<=476-(i?0:wd(who)+14),id+': the opening line has to wrap mid-phrase: '+JSON.stringify(text)));}
  assert.equal(r.g.GAME_DATA.enemies.hikaku.intro[1],'おなじ としで\nもう しゃちょう');}
 result.push('R119: ボスの始めの台詞が言葉の途中で折り返されず、ヒカクマオウは「おなじ としで」で改行する PASS');
 // R728: the boss's opening line keeps its gold name tag (R557 drops it only for the boss's later lines); the challenge guide has none.
 {const src=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');
  assert(/iq && w\.mode !== 'challenge' && iq\.text === String\(w\.lines\.intro\[1\]\)\) iq\.opening = true/.test(src),'R728: the opening line is marked');
  assert(/w\.burst\.speaker !== w\.def\.name \|\| S\.wordCards\.length \|\| w\.burst\.opening\) \? w\.burst\.speaker/.test(src),'R728: the marked line keeps its tag');}
 result.push('R728: ボス戦の最初の台詞には、話し手の名前の札が付く PASS');
 // R120: the HP-milestone lines a chapter hands to the shooter (enemies[*].bursts) win over shooter.js's own, so they get the same check.
 {const r=await runtime(),wd=s=>[...s].reduce((a,c)=>a+(c===' '?12:24),0);
  for(const [id,e] of Object.entries(r.g.GAME_DATA.enemies))for(const [at,text] of e.bursts||[])
   text.split('\n').forEach((para,i)=>assert(wd(para)<=476-(i?0:wd(e.name)+14),id+' '+at+': the milestone line has to wrap mid-phrase: '+JSON.stringify(text)));}
 result.push('R120: 章のデータからボス戦に渡る節目の台詞も、言葉の途中で折り返されない PASS');
 // R121: in adult mode the 武器 menu (part of the learning side, SPEC_V7_MANABU.md 9) reads in kanji, and kids mode gets its hiragana back.
 {const r=await runtime();r.tick();r.start('adult');r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const D=r.g.GAME_DATA,st=r.g.state,wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0),copy=()=>r.els.get('modal-copy').textContent,fits=t=>{for(const row of t.split('\n'))assert(wide(row)<=17,'menu row fits '+row);};
  r.click('menu-btn');r.button('武器');assert.equal(r.g.modal,'weapons');let c=copy();assert(c.startsWith('〔フク・ショット〕\nまっすぐ右へ撃つ'),c);assert(c.includes('\n\n持っていない武器があと7つ。\nきずなが深まるともらえる。'),c);assert(!/持っていない武器が あと|深まると もらえる/.test(c),'R454: おとなの文に語の間の空白を残さない');assert(!c.includes('増える'),'R436: 「増える」は持っていない武器が増えると読める');fits(c);
  {const src=require('fs').readFileSync(require('path').join(__dirname,'../v5/index.html'),'utf8'),line=src.split('\n').find(l=>l.startsWith('const WEAPON_DESC_ADULT='));assert(line&&line.includes("barrier:'1回だけ攻撃を防ぐ\\n")&&!line.includes('。'),'R456: おとなの武器の説明は、ほかの武器と同じく句点を付けない '+line);}
  // R457: おとなの文（menuLabel の1つ目）は、ほかの文（「出どころがない！」など）と同じく「！」「？」の後に空白を入れない
  {const src=require('fs').readFileSync(require('path').join(__dirname,'../v5/index.html'),'utf8'),adult=[...src.matchAll(/menuLabel\((?:'([^'\n]*)'|`([^`]*)`)/g)].map(m=>m[1]??m[2]),bad=adult.filter(a=>/[！？][ 　]/.test(a));assert(src.includes("menuLabel('デバッグ！HPが戻った。\\n表示バグも直った！'")&&src.includes("menuLabel('弱みが見えた！'+s.boost")&&bad.length===0,'R457: おとなの文で「！」「？」の後に空白がある '+bad.join(' / '));}
  for(const w of Object.keys(D.weapons))r.g.debugGiveWeapon(w);r.button('もどる');r.button('武器');c=copy();assert(c.includes('全部そろった！'),c);
  // R474: おとなの武器の名前は語の間を詰める（「〔if バリア〕」「〔ホーミング レター〕」とこどもの空きが残っていた）
  {const names=[...c.matchAll(/〔([^〕]*)〕/g)].map(m=>m[1]);assert(names.length===8&&names.every(n=>!/ /.test(n))&&names.includes('ifバリア')&&names.includes('ホーミングレター'),'R474: おとなの武器名に半角の空きを残さない '+names.join('|'));}
  for(const w of Object.values(D.weapons)){assert(w.desc&&c.includes(w.desc),w.name+' desc');assert(!/[ぁ-ん]{2,} [ぁ-ん]{2,}/.test(w.desc),'adult desc reads in kanji: '+w.desc);}
  assert(D.weapons.rapid.desc.includes('秒')&&D.weapons.barrier.desc.includes('15秒で張り直す')&&!D.weapons.barrier.desc.includes('戻る'),D.weapons.rapid.desc);fits(c);r.button('もどる');r.button('もどる');
  st.mode='kids';r.tick(300);r.click('menu-btn');r.button('ぶき');c=copy();assert(c.includes('〔フク・ショット〕\nまっすぐ みぎへ うつ')&&c.includes('ぜんぶ そろった！')&&D.weapons.rapid.desc.includes('びょう'),c);fits(c);}
 result.push('R121: おとなモードの武器の画面は漢字かな交じりで出し、こどもモードに戻すと ひらがなに戻る PASS');
 // R483: the きずな list wrapped 家・友・恋 in ［］ while the 武器 list beside it used 〔〕. Both menus use 〔〕 in both modes now.
 for(const mode of ['adult','kids']){const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  for(const id of ['mother','sister','repair'])r.g.debugBond(id,1);while(r.g.dialogue)r.dialogue();r.tick(300);
  const copy=()=>r.els.get('modal-copy').textContent,back=mode==='adult'?'戻る':'もどる';
  r.click('menu-btn');r.button('きずな');let c=copy();assert(/^〔家〕/m.test(c)&&/^〔友〕/m.test(c)&&!/[［］]/.test(c),'R483 '+mode+' bonds use 〔〕: '+c);r.button(back);
  r.button(mode==='adult'?'武器':'ぶき');c=copy();assert(/^〔[^〕]+〕$/m.test(c)&&!/[［］]/.test(c),'R483 '+mode+' weapons use 〔〕: '+c);}
 result.push('R483: きずなと武器の画面で、かっこの形を〔〕にそろえた PASS');
 // R743: the 〔〕 headings were the same white as the lines under them, so each list read as one block. The heading is gold now; the hearts stay pink.
 // Both modes: kids names such as 「ゲームの こ」 hold a half-width space, and the whole name must be gold.
 for(const mode of ['adult','kids']){const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const lv={mother:2,sister:5,kid:1};for(const [id,n] of Object.entries(lv))r.g.debugBond(id,n);while(r.g.dialogue)r.dialogue();r.tick(300);
  const D=r.g.GAME_DATA,st=r.g.state,cp=r.els.get('modal-copy'),back=mode==='adult'?'戻る':'もどる';cp.replaceChildren=function(...a){this.children=a;};
  const spans=k=>cp.children.filter(c=>typeof c!=='string'&&c.className===k).map(c=>c.textContent),joined=()=>cp.children.map(c=>typeof c==='string'?c:c.textContent).join('');
  r.click('menu-btn');r.button(mode==='adult'?'武器':'ぶき');
  assert.deepEqual(spans('menu-head'),Object.keys(D.weapons).filter(w=>st.weapons.includes(w)).map(w=>'〔'+D.weapons[w].name+'〕'),'R743 '+mode+' every weapon heading is gold, and nothing else');
  assert.equal(joined(),cp.textContent,'R743 '+mode+' the tinted weapons copy keeps every letter');r.button(back);
  r.button('きずな');const met=Object.keys(D.bonds).filter(id=>st.met.includes(id)||(st.bonds[id]||0)>0),name=b=>mode==='adult'&&b.adultName||b.name,mark={family:'家',friend:'友',love:'恋'};
  assert(met.includes('kid')&&/ /.test(D.bonds.kid.name),'R743 the list holds a name with a space');
  assert.deepEqual(spans('menu-head'),met.map(id=>'〔'+mark[D.bonds[id].kind]+'〕'+name(D.bonds[id])),'R743 '+mode+' each bond heading is gold in full');
  assert.deepEqual(spans('heart-on'),met.map(id=>Math.min(5,st.bonds[id]||0)).filter(n=>n>0).map(n=>'♥'.repeat(n)),'R743 '+mode+' the filled hearts stay pink');
  assert.equal(joined(),cp.textContent,'R743 '+mode+' the tinted bonds copy keeps every letter');}
 assert(/\.menu-head\{color:#f1cd7c\}/.test(html)&&/\.heart-on\{color:#ff8fae\}/.test(html),'R743 the heading uses the gold of the speaker names and the hearts keep their pink');
 result.push('R743: きずなと武器の画面で、〔〕の見出しを金色にして本文と分けた PASS');
 // R122: the bonds menu hints read in kanji in adult mode (SPEC_V7_MANABU.md 9), and kids mode keeps the hiragana ones.
 {const r=await runtime();r.tick();r.start('adult');r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const D=r.g.GAME_DATA,st=r.g.state,wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0),copy=()=>r.els.get('modal-copy').textContent,fits=t=>{for(const row of t.split('\n'))assert(wide(row)<=17,'menu row fits '+row);};
  r.click('menu-btn');r.button('きずな');let c=copy();assert(c.includes('話しかけて'),c);fits(c);r.button('もどる');r.button('もどる');
  r.g.debugBond('mother',3);r.g.debugBond('sister',1);D.bonds.r122={name:'テストの ひと',kind:'love',spirit:15,rewards:{1:{money:5}}};r.g.debugBond('r122',5);D.bonds.r122b={name:'テストの とも',kind:'friend',spirit:15,rewards:{3:{money:5}}};r.g.debugBond('r122b',1);
  r.tick(300);r.click('menu-btn');r.button('きずな');c=copy();assert(c.includes('次は♥5で新しい武器')&&c.includes('次は♥2でへそくり')&&c.includes('次は♥3でお礼のお金')&&c.includes('ごほうびは全部もらった'),c);fits(c);
  // R475: おとなの守護霊の行は「守護霊：ナオスライム」。半角の空きで名前の一部に見えていた
  assert(c.includes('守護霊：ナオスライム')&&!c.includes('守護霊 '),'R475: '+c);r.button('もどる');r.button('もどる');
  st.mode='kids';r.tick(300);r.click('menu-btn');r.button('きずな');c=copy();assert(c.includes('守護霊 ナオスライム')&&c.includes('つぎ ♥5で あたらしい ぶき')&&c.includes('つぎ ♥3で おれいの おかね')&&c.includes('ごほうびは ぜんぶ もらった'),c);fits(c);
  for(const k of ['r122','r122b']){delete D.bonds[k];delete st.bonds[k];}}
 result.push('R122: おとなモードのきずなの画面のヒントを漢字かな交じりで出し、こどもモードは ひらがなのまま PASS');
 result.push('R475: おとなモードのきずなの画面は「守護霊：ナオスライム」、こどもは「守護霊 ナオスライム」のまま PASS');
 // R123: the status screen reads in kanji in adult mode (SPEC_V7_MANABU.md 9), and kids mode keeps the hiragana one.
 {const r=await runtime();r.tick();r.start('adult');r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const st=r.g.state,wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0),copy=()=>r.els.get('modal-copy').textContent,fits=t=>{for(const row of t.split('\n'))assert(wide(row)<=17,'menu row fits '+row);};
  r.click('menu-btn');r.button('ステータス');let c=copy();assert(/攻撃力 \d+　電池 \d+％/.test(c)&&/お金 \d+円/.test(c)&&/経験値 \d+ \/ \d+/.test(c)&&!/こうげき|でんち|おかね|けいけんち/.test(c),c);fits(c);r.button('もどる');r.button('もどる');
  st.mode='kids';r.tick(300);r.click('menu-btn');r.button('ステータス');c=copy();assert(/こうげき \d+　でんち \d+％/.test(c)&&/おかね \d+えん/.test(c)&&/けいけんち \d+ \/ \d+/.test(c),c);fits(c);}
 result.push('R123: おとなモードのステータスの画面を漢字かな交じりで出し、こどもモードは ひらがなのまま PASS');
 // R124: the shop, items and summon screens read in kanji in adult mode (SPEC_V7_MANABU.md 9), and kids mode keeps the hiragana ones.
 {const r=await runtime();r.tick();r.start('adult');r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',8,27);r.tick(300);
  const openShop=()=>{talk(r,'store',5,5.6);for(let i=0;i<20&&r.g.dialogue;i++)r.dialogue();assert.equal(r.g.modal,'shop');r.tick(300);},st=r.g.state,wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0),copy=()=>r.els.get('modal-copy').textContent,labels=()=>r.els.get('modal-buttons').children.map(b=>b.textContent),fits=t=>{for(const row of t.split('\n'))assert(wide(row)<=17,'menu row fits '+row);};
  r.click('menu-btn');r.button('アイテム');let c=copy(),l=labels().join('|');assert(c==='ポケットは小さな倉庫。'&&/電池\+50/.test(l)&&!/でんち/.test(l),c+l);fits(c);r.button('もどる');r.button('もどる');
  openShop();c=copy();l=labels().join('|');assert(/^お金 \d+円\n電池 \d+％$/.test(c)&&/おにぎり　35円/.test(l)&&/充電　\d+円/.test(l)&&!/えん|でんち|じゅうでん/.test(c+l),c+l);fits(c);r.button('ありがとう');
  r.g.debugStartBattle('popup','r124');r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);r.cmd('item');assert.equal(copy(),'使うと1ターン。');r.button('もどる');
  r.cmd('summon');c=copy();assert(/^電池 \d+％$/.test(c),c);const sid=st.summons[0],sn=r.g.GAME_DATA.summons[sid].name;r.button('もどる');st.battery=0;r.cmd('summon');r.button(sn);assert(r.g.battle.log.includes('電池が足りない！'),r.g.battle.log);
  st.mode='kids';r.tick(300);r.cmd('summon');r.button(sn);assert(r.g.battle.log.includes('でんちが たりない！'),r.g.battle.log);r.g.state.battle=null;r.g.debugWarp('town',8,27);r.tick(300);
  openShop();c=copy();l=labels().join('|');assert(/^おかね \d+えん\nでんち \d+％$/.test(c)&&/おにぎり　35えん/.test(l)&&/じゅうでん　\d+えん/.test(l),c+l);r.button('ありがとう');
  r.click('menu-btn');r.button('アイテム');c=copy();l=labels().join('|');assert(c==='ポケットは ちいさな そうこ。'&&/でんち\+50/.test(l),c+l);}
 result.push('R124: おとなモードの店とアイテムと召喚の画面を漢字かな交じりで出し、こどもモードは ひらがなのまま PASS');
 // R125: the challenge result window read all in hiragana in adult mode; it now reads in kanji there (SPEC_V7_MANABU.md 9), and kids mode keeps the hiragana one.
 {const title=r=>r.els.get('modal-title').textContent,copy=r=>r.els.get('modal-copy').textContent,labels=r=>r.els.get('modal-buttons').children.map(b=>b.textContent),wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0),fits=t=>{for(const row of t.split('\n'))assert(wide(row)<=17,'row fits '+row);};
  const r=await runtime();r.tick();r.g.debugStartChapter(1);assert.equal(r.g.state.mode,'adult');r.g.state.bosses.push('bugking');r.g.state.flags.gameMade=true;r.click('menu-btn');r.button('チャレンジ');r.button('はじめる');
  r.shooterRuns.at(-1).cfg.onEnd({stage:5,bestCombo:20,score:500,cheated:false});
  let c=copy(r);assert.equal(title(r),'初めての記録');assert.equal(c,'今回ステージ：5\n今回コンボ：20\n\n次はステージ6を目指そう','R430: the first record does not repeat this run as 最高');assert(!c.includes('最高'),c);assert(!c.includes('通常'),'R148: no lone 通常 heading without a cheat record');assert(labels(r).includes('もう一度'),labels(r).join('|'));fits(c);
  assert(!/こんかい|さいこう|ふつう|きろく|めざそう/.test(title(r)+c),c);
  r.tick(300);r.button('もう一度');r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:3,bestCombo:10,score:200,cheated:false});
  c=copy(r);assert.equal(title(r),'チャレンジの記録');assert(c.endsWith('\n\n次はステージ6を目指そう'),c);fits(c);
  r.g.state.cheats.godmode=true;r.tick(300);r.button('もう一度');r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:2,bestCombo:4,score:50,cheated:true});
  c=copy(r);assert.equal(title(r),'初めての記録 チート付き');assert(c.startsWith('今回ステージ：2\n今回コンボ：4\n（チート付き）\n\n通常\n')&&c.includes('\n\nチート付き\n最高ステージ：2'),c);fits(c);
  r.g.state.cheats.godmode=false;r.tick(300);r.button('もう一度');r.g.state.mode='kids';r.RYW.setMode('kids');r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:1,bestCombo:2,score:10,cheated:false});
  c=copy(r);assert.equal(title(r),'チャレンジの きろく');assert(c.startsWith('こんかい ステージ 1\nこんかい コンボ 2\n\nふつう\nさいこう ステージ 5')&&c.endsWith('つぎは ステージ 6 を めざそう'),c);
  // R162: a run that beats an earlier record still reads 記録更新！ without a goal line.
  r.tick(300);r.button('もう いちど');r.g.state.mode='adult';r.RYW.setMode('adult');r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:7,bestCombo:3,score:900,cheated:false});
  c=copy(r);assert.equal(title(r),'記録更新！');assert(c.startsWith('今回ステージ：7\n今回コンボ：3\n\n通常\n最高ステージ：7\n最高コンボ：20')&&!c.includes('目指そう'),c);fits(c);
  r.g.state.cheats.godmode=true;r.tick(300);r.button('もう一度');r.button('はじめる');r.shooterRuns.at(-1).cfg.onEnd({stage:4,bestCombo:4,score:90,cheated:true});
  c=copy(r);assert.equal(title(r),'記録更新！ チート付き');assert(c.includes('\n\nチート付き\n最高ステージ：4')&&!c.includes('目指そう'),c);fits(c);
  // R435: adult record lines put the number right after the kanji, as 「次はステージ13を目指そう」 (R420) does.
  assert(!/(ステージ|コンボ) \d/.test(c),'R435: '+c);
  // R476: adult record rows put a full-width colon between the label and the number.
  assert(/^今回ステージ：4\n今回コンボ：4\n/.test(c)&&!/(ステージ|コンボ)\d/.test(c),'R476: '+c);}
 result.push('R476: おとなモードのチャレンジの記録を「最高ステージ：12」「今回コンボ：0」の形にし、項目名と数字を分けた PASS');
 result.push('R435: おとなモードのチャレンジの記録で「最高ステージ 12」などの数字の前の空きを取り、「次はステージ13」と揃えた（こどもはそのまま） PASS');
 result.push('R125: おとなモードのチャレンジの結果の窓を漢字かな交じりで出し、こどもモードは ひらがなのまま PASS');
 // R149: the number people's art floats a small 1-4 over each head that never matched the sign; the rows above the head are not drawn.
 {const crop=JSON.parse(html.match(/SPRITE_CROP_TOP=\{numberperson:(\[[0-9,]+\])\}/)[1]);assert.equal(crop.length,4);
  const opaque=(d,y)=>{let n=0;for(let x=0;x<210;x++)if(d[(y*210+x)*4+3]>80)n++;return n;};
  // Frame 0 has no empty row between its digit and the hair, so only frames 1-3 check the gap.
  ['r0_c0','r0_c1','r1_c0','r1_c1'].forEach((f,i)=>{const {data}=pngPixels(path.join(root,'assets/numberperson/numberperson_'+f+'.png'));
   let above=0;for(let y=0;y<crop[i];y++)above+=opaque(data,y);assert(above>0,f+' has the floating digit above the crop line');
   if(i)assert.equal(opaque(data,crop[i]),0,f+' crop line '+crop[i]+' sits in the empty gap between digit and head');
   let below=0;for(let y=crop[i];y<crop[i]+12;y++)below+=opaque(data,y);assert(below>0,f+' head starts just under the crop line');});
  const r=await runtime();r.tick();r.g.debugStartChapter(3);const o=r.g.GAME_DATA.maps.neon.objects.find(x=>x.id==='neon_num1');r.g.debugWarp('neon',o.x,o.y+1.6);r.canvasCalls.length=0;r.tick(16);
  assert(r.canvasCalls.some(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)),'the sign still tells the number');}
 result.push('R149: ネオンのかずの人の頭の上の、札と合わない小さな数字を描かないようにした PASS');
 // R641: after ヒカクマオウ the dialogue says the numbers over the heads vanished (hikakuClear), so the signs are gone and the people talk about what they like.
 {const r=await runtime();r.tick();r.g.debugStartChapter(3);r.g.state.bosses.push('hikaku');r.g.state.flags.neonCleared=true;
  for(const o of r.g.GAME_DATA.maps.neon.objects.filter(x=>x.kind==='numberperson')){r.g.debugWarp('neon',o.x,o.y+1.6);r.canvasCalls.length=0;r.tick(16);
   assert(!r.canvasCalls.some(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)),o.id+': no number sign after the boss');
   assert(r.canvasCalls.some(c=>c[0]==='drawImage'&&String(c[1]).includes('numberperson')),o.id+' still stands there');
   const said=talk(r,'neon',o.x,o.y+1.1);assert(!/[0-9]/.test(said),o.id+' no longer talks about a number: '+said);r.dialogue();}}
 result.push('R641: ヒカクマオウの後、かずの人の頭の上の数字の札を消し、好きな物の話をするようにした PASS');
 // R240: the number sign floated 18px over the head, right under the street lamp's foot, so it read as the lamp's sign; its plate now ends just over the head.
 {const r=await runtime();r.tick();r.g.debugStartChapter(3);const crop=JSON.parse(html.match(/SPRITE_CROP_TOP=\{numberperson:(\[[0-9,]+\])\}/)[1]),files=['r0_c0','r0_c1','r1_c0','r1_c1'];
  for(const o of r.g.GAME_DATA.maps.neon.objects.filter(x=>x.kind==='numberperson')){r.g.debugWarp('neon',o.x,o.y+1.6);r.canvasCalls.length=0;r.tick(16);
   const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)).at(-1),img=r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).includes('numberperson_'+files[o.frame])).sort((p,q)=>Math.abs(p[2]+p[4]/2-txt?.[2])-Math.abs(q[2]+q[4]/2-txt?.[2]))[0];/* R651: two people share each frame now, so take the picture under this sign */
   assert(txt&&img,o.id+' and its sign are drawn');const headTop=img[3]+crop[o.frame]*img[5]/452,gap=headTop-(txt[3]+7);
   assert(gap>=4,o.id+': the sign plate ends over the head, not on the hair (gap '+gap.toFixed(1)+'px, R507)');
   // R603: the R592 tail (plate bottom to tip) hangs in that gap; R747: its tip stops 3 to 7px over the head (2px read as touching on a phone), so the tail is not hidden by the hair and the plate still sits on its person.
   const tail=Number(html.match(/SIGN_TAIL=(\d+)/)[1])-7;assert(tail>=12,'R603: the tail stays long enough to see ('+tail+'px)');assert(gap-tail>=3&&gap-tail<=7,o.id+': the tail tip stops just over the head (tip gap '+(gap-tail).toFixed(1)+'px, R603)');
   for(const l of r.g.GAME_DATA.maps.neon.objects.filter(x=>x.kind==='props'&&/light/.test(x.id)&&Math.abs(x.x-o.x)*48<12+[...o.sign].reduce((a,c)=>a+(/[0-9, ]/.test(c)?14:24),0)/2+8&&x.y<o.y))assert(txt[3]-25-(l.y*48+img[3]+img[5]-o.y*48)>=16,o.id+': the sign stays clear of the foot of '+l.id);}}
 result.push('R240: ネオンのかずの人の札を頭のすぐ上に下げ、街灯の札に見えないようにした PASS');
 // R241: BUG KING and カテイノジジョウ stand on legs but hung in the air; a soft shadow now lies under their feet, drawn before the boss picture.
 {const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');
  for(const id of ['bugking','kateino']){const m=sh.match(new RegExp('\\n    '+id+': \\{\\n[^\\n]*drawH: (\\d+)[^\\n]*feet: ([0-9.]+)'));assert(m,id+' has a feet shadow width');const half=Number(m[1])*Number(m[2]);assert(half>=60&&half<=100,id+' shadow half width '+half);}
  const body=(sh.match(/function drawBoss\(ctx, S, w\) \{[^]*?\n  \}\n/)||[''])[0],a=body.indexOf('drawFeetShadow(ctx, bx, b.y + (h / 2 - 4) * bsq.sy'),b=body.indexOf('drawSprite(ctx, S, d.sheet');
  assert(a>0&&b>a,'the shadow sits at the bottom of the picture and is drawn under the boss');
  for(const id of ['hikaku','zero'])assert(!new RegExp('\\n    '+id+': \\{\\n[^\\n]*feet:').test(sh),id+' floats and has no feet shadow');}
 result.push('R241: BUG KING と カテイノジジョウ の足元に影を描き、宙に浮いて見えないようにした PASS');
 // R763: カテイノジジョウ's black shadow vanished on ミナモ's dark stone bank, so like BUG KING (R283) it also gets a light under its feet.
 {const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');
  for(const id of ['bugking','kateino'])assert(new RegExp('\\n    '+id+': \\{\\n[^\\n]*feet: [0-9.]+, feetGlow: true').test(sh),id+' has a light under its feet');
  const body=(sh.match(/function drawBoss\(ctx, S, w\) \{[^]*?\n  \}\n/)||[''])[0];
  assert(body.indexOf('drawFeetGlow(')>0&&body.indexOf('drawFeetGlow(')<body.indexOf('drawSprite(ctx, S, d.sheet'),'the light is drawn under the boss picture');}
 result.push('R763: カテイノジジョウ の足元に光を足し、暗い石垣に貼り付いて見えないようにした PASS');
 // R777: BUG KING's side feet (picture x 55 and 295 of 349, about 23 of 288 above the bottom) hung above the flat ring that only the front foot reached (mobile-43).
 // Its ring is now a floor disc (feetRing [up, rx, ry] per drawH): the side feet must lie inside it and the front foot (bottom of the picture) near its front edge.
 {const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8'),m=sh.match(/\n    bugking: \{\n[^\n]*drawH: (\d+)[^\n]*feetRing: \[([0-9.]+), ([0-9.]+), ([0-9.]+)\]/);
  assert(m,'BUG KING has a floor disc under its feet');const h=Number(m[1]),up=h*Number(m[2]),rx=h*Number(m[3]),ry=h*Number(m[4]),s=h/288,cy=-4-up;
  for(const [fx,fy] of [[(55-174.5)*s,-(283-250)*s],[(295-174.5)*s,-(283-255)*s]]){const k=(fx/rx)**2+((fy-cy)/ry)**2;assert(k<1,'side foot '+fx.toFixed(0)+','+fy.toFixed(0)+' lies inside the disc ('+k.toFixed(2)+')');}
  assert(Math.abs(cy+ry)<=6,'the disc front edge ('+(cy+ry).toFixed(1)+') meets the front foot at the bottom of the picture');
  assert(/drawFeetGlow\(ctx, bx, gy, [^\n]*fr \? h \* fr\[1\]/.test(sh),'drawBoss passes the disc size to drawFeetGlow');}
 result.push('R777: BUG KING の足元の光を床の円にし、横の足も光の上に乗るようにした PASS');
 // R1469: カテイノジジョウ walked down onto ミナモ's river like a floor (mobile-48). Below the foot of the bank rings of water spread from its feet,
 // and its shadow and floor disc fade there. Above the line nothing is drawn, and only カテイノジジョウ in ミナモ wades.
 {const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');
  const src=(sh.match(/function drawWadeRipples\(ctx, x, footY, rx, t\) \{[^]*?\n  \}\n/)||[''])[0];assert(src,'drawWadeRipples exists');
  const mk=()=>{const c={n:0,save(){},restore(){},beginPath(){},stroke(){c.n++;},fill(){c.n++;},ellipse(x,y,a,b){c.maxRx=Math.max(c.maxRx||0,a);}};return c;};
  const f=new Function('MINAMO_WATER_Y',src+'\nreturn drawWadeRipples;')(650);
  let c=mk();f(c,400,640,89,1.2);assert(c.n===0,'nothing is drawn above the foot of the bank');
  c=mk();f(c,400,660,89,1.2);assert(c.n>=3,'rings are drawn in the water ('+c.n+')');assert(c.maxRx<=89*1.4,'rings stay near the feet ('+c.maxRx.toFixed(0)+')');
  const body=(sh.match(/function drawBoss\(ctx, S, w\) \{[^]*?\n  \}\n/)||[''])[0];
  assert(/var wade = w\.bossId === 'kateino' && S\.theme === 'minamo' \?/.test(body),'only カテイノジジョウ in ミナモ wades');
  assert(body.indexOf('drawWadeRipples(')>0&&body.indexOf('drawWadeRipples(')<body.indexOf('drawSprite(ctx, S, d.sheet'),'the rings lie under the boss picture');}
 result.push('R1469: カテイノジジョウ が川に下りた時、足もとに水の輪を出し、水の上に床があるように見えないようにした PASS');
 // R793: in the command battle BUG KING's side feet (picture x 55 and 295 of 349, y 250 and 255 of 288) hung above the flat shadow; its floor [up, rx, ry] raises and widens the shadow.
 // Every side foot must lie inside it at full size and at the smallest size (word card shown), with the 6px bob up or down, and the front edge must reach the front foot.
 {const ch1=scripts.find(s=>s.file==='v5/data/ch1.js').code,m=ch1.match(/bugking:\{name:'BUG KING'[^}]*?floor:\[(\d+),(\d+),(\d+)\]/);assert(m,'BUG KING has a floor shadow in the command battle');const [up,rx0,ry0]=m.slice(1).map(Number);
  assert(html.includes('const fl=def.floor||[0,120,20];ellipse(270,ep.bot-5-fl[0]*es,fl[1]*es,fl[2]*es,'),'drawBattle draws the enemy shadow from floor');
  for(const es of [1,120/260]){const s=275*es/349,cy=-5-up*es,rx=rx0*es,ry=ry0*es;for(const bob of [-6,0,6])for(const [fx,fy] of [[(55-174.5)*s,-(288-250)*s],[(295-174.5)*s,-(288-255)*s]]){const y=fy+bob,k=(fx/rx)**2+((y-cy)/ry)**2;assert(k<1,'side foot '+fx.toFixed(0)+','+y.toFixed(0)+' at size '+es.toFixed(2)+' lies on the shadow ('+k.toFixed(2)+')');}
   assert(cy+ry>=-(288-283)*s+6,'the shadow front edge reaches the front foot at size '+es.toFixed(2));}}
 result.push('R793: コマンド戦の BUG KING の影を上げて広げ、横の足も影に乗るようにした PASS');
 // R163: a grey spirit sat right of the head, on top of the hero standing there; then it moves to the left of the person.
 // R230: mother now stands by the home's wall where her spirit floats up, so this checks the delivery man, who has open air on both sides.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const o=r.g.GAME_DATA.maps.town.objects.find(x=>x.id==='delivery'),at=()=>r.g.spirits.find(s=>s.id==='delivery');
  r.g.debugWarp('town',o.x,o.y+2.5);r.tick(32);assert.equal(at().side,1,'away from the hero the spirit floats right');
  r.g.debugWarp('town',o.x+0.7,o.y);r.tick(32);assert(Math.abs(r.g.position.x/48-(o.x+0.7))<0.2,'hero stands right of the delivery man '+r.g.position.x);assert.equal(at().side,-1,'with the hero on the right the spirit moves left');
  {const sp=at(),h=r.g.position;assert(sp.x+22<=h.x-25||sp.x-22>=h.x+25||sp.y<=h.y-70,'the spirit box stays off the hero '+JSON.stringify([sp,h]));}
  r.g.debugWarp('town',o.x-0.7,o.y);r.tick(32);assert.equal(at().side,1,'with the hero on the left the spirit stays right');}
 result.push('R163: 主人公が人の右に立つと、守護霊を人の左に出し、主人公の頭にかぶせないようにした PASS');
 // R164: the grey spirit read as a smudge on the road and floated alone with its person off screen; now a pale halo at .7, and only with the person on screen.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const o=r.g.GAME_DATA.maps.town.objects.find(x=>x.id==='mother'),at=()=>r.g.spirits.find(s=>s.id==='mother');
  r.g.debugWarp('town',o.x,o.y+2.5);r.tick(32);const sp=at();assert.equal(sp.stage,'gray');assert(sp.halo,'the grey spirit has a halo');assert(sp.alpha>=.65&&sp.alpha<1,'grey stays see-through but readable '+sp.alpha);
  assert(/if\(stage==='gray'\)\{const halo=ctx\.createRadialGradient\([^}]*ctx\.fillRect\([^}]*ctx\.globalAlpha=GRAY_SPIRIT_ALPHA;\}/.test(html),'the halo is painted before the grey spirit at that alpha');
  r.g.debugBond('mother',2);r.tick(32);assert.equal(at().alpha,1);assert(!at().halo,'a colour spirit has no grey halo');r.g.debugBond('mother',0);r.tick(32);
  let hid=false;for(const dx of [6.5,-6.5,7,-7]){r.g.debugWarp('town',o.x+dx,o.y);r.tick(32);const c=r.g.camera;if(o.x*48+25<c.x||o.x*48-25>c.x+540){assert(!at(),'no spirit with its person off screen '+JSON.stringify([c,at()]));hid=true;break;}}
  assert(hid,'found a spot with the mother off screen');}
 result.push('R164: 灰色の守護霊にうすい光の輪を付けて見やすくし、人が画面の外にいる時は出さないようにした PASS');
 // R282: the grey spirit went near white on its pale halo; the grey copy is darkened (multiply) and gets a dark edge so its shape shows.
 {assert(/const GRAY_SPIRIT_SHADE='#[0-9a-f]{6}',GRAY_SPIRIT_EDGE='#[0-9a-f]{6}'/.test(html),'shade and edge colours are named');
  const fn=html.slice(html.indexOf('function greyFrame('),html.indexOf('function spiritOf('));
  assert(/globalCompositeOperation='saturation'[^]*globalCompositeOperation='multiply';x\.fillStyle=GRAY_SPIRIT_SHADE/.test(fn),'the grey is darkened after the saturation blend');
  assert(/fillStyle=GRAY_SPIRIT_EDGE[^]*cx\.drawImage\(e,dx,dy\)[^]*cx\.drawImage\(b,0,0\)/.test(fn),'the dark edge is drawn under the grey spirit');
  const lum=h=>{const n=parseInt(h.slice(1),16);return .299*(n>>16)+.587*(n>>8&255)+.114*(n&255);};
  const shade=html.match(/GRAY_SPIRIT_SHADE='(#[0-9a-f]{6})'/)[1],edge=html.match(/GRAY_SPIRIT_EDGE='(#[0-9a-f]{6})'/)[1];
  assert(lum(shade)<200&&lum(edge)<110,'white parts end up mid grey, the edge dark, against the pale halo #f4fbff');}
 result.push('R282: 灰色の守護霊を少し濃くし、ふちを付けて、光の輪の上で形が見えるようにした PASS');
 // R165: a guardian spirit (with its halo, anywhere in its bob) under the talk button turns the plate see-through too; the letters stay solid as R77 and R116 decided.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(!/#talk-btn\.idle\.behind\{[^}]*opacity/.test(html)&&!/#talk-btn\.behind\{[^}]*opacity/.test(html),'the letters never fade (R77)');
  const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;let under=0,miss=[];
  for(let x=2;x<=24;x++)for(let y=4;y<=32;y+=1){r.g.debugWarp('town',x,y);r.tick(16);r.tick(16);const c=r.g.camera,x1=c.x+540-22,y1=c.y+960-24,x0=x1-142,y0=y1-80;
   for(const s of r.g.spirits)if(s.x+34>x0&&s.x-34<x1&&s.y+6>y0&&s.y-60<y1){under++;if(!btn.classes.has('behind'))miss.push([x,y,s.id]);}}
  assert(under>0,'somewhere in town a spirit floats under the talk button');assert.deepEqual(miss,[],'the plate is see-through whenever a spirit is under it');}
 result.push('R165: 守護霊が「はなす」の後ろに来た時も、ボタンの地を薄くした PASS');
 // R166: the talk window is a little see-through; the walk help under it is hidden at once while someone talks, and comes back after.
 {assert(/\.walk-help\.talking\{opacity:0;transition:none\}/.test(html),'the walk help goes at once while someone talks');
  const r=await runtime();r.tick();r.click('start-btn');r.button('こどもモード');r.dialogue();r.click('naming-confirm');r.tick(16);
  const help=r.els.get('walk-help');assert(r.g.dialogue&&r.g.screen==='field','the welcome talk is open in the room');assert(!help.classes.has('learned'),'a new player still has the walk help');assert(help.classes.has('talking'),'the walk help is hidden under the welcome talk');
  r.dialogue();r.g.debugWin();r.tick(2100);while(r.g.dialogue){r.tick(16);assert(help.classes.has('talking'),'hidden under the after-battle talk too');r.dialogue();}r.tick(16);
  assert.equal(r.g.screen,'field');assert(!help.classes.has('talking'),'the walk help comes back when the talk ends');}
 result.push('R166: 会話の窓の下に「ドラッグで あるく」が透けて重ならないよう、話している間は消すようにした PASS');
 // R167: a summon's name plate sits under the word card; with a card up the art is shrunk (smoothly) just enough to start under the plate, without one it keeps its full size.
 {const src=n=>{const m=html.match(new RegExp('function '+n+'\\([^\\n]*'));assert(m,n+' exists');return m[0];};
  assert(/const nameY=summonNameY\(\);sprite\('summons',s\.frame,270,y,285,summonEaseH\(b\.cast,summonFitH\(s\.frame,nameY\)\),s\.name\);/.test(html),'the summon is sized after the plate is placed');
  assert(/\[[^\]]*'summons'\]\.includes\(name\)\)scanAlpha\(img,entry\)/.test(html),'summon frames get their top row measured on load');
  let frame,gameTime=0;const fn=new Function('frameFor','SUMMON_Y','clock',src('summonFitH')+'\n'+src('summonEaseH').replace(/gameTime/g,'clock()')+'\nreturn {summonFitH,summonEaseH};')(()=>frame,470,()=>gameTime);
  const s0=Math.min(285/339,300/342),tops=[4,25,83,100,140];
  for(const top of tops){frame={w:339,h:342,top:top/342};assert.equal(fn.summonFitH(0,185),300,'no word card: full size (top '+top+')');
   for(const nameY of [230,260,290]){const h=fn.summonFitH(0,nameY),s=Math.min(285/339,h/342),artTop=470-4-342*s*(1-top/342);
    if(s>s0*.6+1e-9)assert(artTop>=nameY+12+12-0.01,'R517: the art starts 12px under the plate '+[top,nameY,artTop]);else assert.equal(h,342*s0*.6,'never below 60%');}}
  frame={w:339,h:342};assert.equal(fn.summonFitH(0,260),300,'top not measured (file://, not loaded): same as before');frame=undefined;assert.equal(fn.summonFitH(0,260),300,'no frame: same as before');
  const c={};assert.equal(fn.summonEaseH(c,200),200,'starts at the first size');gameTime=16;const h1=fn.summonEaseH(c,300);assert(h1>200&&h1<230,'grows back smoothly, no jump '+h1);gameTime=2000;assert(Math.abs(fn.summonEaseH(c,300)-300)<0.01,'settles at full size');}
 result.push('R167: 召喚の名前の札がナオスライムのアンテナに重ならないよう、札の下に収まる大きさで描くようにした PASS');
 // R168: the noise band in town picks a row away from the hero and from the one they can talk to (and its name tag); with no free row it skips this time.
 {const src=n=>{const m=html.match(new RegExp('function '+n+'\\([^\\n]*'));assert(m,n+' exists');return m[0];};
  assert(/noiseBandY=noiseRow\(target\);/.test(html),'the band row comes from noiseRow');assert(/if\(m\.outside\)drawNoise\(target\);/.test(html),'the field passes the talk target');
  assert(/gameTime<noiseUntil&&noiseBandY>0/.test(html),'no band is drawn when no row was free');
  // R752: a hard-edged grey strip looked like a broken screen; the strip and its dots fade toward both edges.
  {const d=html.match(/function drawNoise\([^\n]*/)[0];assert(!/rect\(0,noiseBandY-22,W,44,/.test(d),'the noise band is not one hard-edged rect');assert(/1-Math\.abs\(r\+1\)\/22/.test(d)&&/1-Math\.abs\(d\)\/22/.test(d),'the noise band and its dots fade toward the edges');}
  const mk=(g,camera,signs=[])=>new Function('g','camera','TILE','H','dimensions','BIG','hudTop','fieldSignRects','const fieldFaceRows=[];'+src('noiseRow')+'\nreturn noiseRow;')(g,camera,48,960,o=>({w:o.w,h:o.h}),k=>k==='buildings',190,signs);
  for(let k=0;k<300;k++){const g={y:300+Math.random()*900},camera={y:Math.random()*400},t={x:5,y:(g.y+Math.random()*200-100)/48,w:60,h:90,kind:'npc'};
   const y=mk(g,camera)(t);if(y===-999)continue;assert(y>=180&&y<=540+180,'still inside the field '+y);
   const hy=g.y-camera.y,ty=t.y*48-camera.y;assert(y+22<hy-100||y-22>hy+30,'not across the hero '+[y,hy]);const top=ty-90-72;assert(y+22<top||y-22>(top<234?Math.max(ty+30,274):ty+30),'not across the target, its tag or the ▼ '+[y,ty]);}
  {let free=0;for(let k=0;k<200;k++){const y=mk({y:900},{y:400})({x:5,y:(900+30)/48,w:200,h:400,kind:'buildings'});if(y!==-999)free++;}assert(free>100,'a tall building only keeps its door part clear, the band still shows '+free);}
  const g={y:500},camera={y:100},full={x:0,y:0,w:0,h:0,kind:'npc'};const f=mk(g,camera);Object.assign(full,{y:(760+100)/48,h:800});assert.equal(f(full),-999,'no free row: no band');}
 result.push('R168: 町のノイズの帯が、主人公と話せる相手（名前の札も）の上を横切らないようにした PASS');
 // R175: the band also keeps clear of the words on signs (こうえん etc.) and the name tags drawn this frame (fieldSignRects).
 {assert(/function noiseRow\(target\)\{const keep=\[[^\n]*\.\.\.fieldSignRects\]/.test(html),'noiseRow keeps the sign rows clear');
  const src=n=>html.match(new RegExp('function '+n+'\\([^\\n]*'))[0];
  const mk=(g,camera,signs)=>new Function('g','camera','TILE','H','dimensions','BIG','hudTop','fieldSignRects','const fieldFaceRows=[];'+src('noiseRow')+'\nreturn noiseRow;')(g,camera,48,960,o=>({w:o.w,h:o.h}),k=>k==='buildings',190,signs);
  let shown=0;for(let k=0;k<300;k++){const a=180+Math.random()*500,signs=[[a,a+40],[a+200,a+230]];const y=mk({y:1400},{y:0},signs)(null);if(y===-999)continue;shown++;
   for(const [t,b] of signs)assert(y+22<t||y-22>b,'not across a sign '+[y,t,b]);}
  assert(shown>200,'the band still shows when signs leave free rows '+shown);
  // The park sign row in ミナモ (like mobile-26-chapter-2): the band never lands on it.
  for(let k=0;k<200;k++){const y=mk({y:1400},{y:0},[[230,270]])(null);assert(y===-999||y+22<230||y-22>270,'not across こうえん '+y);}}
 assert(/if\(name\)\{fieldSignRects\.push\(/.test(html)&&/if\(name&&!ASSET_COLS\[kind\]\)\{fieldSignRects\.push\(/.test(html),'R175: the names on stand-in pictures count as sign rows too');
 result.push('R175: 町のノイズの帯が、かんばんの字（こうえん など）の上も横切らないようにした PASS');
 // R784: on ミナモ arrival the band crossed the beam of the 公園・ミナモ boards above their words (mobile-35), since only the word row was kept clear.
 // A wooden board (SIGN_BOARD_TOP) now keeps its whole height clear, from the beam to the foot; other signs keep the word row.
 {const d=html.match(/function drawSign\([^\n]*/)[0],blk=d.match(/\{const bt=SIGN_BOARD_TOP\[[^\n]*?\]\);\}/);assert(blk&&/R784/.test(blk[0]),'drawSign keeps a wooden board clear from its beam');
  const SBT=new Function(html.match(/const SIGN_BOARD=[^;]*,(SIGN_BOARD_TOP=\{[^}]*\});/)[1].replace(/^SIGN_BOARD_TOP=/,'return '))(),top=SBT['props:11'];assert(top>0&&top<.5,'the park board top comes from the game '+top);
  const rectOf=(o,sy)=>{const fieldSignRects=[];new Function('o','sy','camera','dimensions','SIGN_BOARD_TOP','fieldSignRects',blk[0])(o,sy,{y:0},x=>({w:x.w,h:x.h}),SBT,fieldSignRects);return fieldSignRects[0];};
  const board={kind:'props',frame:11,foot:400,w:200,h:224},beam=board.foot-board.h*(1-top),r=rectOf(board,Math.round(board.foot-board.h*.484+9));
  assert(r[0]<=beam&&r[1]>=board.foot,'the kept rows run from the beam to the foot '+r+' beam '+beam);
  const np=rectOf({kind:'numberperson',frame:0,foot:400,w:60,h:76},300);assert.deepEqual(np,[270,319],'a number sign keeps its word row as before');
  const src=n=>html.match(new RegExp('function '+n+'\\([^\\n]*'))[0];
  const mk=signs=>new Function('g','camera','TILE','H','dimensions','BIG','hudTop','fieldSignRects','const fieldFaceRows=[];'+src('noiseRow')+'\nreturn noiseRow;')({y:1400},{y:0},48,960,o=>({w:o.w,h:o.h}),k=>k==='buildings',190,signs);
  for(let k=0;k<300;k++){const y=mk([r])(null);assert(y===-999||y+22<beam||y-22>board.foot,'the band does not cross the board '+y);}}
 result.push('R784: 町のノイズの帯が、公園・ミナモの木の看板の上の横木も横切らないようにした PASS');
 // R177: when a person sits under the talk button, the button steps up (96px, R247: one step only) to a spot with nobody under it and off the hero; the plate still turns see-through (R107).
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(/#talk-btn\{transition:[^}]*translate /.test(html),'the button slides when it steps up');
  const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;let lifted=0,behind=0,bad=[];
  for(const map of ['neon','town'])for(let x=2;x<=26;x++)for(let y=4;y<=36;y++){r.g.debugWarp(map,x,y);r.tick(16);const tf=btn.style.translate||'',b=btn.classes.has('behind');behind+=b;
   if(tf){lifted++;const n=Number((tf.match(/^0 (-?\d+)px$/)||[])[1]);if(n!==-96)bad.push([map,x,y,tf,b]);}}
  assert(behind>0&&lifted>0,'somewhere the button steps up off a person: '+lifted+' / '+behind);assert.deepEqual(bad,[],'it steps up only by one of the fixed steps (translate, so button:active can still press it down)');
  {let jumps=0,frames=0;for(const map of ['neon','town'])for(let x=2;x<=26;x+=3)for(let y=4;y<=36;y+=3){r.g.debugWarp(map,x,y);for(let i=0;i<80;i++)r.tick(16);const a=btn.style.translate||'';for(let i=0;i<20;i++){r.tick(16);frames++;if((btn.style.translate||'')!==a)jumps++;}}assert(jumps*50<frames,'standing still, the button stays where it went (only a walking person can move it): '+jumps+' / '+frames);}
  r.g.debugWarp('room',5,5);r.tick(16);assert(/^0 \d+px$/.test(btn.style.translate||'')&&btn.classes.has('edge')&&!btn.classes.has('behind'),'in the room the button does not step up; it only goes down under the floor edge (R745): '+btn.style.translate);}
 result.push('R177: 「はなす」ボタンの下に人がいる時は、ボタンが上の空いた所へずれる PASS');
  // R745: in a room the floor's bottom edge ran through the talk button. The button now gets class edge (64px tall) and goes down so its top is 10px under the edge, and its bottom stays 8px or more above the stage bottom. Outside maps never do this.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(/\.bottom-bar #talk-btn\.edge\{min-height:64px/.test(html),'the edge button is 64px tall, still a large touch target');
  const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;r.g.debugWarp('room',5,5);r.tick(16);
  const n=Number(((btn.style.translate||'').match(/^0 (-?\d+)px$/)||[])[1]);const edge=r.g.GAME_DATA.maps.room.h*48+190+12;const top=n+960-24-64,gap=top-edge;assert(btn.classes.has('edge')&&top===Math.min(edge+16,960-8-64),'in the room the button top goes 16px under the floor edge, or as low as the 8px bottom margin lets it (R795): top '+top+' edge '+edge);
  assert(gap>=14,'R795: in the room the button keeps 6px or more clear of the 8px floor rim (was 2px): gap '+gap+' edge '+edge);
  const town=r.g.GAME_DATA.maps.town;r.g.debugWarp('town',town.spawn[0],town.spawn[1]);r.tick(16);assert(!btn.classes.has('edge'),'outside the button keeps its full height');
  assert(/edge\+10\+TALK_EDGE_H<=H-8/.test(html)&&/gap=Math\.min\(TALK_EDGE_GAP,H-8-TALK_EDGE_H-edge\)/.test(html),'the button keeps 8px or more above the stage bottom');}
 result.push('R745: 部屋と塔で「話す」ボタンが床の下端の線にまたがらず、線の下の暗い帯に収まる PASS');
 // R188: at the start of chapter 3 (mobile-29) the only step with no margin around it was free of lamps, yet the button went to a step on a lamp; a step clear of things and lamps now wins.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;const TALL=/(^|_)(light|signal|pole|post|machine)\d*$/;
  r.g.debugStartChapter(3);for(let i=0;i<40&&(r.g.dialogue||r.g.modal);i++){if(r.g.dialogue)r.dialogue();else r.tick(400);}for(let i=0;i<60;i++)r.tick(16);
  const n=Number(((btn.style.translate||'').match(/^0 (-?\d+)px$/)||[])[1])||0,cam=r.g.camera,x1=cam.x+540-22,x0=x1-142,y1=cam.y+960-24+n,y0=y1-80;
  const lamp=r.g.GAME_DATA.maps[r.g.map].objects.find(o=>o.kind==='props'&&TALL.test(o.id)&&o.x*48+o.w*.3>x0&&o.x*48-o.w*.3<x1&&o.y*48>y0&&o.y*48-o.h*.8<y1);
  assert(!lamp,'at the start of chapter 3 the talk button does not sit on '+(lamp&&lamp.id)+' (lift '+n+')');}
 result.push('R188: 3章の始めで、ずれた「はなす」ボタンが街灯に乗らない PASS');
 // R247: at the start of chapters 1 and 3 (mobile-25/28) the button went up 192px onto the park sign and the road; it now steps up at most one step and stays near the bottom-right corner.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;const seen=[];
  for(const ch of [1,3]){r.g.debugStartChapter(ch);for(let i=0;i<40&&(r.g.dialogue||r.g.modal);i++){if(r.g.dialogue)r.dialogue();else r.tick(400);}for(let i=0;i<60;i++)r.tick(16);seen.push(btn.style.translate||'');}
  for(const map of ['neon','town','minamo'])for(let x=2;x<=26;x+=2)for(let y=4;y<=36;y+=2){r.g.debugWarp(map,x,y);for(let i=0;i<20;i++)r.tick(16);seen.push(btn.style.translate||'');}
  const high=seen.filter(t=>t&&t!=='0 -96px');assert.deepEqual(high,[],'the talk button never goes higher than one 96px step');}
 result.push('R247: 「はなす」ボタンが、上へずれても1段（96px）までで、画面の真ん中に浮かない PASS');
 // R248: outdoors the map ends above the bottom bar, so the ミナモ road stopped in a flat band behind the はなす button (mobile-26). ground() now repeats the edge rows past the map.
 {const src=(html.match(/function ground\(m\)\{.*/)||[''])[0];assert(src,'ground() is in index.html');const rects=[];
  const tallSrc=['roadWide','roadUp','roadTall'].map(f=>(html.match(new RegExp('function '+f+'\\(T,x,y\\)\\{.*'))||[''])[0]).join('\n')+'\nfunction questRowDash(){return false;}';assert(['roadWide','roadUp','roadTall'].every(f=>tallSrc.includes('function '+f+'(')),'roadWide(), roadUp() and roadTall() are in index.html');
  const ground=new Function('rect','rim','roomColors','TILE','hudTop','HUD_BOTTOM','gameTime',roomWindowSrc()+tallSrc+'\nreturn '+src.replace(/;?$/,''))((x,y,w,h,c)=>rects.push([x,y,w,h,c]),()=>{},()=>({}),48,190,130,0);
  const rt=await runtime(),m=rt.g.GAME_DATA.maps.minamo,road='#5e7275',col=14*48,bottom=m.h*48;ground(m);
  for(let y=bottom;y<bottom+130;y+=48)assert(rects.some(r=>r[0]===col&&r[1]===y&&r[4]===road),'the road at x 14 goes on below the map bottom (y '+y+')');
  assert(rects.some(r=>r[0]===col+46&&r[1]>=bottom&&r[4]==='#d8d6af'),'its centre dashes go on too (R751: on the middle line of the 2-wide road, x '+(col+46)+')');
  assert(rects.some(r=>r[1]<0&&r[1]>-48&&r[4]==='#6d9c7e')&&rects.some(r=>r[1]<-144&&r[4]==='#6d9c7e'),'the grass tufts of the first row go on above it, up to under the top HUD');
  rects.length=0;const room=rt.g.GAME_DATA.maps.room;ground(room);assert(rects.every(r=>r[1]>=0&&r[1]<room.h*48),'rooms keep their walls: nothing drawn outside the room');assert(rects.some(r=>r[4]==='#152e46'&&r[1]>=0&&r[1]+r[3]<=96),'the own room window sits on the wall (above y 96)');}
 result.push('R248: 外の地図で、道や地面が下のボタンの帯の手前で途切れない PASS');
 // R760: the park sandbox was a flat beige square with one dot per tile, so it read as an empty framed box (mobile-33). Each sand tile now has grains, some a small heap, all inside the 8px rim.
 {const src=(html.match(/function ground\(m\)\{.*/)||[''])[0];const tallSrc=['roadWide','roadUp','roadTall'].map(f=>(html.match(new RegExp('function '+f+'\\(T,x,y\\)\\{.*'))||[''])[0]).join('\n')+'\nfunction questRowDash(){return false;}';
  let rects=[];const ground=new Function('rect','rim','roomColors','TILE','hudTop','HUD_BOTTOM','gameTime',roomWindowSrc()+tallSrc+'\nreturn '+src.replace(/;?$/,''))((x,y,w,h,c)=>rects.push([x,y,w,h,c]),()=>{},()=>({}),48,190,130,0);
  const rt=await runtime(),m=rt.g.GAME_DATA.maps.town;ground(m);const sand=[];m.tiles.forEach((row,y)=>[...row].forEach((t,x)=>{if(t===':')sand.push([x,y]);}));assert(sand.length>=4,'the town has a sandbox');let heaps=0;
  for(const [x,y] of sand){const px=x*48,py=y*48,inner=rects.filter(r=>r[0]>=px&&r[1]>=py&&r[0]+r[2]<=px+48&&r[1]+r[3]<=py+48&&!(r[2]===48&&r[3]===48));
   assert(inner.length>=5,'sand tile ('+x+','+y+') has at least 5 grains, got '+inner.length);for(const r of inner)assert(r[0]>=px+8&&r[1]>=py+8&&r[0]+r[2]<=px+38&&r[1]+r[3]<=py+38,'sand tile ('+x+','+y+') keeps its grains and heap inside the 8px rim: '+r.join(','));if(inner.some(r=>r[4]==='#e4d9ad'))heaps++;}
  const rows={};for(const [x,y] of sand){const px=x*48,py=y*48;(rows[y]??=new Set()).add(rects.filter(r=>r[0]>=px+8&&r[1]>=py+8&&r[0]+r[2]<=px+40&&r[1]+r[3]<=py+40).map(r=>(r[0]-px)+':'+(r[1]-py)).sort().join('|'));}
  for(const [y,set] of Object.entries(rows))if(sand.filter(s=>s[1]===+y).length>1)assert(set.size>1,'the sand tiles in row '+y+' do not all repeat one grain layout');
  assert(heaps>=1&&heaps<sand.length,'some sand tiles, not all, have a small heap ('+heaps+' of '+sand.length+')');}
 result.push('R760: 公園の砂場の砂に、粒と小さな山があり、枠の内側に収まっている PASS');
 // R249: the inner column of the 4-wide town road got an east-west dash every third row too, crossing the north-south dash into a "+" (mobile-16).
 {const src=(html.match(/function ground\(m\)\{.*/)||[''])[0],tallSrc=['roadWide','roadUp','roadTall'].map(f=>(html.match(new RegExp('function '+f+'\\(T,x,y\\)\\{.*'))||[''])[0]).join('\n')+'\nfunction questRowDash(){return false;}';const rects=[];
  const ground=new Function('rect','rim','roomColors','TILE','hudTop','HUD_BOTTOM','gameTime',roomWindowSrc()+tallSrc+'\nreturn '+src.replace(/;?$/,''))((x,y,w,h,c)=>rects.push([x,y,w,h,c]),()=>{},()=>({}),48,190,130,0);
  const rt=await runtime();
  for(const name of ['town','minamo','neon']){const m=rt.g.GAME_DATA.maps[name];if(!m||!m.outside)continue;rects.length=0;ground(m);const dash=rects.filter(r=>r[4]==='#d8d6af');
   const plus=dash.filter(v=>v[2]===4&&dash.some(h=>h[3]===4&&h[0]<=v[0]+v[2]&&h[0]+h[2]>=v[0]&&h[1]<=v[1]+v[3]&&h[1]+h[3]>=v[1]));/* R751: any east-west dash touching a north-south dash, wherever the north-south dash sits in its tile */assert.deepEqual(plus.slice(0,3),[],name+': no "+" where the two dashes cross in one tile');
   assert(dash.some(r=>r[3]===4),name+': east-west roads keep their centre dashes');
   // R590: east-west dashes moved from rows divisible by 3 to each east-west road's middle row, so this checks every row, not only y%3===0.
   const T=(x,y)=>m.tiles[y]?.[x];for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){if(T(x,y)!=='='||x%2||T(x-1,y)!=='='||T(x+1,y)!=='=')continue;let w=1;for(let d=1;T(x-d,y)==='=';d++)w++;for(let d=1;T(x+d,y)==='=';d++)w++;
    const has=dash.some(r=>r[3]===4&&r[0]===x*48+6&&r[1]+2>=y*48&&r[1]+2<(y+1)*48);/* R753: any east-west dash on this tile's rows, wherever it sits in the tile */
    if(w<=4)assert(!has,name+': no east-west dash inside the narrow north-south road ('+x+','+y+')');}
   for(let y=0;y<m.h;y++)if(m.tiles[y]&&/^=+$/.test(m.tiles[y])&&T(0,y-1)!=='=')assert(dash.some(r=>r[3]===4&&r[1]>=y*48&&r[1]<(y+4)*48),name+': the east-west road from row '+y+' keeps its centre dashes');}}
 result.push('R249: 町の太い道の真ん中に「＋」の印が出ない PASS');
 // R590: the north-south centre dashes ran on through the crossings, and the lower road of ミナモ (rows 28-29) had no centre line.
 {const src=(html.match(/function ground\(m\)\{.*/)||[''])[0],helpers=['roadWide','roadUp','roadTall'].map(f=>(html.match(new RegExp('function '+f+'\\(T,x,y\\)\\{.*'))||[''])[0]).join('\n')+'\nfunction questRowDash(){return false;}';const rects=[];
  const ground=new Function('rect','rim','roomColors','TILE','hudTop','HUD_BOTTOM','gameTime',roomWindowSrc()+helpers+'\nreturn '+src.replace(/;?$/,''))((x,y,w,h,c)=>rects.push([x,y,w,h,c]),()=>{},()=>({}),48,190,130,0);
  const rt=await runtime();
  for(const name of ['town','minamo','neon']){const m=rt.g.GAME_DATA.maps[name];rects.length=0;ground(m);const dash=rects.filter(r=>r[4]==='#d8d6af');const T=(x,y)=>m.tiles[y]?.[x];
   const full=y=>/^=+$/.test(m.tiles[y]||'');
   for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){if(T(x,y)!=='=')continue;let up=0,down=0;while(T(x,y-up-1)==='=')up++;while(T(x,y+down+1)==='=')down++;
    const crossing=full(y)&&up+down+1>4,at=dash.filter(r=>r[0]>=x*48&&r[0]<(x+1)*48&&r[1]>=y*48&&r[1]<(y+1)*48);
    if(crossing)assert.deepEqual(at,[],name+': no centre dash inside the crossing at ('+x+','+y+')');}
   for(let y=0;y<m.h;y++)if(full(y)&&!full(y-1)){let v=1;while(full(y+v))v++;const row=y+Math.floor(v/2),midY=v*24-(row-y)*48;/* R753: the row holding the road's middle line */
    for(let x=1;x<m.w-1;x++){if(x%2)continue;let up=0,down=0;while(T(x,row-up-1)==='=')up++;while(T(x,row+down+1)==='=')down++;if(up+down+1>4)continue;
     assert(dash.some(r=>r[3]===4&&r[0]===x*48+6&&r[1]===row*48+midY-2),name+': the east-west road at rows '+y+'-'+(y+v-1)+' has its centre dash at ('+x+','+row+')');}}
   // the north-south dashes stay everywhere outside the crossings
   // R751: on the road's own middle line, so the tile checked is the one holding that middle
   for(let y=1;y<m.h-1;y++)for(let x=0;x<m.w;x++){if(y%2||T(x,y)!=='='||T(x,y-1)!=='='||T(x,y+1)!=='='||full(y))continue;let l=0,rr=0;while(l<4&&T(x-l-1,y)==='=')l++;while(rr<4&&T(x+rr+1,y)==='=')rr++;const mid=(l+rr+1)*24-l*48;if(mid<0||mid>=48||l+rr+1>4)continue;
    assert(dash.some(r=>r[2]===4&&r[0]===x*48+mid-2&&r[1]===y*48+6),name+': the north-south road keeps its centre dash at ('+x+','+y+')');}}}
 result.push('R590: 道の真ん中の白い線が交差点の中を通らず、どの横の道にも真ん中の線がある PASS');
 // R751: the north-south centre dash ran 24px left of the road's middle on the 2-wide roads of ミナモ and ネオン and the 4-wide town road (mobile-32, mobile-38).
 {const src=(html.match(/function ground\(m\)\{.*/)||[''])[0],helpers=['roadWide','roadUp','roadTall'].map(f=>(html.match(new RegExp('function '+f+'\\(T,x,y\\)\\{.*'))||[''])[0]).join('\n')+'\nfunction questRowDash(){return false;}';const rects=[];
  const ground=new Function('rect','rim','roomColors','TILE','hudTop','HUD_BOTTOM','gameTime',roomWindowSrc()+helpers+'\nreturn '+src.replace(/;?$/,''))((x,y,w,h,c)=>rects.push([x,y,w,h,c]),()=>{},()=>({}),48,190,130,0);
  const rt=await runtime();
  for(const [name,l,r] of [['town',13,16],['minamo',14,15],['neon',14,15]]){const m=rt.g.GAME_DATA.maps[name];rects.length=0;ground(m);
   const ns=rects.filter(q=>q[4]==='#d8d6af'&&q[2]===4&&q[0]>=l*48-4&&q[0]<(r+1)*48);assert(ns.length>=3,name+': the north-south road has centre dashes ('+ns.length+')');
   const middle=(l+r+1)*24;assert(ns.every(q=>q[0]+2===middle),name+': every north-south dash sits on the road middle x '+middle+' ('+[...new Set(ns.map(q=>q[0]+2))].join(',')+')');}}
 result.push('R751: 縦の道の真ん中の白い線が、道の真ん中にある PASS');
 // R753: the east-west centre dash ran 24px above the road's middle on the 2-tall roads of ミナモ and ネオン (mobile-29, mobile-37).
 {const src=(html.match(/function ground\(m\)\{.*/)||[''])[0],helpers=['roadWide','roadUp','roadTall'].map(f=>(html.match(new RegExp('function '+f+'\\(T,x,y\\)\\{.*'))||[''])[0]).join('\n')+'\nfunction questRowDash(){return false;}';const rects=[];
  const ground=new Function('rect','rim','roomColors','TILE','hudTop','HUD_BOTTOM','gameTime',roomWindowSrc()+helpers+'\nreturn '+src.replace(/;?$/,''))((x,y,w,h,c)=>rects.push([x,y,w,h,c]),()=>{},()=>({}),48,190,130,0);
  const rt=await runtime();let checked=0;
  for(const name of ['town','minamo','neon']){const m=rt.g.GAME_DATA.maps[name];if(!m||!m.outside)continue;rects.length=0;ground(m);const full=y=>/^=+$/.test(m.tiles[y]||'');
   for(let y=0;y<m.h;y++)if(full(y)&&!full(y-1)){let v=1;while(full(y+v))v++;if(v>4)continue;const middle=(2*y+v)*24;
    const ew=rects.filter(q=>q[4]==='#d8d6af'&&q[3]===4&&q[1]>=y*48-4&&q[1]<(y+v)*48);assert(ew.length>=3,name+': the east-west road at rows '+y+'-'+(y+v-1)+' has centre dashes ('+ew.length+')');
    assert(ew.every(q=>q[1]+2===middle),name+': every east-west dash of rows '+y+'-'+(y+v-1)+' sits on the road middle y '+middle+' ('+[...new Set(ew.map(q=>q[1]+2))].join(',')+')');if(v===2)checked++;}}
  assert(checked>=2,'at least two 2-tall east-west roads were checked ('+checked+')');}
 result.push('R753: 横の道の真ん中の白い線が、道の真ん中にある PASS');
 // R250: the summon's name plate (top at nameY-32) leaves a 12px gap under the word card instead of 2px; with no card it stays at 185.
 {const m=html.match(/function summonNameY\(\)\{[^\n]*/);assert(m,'summonNameY exists');assert(/const SUMMON_PLATE_GAP=12;/.test(html),'the gap is named');
  const mk=(hidden,top,hgt,cur)=>new Function('$','wordCurrent','SUMMON_PLATE_GAP',m[0]+'\nreturn summonNameY();')(()=>({hidden,style:{top:top+'px'},offsetHeight:hgt}),cur,12);
  assert.equal(mk(true,100,96,{}),185,'no card: same place');assert.equal(mk(false,100,96,null),185,'no word: same place');
  for(const [top,hgt] of [[100,96],[108,110],[60,80]]){const y=mk(false,top,hgt,{});assert(y-32>=top+hgt+12,'plate starts 12px under the card '+[top,hgt,y]);assert(y-32<=top+hgt+13,'and not far below '+y);}}
 result.push('R250: 召喚の名前の札が、ことばのカードの12px下にある PASS');
 // R191: in ヒダマリちょう (mobile-16) every lamp-free step had a person, so the button still went onto a lamp; a step on a tall prop is now never taken, and the button stays down, see-through.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;const TALL=/(^|_)(light|signal|pole|post|machine)\d*$/;let lifted=0,lifted178=0,onProp178=0;const onProp=[];
  for(const map of ['neon','town','minamo'])for(let x=2;x<=26;x+=2)for(let y=4;y<=36;y+=2){if(!r.g.GAME_DATA.maps[map])continue;r.g.debugWarp(map,x,y);for(let i=0;i<40;i++)r.tick(16);const n=Number(((btn.style.translate||'').match(/^0 (-?\d+)px$/)||[])[1]);if(!n)continue;lifted++;
   const cam=r.g.camera,x1=cam.x+540-22,x0=x1-142,y1=cam.y+960-24+n,y0=y1-80;
   // R851: R178 swept the same neon and town steps (same runtime start, 40 ticks each) in its own runtime; its count is now kept here so the walk is done once.
   if(map!=='minamo'){lifted178++;if(r.g.GAME_DATA.maps[map].objects.some(o=>o.kind==='props'&&TALL.test(o.id)&&o.x*48+o.w*.3>x0&&o.x*48-o.w*.3<x1&&o.y*48>y0&&o.y*48-o.h*.8<y1))onProp178++;}
   const o=r.g.GAME_DATA.maps[map].objects.find(o=>o.kind==='props'&&TALL.test(o.id)&&o.x*48+o.w*.3>x0&&o.x*48-o.w*.3<x1&&o.y*48>y0&&o.y*48-o.h*.9<y1);if(o)onProp.push([map,x,y,n,o.id].join(':'));}
  assert(lifted178>0,'R178: the button still steps up somewhere in neon and town');assert(onProp178*10<=lifted178,'R178: a lifted button rarely sits on a lamp post or other tall prop: '+onProp178+' / '+lifted178);
  assert(lifted>0,'the button still steps up somewhere');assert.deepEqual(onProp.slice(0,5),[],'a lifted button never sits on a lamp post or other tall prop ('+onProp.length+' / '+lifted+')');
  r.g.debugWarp('town',15,18);for(let i=0;i<40;i++)r.tick(16);assert.equal(btn.style.translate||'','','at the crossing of mobile-16 the button stays down instead of going onto the lamp');assert(btn.classes.has('behind'),'and its plate is see-through over the person there (R107)');}
 result.push('R191: ずれた「はなす」ボタンが街灯・信号・電柱・じはんきの上に乗らない（乗るなら下のまま透ける） PASS');
 result.push('R178: ずれた「はなす」ボタンが、街灯・信号・電柱・じはんきの上にもなるべく乗らない PASS');
 // R189: arriving in ミナモ (mobile-27-chapter-2-play) the hero stood squeezed between the bus stop sign and a street lamp; every spawn now keeps a tall prop at least a tile away, on a free spot.
 {const r=await runtime();r.tick();const TALL=/(^|_)(light|signal|pole|post|machine|bus|sign)\d*$/,close=[];
  const stops=[];JSON.stringify(r.g.GAME_DATA.events,(k,v)=>{if(v&&Array.isArray(v.stops))for(const s of v.stops)if(s.at)stops.push([s.map,...s.at]);return v;});
  const spots=[...Object.entries(r.g.GAME_DATA.maps).filter(([,m])=>m.spawn).map(([id,m])=>[id,...m.spawn]),...stops];
  assert(stops.some(s=>s[0]==='minamo'),'the bus stop list reaches ミナモ');
  for(const [id,sx,sy] of spots){const m=r.g.GAME_DATA.maps[id];
   for(const o of m.objects)if(o.kind==='props'&&TALL.test(o.id)&&Math.abs(o.x-sx)<1&&Math.abs(o.y-sy)<1.6)close.push(id+':'+o.id);
   r.g.debugWarp(id,sx,sy);r.tick(16);assert(!r.g.debugBlocked(sx*48,sy*48),id+' arrival '+[sx,sy]+' is on a free spot');}
  assert.deepEqual(close,[],'no lamp, sign or bus stop right next to where the hero appears');}
 result.push('R189: ミナモちょうに着いた時、主人公がバスていと街灯の間にはさまらない PASS');
 // R180: when a person (the police officer in ヒダマリ, desktop-24) stands behind the メニュー button, the button turns see-through like the talk button, and stays solid elsewhere.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  assert(/#menu-btn\.behind\{[^}]*background:#244a50[0-9a-f]{2}[^}]*text-shadow:-2px -2px #173e3c/.test(html),'the see-through menu button keeps a dark outline on its word');
  assert(/coverMenuBtn\(m,drawables\)/.test(html),'the field checks what is behind the menu button every frame');
  const btn=r.els.get('menu-btn');let behind=0,solid=0,wrong=[];
  for(const map of ['town','minamo','neon'])for(let x=2;x<=26;x+=1)for(let y=4;y<=36;y+=1){r.g.debugWarp(map,x,y);r.tick(16);const b=btn.classes.has('behind');b?behind++:solid++;
   const cam=r.g.camera,x0=cam.x+386,x1=cam.x+520,y0=cam.y+24,y1=cam.y+84;
   const person=r.g.GAME_DATA.maps[map].objects.some(o=>/^(people|npc|numberperson)/.test(o.kind)&&o.x*48+20>x0&&o.x*48-20<x1&&o.y*48>y0+10&&o.y*48-60<y1-10);
   if(person&&!b)wrong.push([map,x,y]);}
  assert(behind>0&&solid>behind,'the button is see-through only sometimes: '+behind+' / '+solid);assert(wrong.length<=behind/10,'a person well inside the button rarely leaves it solid: '+JSON.stringify(wrong.slice(0,5)));
  r.g.debugWarp('room',5,9);r.tick(16);assert(!btn.classes.has('behind'),'in the room with nobody behind it the button stays solid');}
 result.push('R180: 「メニュー」ボタンの後ろに人がいる時、ボタンが透けて人が見える PASS');
 // R184: at the ネオン start the quest arrow pointed left at nz1 (off screen) while nz3 stood in view just below (mobile-29). A noise on screen now wins over a nearer hidden one.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();r.g.debugWarp('neon',15,13.6);r.tick(16);r.tick(16);
  const q=r.els.get('quest').textContent;assert(/↓/.test(q),'the arrow points down at the noise in view: '+q);
  r.g.debugWarp('neon',9,13);r.tick(16);r.tick(16);assert(/↓/.test(r.els.get('quest').textContent),'standing above nz1 the arrow still points at it: '+r.els.get('quest').textContent);}
 result.push('R184: ネオンの道しるべの矢印が、画面の外の敵より画面に見えている敵を指す PASS');
 // R398: at x 9 the popup nz1 swung into the left edge of the ネオン arrival view, half cut off, and the arrow ← pointed at it (mobile-28).
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon;r.g.debugWarp('neon',m.spawn[0],m.spawn[1]);r.tick(16);
  const nz1=m.enemies.find(e=>e.id==='nz1');let edge=-1e9,arrows=new Set();
  for(let i=0;i<300;i++){r.tick(50);const p=r.g.enemyPos('nz1');edge=Math.max(edge,p.x+30-r.g.camera.x);arrows.add((r.els.get('quest').textContent.match(/[←→↑↓]/)||[''])[0]);}
  assert(edge<0,'nz1 stays outside the left edge of the arrival view: '+edge.toFixed(1));assert(!arrows.has('←')&&arrows.has('↓'),'the arrow never points left at the cut-off nz1, and points down at the vacuum: '+[...arrows]);
  assert.equal(m.tiles[Math.floor(nz1.y)][Math.floor(nz1.x)],'+','nz1 lives on the sidewalk');}
 result.push('R398: ネオンに着いた時、左端で半分切れたノイズを矢印が指さない PASS');
 // R1305: at x 21 the loading noise nz2 swung into the right edge of the ネオン arrival view, half cut off (mobile-37).
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon;r.g.debugWarp('neon',m.spawn[0],m.spawn[1]);r.tick(16);
  const nz2=m.enemies.find(e=>e.id==='nz2');let edge=1e9,moved=0,x0=r.g.enemyPos('nz2').x;
  for(let i=0;i<300;i++){r.tick(50);const p=r.g.enemyPos('nz2');edge=Math.min(edge,p.x-30-r.g.camera.x);moved=Math.max(moved,Math.abs(p.x-x0));}
  assert(edge>540,'nz2 stays outside the right edge of the arrival view: '+edge.toFixed(1));assert(moved>10,'nz2 still walks: '+moved.toFixed(1));
  for(const x of [nz2.x-1.5,nz2.x+1.5])assert.equal(m.tiles[Math.floor(nz2.y)][Math.floor(x)],'+','nz2 swing stays on the sidewalk at x '+x);}
 result.push('R1305: ネオンに着いた時、右端で半分切れたノイズが写らない PASS');
 // R425: the vacuum nz3 swung down past the bottom of the ネオン arrival view beside the 話す button, and while it was low the arrow turned → to nz2 off screen.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon;r.g.debugWarp('neon',m.spawn[0],m.spawn[1]);r.tick(16);
  let low=-1e9,right=-1e9,arrows=new Set();
  for(let i=0;i<300;i++){r.tick(50);const p=r.g.enemyPos('nz3');low=Math.max(low,p.y-r.g.camera.y);right=Math.max(right,p.x+28-r.g.camera.x);arrows.add((r.els.get('quest').textContent.match(/[←→↑↓]/)||[''])[0]);}
  assert(low<=960-40,'the vacuum feet stay well inside the bottom of the arrival view: '+low.toFixed(1));assert(right<540-22-142,'the vacuum never walks behind the talk button: '+right.toFixed(1));assert.deepEqual([...arrows],['↓'],'the arrow keeps pointing down at the vacuum: '+[...arrows]);}
 result.push('R425: ネオンに着いた時、掃除機のノイズが画面の下で切れず、矢印は下を指したまま PASS');
 // R579: after a step left the camera moved with the hero, the vacuum stood right above the 調べる button and its feet sank into it (mobile-38).
 // The button's top is about 856px down the 960px stage (390x844 phone), so the feet must stay above that line wherever the camera is sideways.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon;r.g.debugWarp('neon',m.spawn[0]-1,m.spawn[1]);r.tick(16);
  let low=-1e9,arrows=new Set();for(let i=0;i<300;i++){r.tick(50);const p=r.g.enemyPos('nz3');low=Math.max(low,p.y-r.g.camera.y);arrows.add((r.els.get('quest').textContent.match(/[←→↑↓]/)||[''])[0]);}
  assert.deepEqual([...arrows],['↓'],'one step left, the arrow keeps pointing down at the vacuum: '+[...arrows]);
  assert(low<=856-6,'the vacuum feet stay above the talk button top: '+low.toFixed(1));
  const nz3=m.enemies.find(e=>e.id==='nz3');for(const y of [nz3.y-1.5,nz3.y+1.5])assert.equal(m.tiles[Math.floor(y)][Math.floor(nz3.x)],'+','the vacuum swing stays on the sidewalk at y '+y);}
 result.push('R579: ネオンで一歩左へ歩いても、掃除機のノイズの足が「調べる」ボタンに入らない PASS');
 // R185: ミナモの友だちの子（赤い帽子・黄色の服）が、ほかのゲームの主人公に似ないよう、新しい絵が届くまで帽子と服の色を変えて描く（RULES 4）。
 {const src=html.match(/const RECOLOR=[^\n]*\nfunction hueOf[^\n]*\nfunction fromHsl[^\n]*\n/);assert(src,'RECOLOR and the colour helpers are in index.html');
  const {RECOLOR,hueOf,fromHsl}=new Function(src[0]+'return {RECOLOR,hueOf,fromHsl};')();
  const r=await runtime();const boy=r.g.GAME_DATA.maps.minamo_friend.objects.find(o=>o.id==='minamo_boy');assert(boy&&boy.kind==='npc2','the ミナモ boy uses the npc2 sheet');
  const plan=RECOLOR['npc2:'+Math.floor(boy.frame/3)+'_'+boy.frame%3];assert(plan&&plan.rules&&plan.skip,'the boy\'s frame has a recolor rule');const rules=plan.rules;
  assert.deepEqual(Object.keys(RECOLOR),['npc2:2_1','npc:0_3','interior:1_2','npc:2_3','friend_rug:0_1','buildings:0_1'],'only the boy, the store clerk, the counter, the town game kid, the friend\'s game pad and the store outside are recoloured');
  const paint=rgb=>{const [h,s,l]=hueOf(...rgb.map(v=>v/255));if(l>.85)return rgb;for(const [lo,hi,least,to] of rules){if(s<least||(lo<hi?h<lo||h>hi:h<lo&&h>hi))continue;return fromHsl(to,s,l);}return rgb;};
  const cap=paint([214,40,44]),shirt=paint([242,204,48]),skin=paint([245,198,161]),hair=paint([92,60,40]);
  assert(cap[1]>cap[0],'the red cap is no longer red: '+cap);assert(shirt[2]>shirt[0]&&shirt[1]>shirt[0],'the yellow shirt turns teal: '+shirt);
  assert.deepEqual(skin,[245,198,161],'skin keeps its colour');assert.deepEqual(hair,[92,60,40],'brown hair keeps its colour');assert.deepEqual(paint([248,235,207]),[248,235,207],'the white front of the cap stays white');
  assert(plan.skip[0]<152/289&&plan.skip[1]>152/289,'the face band keeps the red mouth');
  const req=JSON.parse(fs.readFileSync(path.join(root,'..','autodev','ART_REQUESTS.json'),'utf8')).find(a=>a.task==='R185');assert(req&&req.status==='pending'&&req.ref!=='v5/assets/npc2_sheet.png','a new picture for the boy is requested, without the old boy as the reference');}
 result.push('R185: ミナモの友だちの子の赤い帽子と黄色の服を、新しい絵が届くまで緑と青緑で描く PASS');
 // R1129: コンビニの店員さんの青と白の縦じまの服と、レジ台の青い帯が、実在のコンビニの制服に似ないよう、青をラズベリー色で描く（RULES 4）。
 {const src=html.match(/const RECOLOR=[^\n]*\nfunction hueOf[^\n]*\nfunction fromHsl[^\n]*\n/);assert(src,'RECOLOR and the colour helpers are in index.html');const {RECOLOR,hueOf,fromHsl}=new Function(src[0]+'return {RECOLOR,hueOf,fromHsl};')();
  const r=await runtime();const objs=r.g.GAME_DATA.maps.store.objects;const clerk=objs.find(o=>o.id==='clerk'),reg=objs.find(o=>o.id==='register');
  assert(clerk&&clerk.kind==='npc'&&reg&&reg.kind==='interior','the clerk and the register are in the store');
  for(const [kind,o] of [['npc',clerk],['interior',reg]]){const plan=RECOLOR[kind+':'+Math.floor(o.frame/4)+'_'+o.frame%4];assert(plan&&plan.rules,kind+' frame of '+o.id+' has a recolor rule');
   const paint=rgb=>{const [h,s,l]=hueOf(...rgb.map(v=>v/255));if(l>.85)return rgb;for(const [lo,hi,least,to] of plan.rules){if(s<least||(lo<hi?h<lo||h>hi:h<lo&&h>hi))continue;return fromHsl(to,s,l);}return rgb;};
   const blue=paint([52,104,196]);assert(blue[0]>blue[2],o.id+': the blue stripe is no longer blue: '+blue);
   assert.deepEqual(paint([245,198,161]),[245,198,161],'skin keeps its colour');assert.deepEqual(paint([40,36,48]),[40,36,48],'the dark hair keeps its colour');assert.deepEqual(paint([57,61,85]),[57,61,85],'the navy trousers keep their colour');assert.deepEqual(paint([240,240,236]),[240,240,236],'white stays white');}}
 result.push('R1129: コンビニの店員さんの青白の縦じまの服とレジ台の青い帯を、実在の店に似ないようラズベリー色で描く PASS');
 // R1132: 町のゲームの子の赤と白の帽子と青い上着が、ほかのゲームの有名な主人公に似ないよう、帽子の赤を緑で描く（RULES 4）。顔と体と前髪のふちは元の色のまま。
 {const src=html.match(/const RECOLOR=[^\n]*\nfunction hueOf[^\n]*\nfunction fromHsl[^\n]*\n/);assert(src,'RECOLOR and the colour helpers are in index.html');const {RECOLOR,hueOf,fromHsl}=new Function(src[0]+'return {RECOLOR,hueOf,fromHsl};')();
  assert(/const \{skip,rules,keep,only(,grey)?\}=plan;/.test(html)&&/if\(keep\)\{const col=\(i\/4%c\.width\)\/c\.width;if\(col>=keep\[0\]&&col<keep\[1\]&&row>=keep\[2\]&&row<keep\[3\]\)continue;\}/.test(html),'recolor() leaves the keep box alone');
  const r=await runtime();const kid=r.g.GAME_DATA.maps.town.objects.find(o=>o.id==='kid');assert(kid&&kid.kind==='npc'&&kid.frame===11,'the town game kid is npc frame 11');
  const plan=RECOLOR['npc:'+Math.floor(kid.frame/4)+'_'+kid.frame%4];assert(plan&&plan.rules&&plan.skip&&plan.keep,'the kid\'s frame has a recolor rule with a keep box');
  const file=path.join(root,'assets','npc','npc_r2_c3.png'),buf=fs.readFileSync(file),W=buf.readUInt32BE(16),H=buf.readUInt32BE(20);decoded.delete(file);const data=Buffer.from(pngPixels(file).data);decoded.delete(file);/* the runtime's recolor writes into the shared decoded buffer, so read the shipped file fresh */
  const red=(h,s)=>s>=.3&&(h>=340||h<=14);let capRed=0,left=0,changedOutside=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(data[i+3]<16)continue;const row=y/H,col=x/W,hsl=hueOf(data[i]/255,data[i+1]/255,data[i+2]/255);if(!hsl||hsl[2]>.85)continue;const [h,s,l]=hsl;
   const kept=row>=plan.skip[0]&&row<plan.skip[1]||col>=plan.keep[0]&&col<plan.keep[1]&&row>=plan.keep[2]&&row<plan.keep[3];let out=[data[i],data[i+1],data[i+2]];
   if(!kept)for(const [lo,hi,least,to] of plan.rules){if(s<least||(lo<hi?h<lo||h>hi:h<lo&&h>hi))continue;out=fromHsl(to,s,l);break;}
   const nh=hueOf(...out.map(v=>v/255));if(row<.35&&red(h,s)&&l>.25){capRed++;if(nh&&red(nh[0],nh[1]))left++;}
   if(kept&&String(out)!==String([data[i],data[i+1],data[i+2]]))changedOutside++;
   if(!kept&&red(h,s)&&nh&&!(nh[0]>90&&nh[0]<180))left++;}
  assert(capRed>=800,'the cap has many red pixels in the shipped art: '+capRed);assert.equal(left,0,'no red cap pixel stays red');assert.equal(changedOutside,0,'the face, body and forehead hair edge keep their colours');
  const paint=rgb=>{const [h,s,l]=hueOf(...rgb.map(v=>v/255));for(const [lo,hi,least,to] of plan.rules){if(s<least||(lo<hi?h<lo||h>hi:h<lo&&h>hi))continue;return fromHsl(to,s,l);}return rgb;};
  assert.deepEqual(paint([245,198,161]),[245,198,161],'skin keeps its colour');assert.deepEqual(paint([52,80,160]),[52,80,160],'the blue jacket and the blue part of the cap keep their colour');assert(plan.rules[0][2]>=.3,'grey-pink outlines stay out of the rule');}
 result.push('R1132: 町のゲームの子の赤と白の帽子を、ほかのゲームの主人公に似ないよう緑で描き、顔と体の色はそのまま PASS');
 // R1138: ミナモの友達の家の低い机のコントローラーは、灰色の本体に赤・黄・緑・青の4色のボタンがひし形に並び、実在のゲーム機のものに似ていた（RULES 4）。ボタンを1色（ピンク）で描き、机と湯のみはそのまま。
 {const src=html.match(/const RECOLOR=[^\n]*\nfunction hueOf[^\n]*\nfunction fromHsl[^\n]*\n/);assert(src,'RECOLOR and the colour helpers are in index.html');const {RECOLOR,hueOf,fromHsl}=new Function(src[0]+'return {RECOLOR,hueOf,fromHsl};')();
  assert(/const \{skip,rules,keep,only(,grey)?\}=plan;/.test(html)&&/if\(only\)\{const col=\(i\/4%c\.width\)\/c\.width;if\(col<only\[0\]\|\|col>=only\[1\]\|\|row<only\[2\]\|\|row>=only\[3\]\)continue;\}/.test(html),'recolor() only touches the only box when one is given');
  const r=await runtime();const table=r.g.GAME_DATA.maps.minamo_friend.objects.find(o=>o.id==='mf_table');assert(table&&table.kind==='friend_rug'&&table.frame===1,'the friend\'s low table is friend_rug frame 1');
  const plan=RECOLOR['friend_rug:0_1'];assert(plan&&plan.only&&plan.rules,'the table frame has a recolor rule with an only box');
  const file=path.join(root,'assets','friend_rug','friend_rug_r0_c1.png'),W=fs.readFileSync(file).readUInt32BE(16),H=fs.readFileSync(file).readUInt32BE(20);decoded.delete(file);const data=Buffer.from(pngPixels(file).data);decoded.delete(file);/* read the shipped file fresh, not the runtime's recoloured buffer */
  const hues=new Set();let buttons=0,rimLeft=0,coaster=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(data[i+3]<16)continue;const row=y/H,col=x/W,hsl=hueOf(data[i]/255,data[i+1]/255,data[i+2]/255);if(!hsl||hsl[2]>.85)continue;const [h,s,l]=hsl;
   const inside=col>=plan.only[0]&&col<plan.only[1]&&row>=plan.only[2]&&row<plan.only[3];let out=[data[i],data[i+1],data[i+2]];
   if(inside)for(const [lo,hi,least,to] of plan.rules){if(s<least||(lo<hi?h<lo||h>hi:h<lo&&h>hi))continue;out=fromHsl(to,s,l);break;}
   if(!inside){if(h>190&&h<230&&s>=.45)coaster++;continue;}if(s>=.45&&l>.2&&l<.8){buttons++;const nh=hueOf(...out.map(v=>v/255));if(nh)hues.add(Math.round(nh[0]/30)%12);}
   const nh=hueOf(...out.map(v=>v/255));if(nh&&nh[1]>=.3&&nh[0]>90&&nh[0]<270)rimLeft++;}
  assert(buttons>=100,'the buttons have many coloured pixels in the shipped art: '+buttons);assert.deepEqual([...hues],[11],'every button is drawn in one pink hue: '+[...hues]);assert.equal(rimLeft,0,'no green or blue rim is left on the buttons');assert(coaster>=200,'the blue coaster lies outside the only box and keeps its blue: '+coaster);
  const paint=rgb=>{const [h,s,l]=hueOf(...rgb.map(v=>v/255));for(const [lo,hi,least,to] of plan.rules){if(s<least||(lo<hi?h<lo||h>hi:h<lo&&h>hi))continue;return fromHsl(to,s,l);}return rgb;};
  assert.deepEqual(paint([200,196,190]),[200,196,190],'the warm grey body keeps its colour');}
 result.push('R1138: 友達の家のコントローラーの4色のボタンを、実在のゲーム機に似ないよう1色のピンクで描く PASS');
 // R1256: R1138 の後も、コントローラーの明るい灰色の本体とひし形のボタンが実在のゲーム機のものに似て見えた（RULES 4）。本体の灰色だけをミント色で描き、黒い線・つや・机・湯のみ・コースターはそのまま。
 {const src=html.match(/const RECOLOR=[^\n]*\nfunction hueOf[^\n]*\nfunction fromHsl[^\n]*\n/);const {RECOLOR,hueOf,fromHsl}=new Function(src[0]+'return {RECOLOR,hueOf,fromHsl};')();
  const plan=RECOLOR['friend_rug:0_1'];assert(plan&&Array.isArray(plan.grey)&&plan.grey.length===6,'the pad frame has a grey box [x0,x1,y0,y1,hue,sat]');
  assert(/const \{skip,rules,keep,only,grey\}=plan;/.test(html)&&/if\(grey\)\{/.test(html),'recolor() paints the grey box when one is given');
  const [x0,x1,y0,y1,to,sat]=plan.grey;assert(to>=120&&to<=180&&sat>=.3,'the pad body turns mint: '+to+' '+sat);assert(x1<=.6,'the grey box stops before the mug and the coaster (they start at about .64)');
  const file=path.join(root,'assets','friend_rug','friend_rug_r0_c1.png'),W=fs.readFileSync(file).readUInt32BE(16),H=fs.readFileSync(file).readUInt32BE(20);decoded.delete(file);const data=Buffer.from(pngPixels(file).data);decoded.delete(file);
  let body=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(data[i+3]<16)continue;const col=x/W,row=y/H,g=hueOf(data[i]/255,data[i+1]/255,data[i+2]/255),l=g?g[2]:data[i]/255;if((!g||g[1]<.2)&&l>=.3&&l<=.85&&col>=x0&&col<x1&&row>=y0&&row<y1)body++;}
  assert(body>=500,'most of the pad body is light grey in the shipped art and gets painted: '+body);
  const [r2,g2,b2]=fromHsl(to,sat,.7);assert(g2>r2&&g2>=b2-10,'a light body pixel comes out green-leaning, not grey');}
 result.push('R1256: 友達の家のコントローラーの灰色の本体を、実在のゲーム機に似ないようミント色で描く PASS');
 // R1157: コンビニの外の看板の帯と白い看板の下の線の青が、R1129 で変えた店員さんの服と同じ青だったので、その段だけ紫で描く（RULES 4）。ラズベリー色では橙と赤のしまになり、別の実在の店の看板に近く見えた。窓・ドア・ポスターの色はそのまま。
 {const src=html.match(/const RECOLOR=[^\n]*\nfunction hueOf[^\n]*\nfunction fromHsl[^\n]*\n/);assert(src,'RECOLOR and the colour helpers are in index.html');const {RECOLOR,hueOf,fromHsl}=new Function(src[0]+'return {RECOLOR,hueOf,fromHsl};')();
  const r=await runtime();const store=r.g.GAME_DATA.maps.town.objects.find(o=>o.id==='store');assert(store&&store.kind==='buildings'&&store.frame===1,'the town store is buildings frame 1');
  const plan=RECOLOR['buildings:0_1'];assert(plan&&plan.only&&plan.rules,'the store frame has a recolor rule with an only box');
  const file=path.join(root,'assets','buildings','buildings_r0_c1.png'),W=fs.readFileSync(file).readUInt32BE(16),H=fs.readFileSync(file).readUInt32BE(20);decoded.delete(file);const data=Buffer.from(pngPixels(file).data);decoded.delete(file);
  let band=0,leftBlue=0,glass=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(data[i+3]<16)continue;const row=y/H,col=x/W,hsl=hueOf(data[i]/255,data[i+1]/255,data[i+2]/255);if(!hsl||hsl[2]>.85)continue;const [h,s,l]=hsl;
   const inside=col>=plan.only[0]&&col<plan.only[1]&&row>=plan.only[2]&&row<plan.only[3];
   if(!inside){if(h>=170&&h<200&&s>=.25)glass++;continue;}let out=[data[i],data[i+1],data[i+2]];
   for(const [lo,hi,least,to] of plan.rules){if(s<least||(lo<hi?h<lo||h>hi:h<lo&&h>hi))continue;out=fromHsl(to,s,l);break;}
   if(h>=200&&h<=260&&s>=.45)band++;const nh=hueOf(...out.map(v=>v/255));if(nh&&nh[1]>=.25&&nh[0]>=190&&nh[0]<=275)leftBlue++;}
  assert(band>=2000,'the blue band lies inside the only box in the shipped art: '+band);assert.equal(leftBlue,0,'no blue is left in the band rows');assert(glass>=200,'the teal glass lies outside the only box and keeps its colour: '+glass);
  const paint=rgb=>{const [h,s,l]=hueOf(...rgb.map(v=>v/255));for(const [lo,hi,least,to] of plan.rules){if(s<least||(lo<hi?h<lo||h>hi:h<lo&&h>hi))continue;return fromHsl(to,s,l);}return rgb;};
  const orange=[240,160,40];assert.deepEqual(paint(orange),orange,'the orange stripes keep their colour');const nb=hueOf(...paint([28,81,244]).map(v=>v/255));assert(nb[0]>=265&&nb[0]<=300,'the blue band turns purple, not red or green: '+nb[0]);}
 result.push('R1157: コンビニの外の看板の青い帯を、実在の店に似ないよう紫で描く PASS');
 // R186: the field said 「フクの ちからで…しゃりんが ひかった」「うかんでる！」 and the shooter band then said 「フクの ちからで／キックボードが うかんだ！」 again.
 {const r=await runtime();const lift=r.g.GAME_DATA.dialogue.lift.map(l=>l[1]).join('\n');
  assert(!/ちから|うかん|うい/.test(lift),'the field lift lines leave 「フクの ちからで」 and the floating to the shooter band: '+lift);assert(/しゃりん/.test(lift),'the field still shows the wheels (STORY_V4)');
  const shooter=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');assert(shooter.includes("'キックボードが うかんだ！'"),'the shooter band still says the board floats');}
 result.push('R186: ボス戦の入り口で「フクの ちからで」「うかんだ」を2回続けて読ませない PASS');
 // R190: at the ミナモ start the grey spirit of the woman by the tree (mobile-27) sat on the tree's crown; things like trees now count when the spirit picks a side.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(2));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.minamo,mom=m.objects.find(o=>o.id==='minamo_mom');
  const tree=m.objects.filter(o=>o.kind==='props'&&o.id.startsWith('minamo_tree')).sort((a,b)=>Math.hypot(a.x-mom.x,a.y-mom.y)-Math.hypot(b.x-mom.x,b.y-mom.y))[0];
  assert(tree&&tree.x>mom.x&&Math.abs(tree.y-mom.y)<1,'a tree stands just right of the woman');
  for(const at of [[10.9,31.4],[8,31.4]]){r.g.debugWarp('minamo',at[0],at[1]);r.tick(32);const sp=r.g.spirits.find(s=>s.id==='minamo_mom');assert(sp,'the woman has a spirit on screen');
   assert.equal(sp.side,-1,'the spirit floats left, away from the tree, with the hero at '+at);assert(sp.x+22<=tree.x*48-tree.w*.3,'the spirit box stays off the tree crown '+JSON.stringify([sp,tree.x*48]));}
  // R230: mother now stands by the home's wall, so the open-air check uses the delivery man.
  const o=r.g.GAME_DATA.maps.town.objects.find(x=>x.id==='delivery');r.g.debugStartChapter(1);while(r.g.dialogue)r.dialogue();r.g.debugWarp('town',o.x,o.y+2.5);r.tick(32);
  assert.equal(r.g.spirits.find(s=>s.id==='delivery').side,1,'with nothing beside him the spirit still floats right');}
 result.push('R190: ミナモの木のそばの人の守護霊を、木の上ではなく反対の側に出す PASS');
 // R192: at the 1st chapter start (mobile-24) the hero stands right of the sister and the bicycle stands left of her, so her spirit sat on the bicycle.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();if(!r.g.summons.length)r.g.state.summons=['nao'];const m=r.g.GAME_DATA.maps.town,bike=m.objects.find(o=>o.id==='bike');
  r.g.debugWarp('town',...m.spawn);r.tick(32);
  const sp=r.g.spirits.find(s=>s.id==='mother');assert(sp,'the mother has a spirit on screen');
  // R230: the bicycle parks further west now, so the spirit may float left of her as long as it stays off the hero and the bicycle.
  assert(sp.side!==1,'with the hero on her right, her spirit does not float right onto the hero '+JSON.stringify(sp));
  assert(sp.x-22>=bike.x*48+bike.w*.35,'the spirit box stays off the bicycle '+JSON.stringify([sp,bike.x*48]));
  const o=m.objects.find(x=>x.id==='mother');r.g.debugWarp('town',o.x,o.y+2.5);r.tick(32);
  // R230: mother stands at the home's left corner now, so her right is the home's wall; away from the hero her spirit floats left of her, off the wall and the bicycle.
  {const away=r.g.spirits.find(s=>s.id==='mother'),home=m.objects.find(x=>x.id==='home');assert(away.side!==1,'with the hero away from her the spirit does not float right onto the home wall '+JSON.stringify(away));
   assert(away.x<home.x*48-home.w/2&&away.x-22>=bike.x*48+bike.w*.35,'the spirit stays off the home and the bicycle '+JSON.stringify(away));
   for(const [dx,dy] of [[0.7,0],[0,-0.6]]){r.g.debugWarp('town',o.x+dx,o.y+dy);r.tick(32);const near=r.g.spirits.find(s=>s.id==='mother');assert(near.x-22>=bike.x*48+bike.w/2,'with the hero by her the spirit stays off the whole bicycle picture '+JSON.stringify([dx,dy,near]));}}}
 result.push('R192: 1しょうの始めで、守護霊が自転車の上に乗らない PASS');
 // R193: at the ネオン start (mobile-29) the vacuum stood on the road edge right beside ミオ; noises now keep 1.6 tiles from townspeople on every map.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const people=m=>m.objects.filter(o=>/^(npc|npc2|numberperson)$/.test(o.kind)&&o.id!=='dog'&&o.id!=='cat');const gap=(m,p)=>Math.min(...people(m).map(o=>Math.hypot(p.x-o.x*48,p.y-o.y*48)));
  const neon=r.g.GAME_DATA.maps.neon,nz3=neon.enemies.find(e=>e.id==='nz3'),mio=neon.objects.find(o=>o.id==='neon_mio');
  assert(Math.hypot(nz3.x-mio.x,nz3.y-mio.y)>=2,'the vacuum lives 2 tiles or more from ミオ');
  const tiles=neon.tiles[Math.floor(nz3.y)][Math.floor(nz3.x)];assert.notEqual(tiles,'=','the vacuum home is not on the road it can never move on');
  for(const [ch,map] of [[1,'town'],[2,'minamo'],[3,'neon']]){assert(r.g.debugStartChapter(ch));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps[map];
   r.g.debugWarp(map,2,m.h-2);let moved=0;const start=m.enemies.map(e=>({...r.g.enemyPos(e.id)}));
   for(let i=0;i<300;i++){r.tick(50);for(const e of m.enemies){const p=r.g.enemyPos(e.id);const home=gap(m,{x:e.x*48,y:e.y*48});
    assert(gap(m,p)>=Math.min(1.6*48,home)-1,map+' '+e.id+' never comes closer to a person than 1.6 tiles: '+JSON.stringify([p,gap(m,p)]));}}
   m.enemies.forEach((e,i)=>{const p=r.g.enemyPos(e.id);if(Math.hypot(p.x-start[i].x,p.y-start[i].y)>5)moved++;});
   assert(moved>0,map+' noises still walk');}}
 result.push('R193: マップの敵が、町の人のすぐ横に来ない PASS');
 // R194: on the tower floors (mobile-31) and in the library the small room floated in a plain grey void; its walls now reach the screen edges.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  for(const map of ['tower1','tower2','minamo_library']){const m=r.g.GAME_DATA.maps[map];assert(m,map+' exists');r.g.debugWarp(map,...m.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();r.tick(32);
   const f=r.g.roomFill;assert(f,map+' draws the walls round the room');
   assert(f.top>0&&f.bottom<960,map+' is smaller than the screen, so there is space round it to fill '+JSON.stringify(f));
   assert.notEqual(f.wall,'#344f4d');assert.notEqual(f.front,'#344f4d');}
  r.g.debugWarp('town',2,2);r.tick(32);assert.equal(r.g.roomFill,null,'outside there is no room wall');}
 result.push('R194: 小さな部屋のまわりが灰色のままにならず、かべが画面のはしまで続く PASS');
 // R220: the clock on the back wall of the room and the library floated, since that wall had the colour of the walls round the room.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  for(const [map,id] of [['room','clock'],['minamo_library','ml_clock']]){const m=r.g.GAME_DATA.maps[map];r.g.debugWarp(map,...m.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();r.tick(32);
   const f=r.g.roomFill;assert(f&&f.paper,map+' has a wallpaper on its back wall');assert.notEqual(f.paper,f.wall,map+' wallpaper differs from the walls round the room');
   const c=m.objects.find(o=>o.id===id);assert(c,map+' has its clock');assert(c.y*48<=96&&c.y*48-c.h>=0,map+' clock hangs inside the back wall (0..96): '+[c.y*48-c.h,c.y*48]);}}
 result.push('R220: 部屋と としょかん の時計が、まわりと色のちがう壁紙の上にかかる PASS');
 // R246: the tower floors had the pale green walls of a house round their blue grid floor. A room with the grid floor now has navy walls; the house rooms keep theirs.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const fill=map=>{const m=r.g.GAME_DATA.maps[map];r.g.debugWarp(map,...m.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();r.tick(32);return r.g.roomFill;};
  const dark=c=>{const n=parseInt(c.slice(1,7),16);return ((n>>16)+(n>>8&255)+(n&255))/3;};
  const house=fill('minamo_library');assert.deepEqual([house.wall,house.front,house.paper],['#59706c','#2d403e','#7f968e'],'the library keeps its house walls');const own=fill('room');assert.deepEqual([own.wall,own.front],['#59706c','#2d403e'],'the own room keeps its house walls');
  for(const map of ['tower1','tower2','tower3','tower_roof']){const f=fill(map);assert(f,map+' draws its walls');assert.notEqual(f.wall,house.wall,map+' walls differ from a house room');
   assert(dark(f.wall)<dark(house.wall),map+' walls are darker than the house walls: '+f.wall);const n=parseInt(f.wall.slice(1,7),16);assert((n&255)>=(n>>16)+24&&(n&255)>(n>>8&255),map+' walls lean blue like the grid floor: '+f.wall);assert.notEqual(f.paper,f.wall,map+' back wall keeps its own panel');}}
 result.push('R246: 塔の部屋の壁が、青い床に合う紺色になり、家の部屋は今のまま PASS');
 // R195: three of the four ネオン noises (nz1, nz2, nz4) started on road tiles, where enemyStep never lets a noise go, so they stood still all game.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  for(const [id,m] of Object.entries(r.g.GAME_DATA.maps))for(const e of m.enemies||[]){const t=m.tiles&&m.tiles[Math.floor(e.y)]&&m.tiles[Math.floor(e.y)][Math.floor(e.x)];assert(t!=='='&&t!=='~',id+' '+e.id+' does not live on a road or water tile ('+t+')');}
  for(const [ch,map] of [[1,'town'],[2,'minamo'],[3,'neon']]){assert(r.g.debugStartChapter(ch));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps[map];
   r.g.debugWarp(map,2,m.h-2);const start=m.enemies.map(e=>({...r.g.enemyPos(e.id)})),far=m.enemies.map(()=>0);
   for(let i=0;i<240;i++){r.tick(50);m.enemies.forEach((e,j)=>{const p=r.g.enemyPos(e.id);far[j]=Math.max(far[j],Math.hypot(p.x-start[j].x,p.y-start[j].y));});}
   m.enemies.forEach((e,i)=>assert(far[i]>=48,map+' '+e.id+' walks a tile or more of its patrol: '+far[i].toFixed(1)));}}
 result.push('R195: ネオンの敵が道の上で止まらず、歩道を歩く PASS');
 // R196: in the town (mobile-16) the スマホの おねえさん stood glued to the signal pole by the store; people keep off the poles.
 {const r=await runtime();r.tick();r.start();r.tick(1000);const m=r.g.GAME_DATA.maps.town;
  const poles=m.objects.filter(o=>/^(signal|pole|light)\d+$/.test(o.id));assert(poles.length>=15,'the town has its signals, poles and lights');
  for(const o of m.objects.filter(o=>/^(npc|npc2)$/.test(o.kind)&&o.id!=='dog'&&o.id!=='cat')){const near=Math.min(...poles.map(q=>Math.hypot(o.x-q.x,o.y-q.y)));
   assert(near>=1.8,o.id+' stands 1.8 tiles or more from a signal, pole or street light ('+near.toFixed(2)+')');}
  const st=m.objects.find(o=>o.id==='student');assert(m.tiles[Math.floor(st.y)][Math.floor(st.x)]!=='=','the student does not stand on the road');
  // R231: her grey spirit floats on her left, and at x 20 it sat on the lamps of the signal by the store (mobile-16); its box now stays east of that signal's picture. R236: that signal is now mirrored at x 17.05 (same pole), its lamps over the road.
  if(!r.g.summons.length)r.g.state.summons=['nao'];r.g.debugWarp('town',17,24.6);r.tick(32);const sp=r.g.spirits.find(s=>s.id==='student'),sig=m.objects.find(o=>/^signal\d+$/.test(o.id)&&Math.abs(o.x-17.05)<.01&&Math.abs(o.y-25.9)<.01);
  assert(sp&&sig,'the student\'s spirit and the signal by the store are drawn: '+JSON.stringify(r.g.spirits));assert.equal(sp.side,-1,"the spirit stays on her left, away from the store");assert(sp.x-22>=sig.x*48+sig.w/2,`the student's spirit (from ${sp.x-22}) is clear of the signal (to ${sig.x*48+sig.w/2})`);}
 result.push('R196: 町の人が、信号や電柱にくっついて立たない PASS');
 result.push('R231: コンビニの前の おねえさんの守護霊が、信号の灯器に重ならない PASS');
 // R232: in Minamo (mobile-27) the bus stop's foot sat on the curb between the road and the sidewalk, so the sign read as standing in the road.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.minamo,b=m.objects.find(o=>o.id==='minamo_bus');
  assert(b&&m.tiles[Math.floor(b.y)][Math.floor(b.x)]==='+','the bus stop stands on the sidewalk');assert(m.tiles[Math.floor(b.y-.4)][Math.floor(b.x)]!=='=','the bus stop\'s foot is 0.4 tiles or more from the road ('+b.y+')');}
 result.push('R232: ミナモの バスていが、車道に立って見えない PASS');
 // R197: in the store (mobile-18) the clerk is drawn 26px up behind the counter, but the spirit was placed from the feet and sank into the clerk's hair.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();if(!r.g.summons.length)r.g.state.summons=['nao'];
  const m=r.g.GAME_DATA.maps.store,c=m.objects.find(o=>o.id==='clerk');assert(c&&c.raise>0,'the clerk is drawn raised behind the counter');
  r.g.debugWarp('store',...m.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();r.tick(32);
  const sp=r.g.spirits.find(s=>s.id==='clerk');assert(sp,'the clerk has a spirit on screen');const foot=c.y*48,head=foot-c.raise-c.h;
  if(sp.side===0)assert(sp.y<=head+6,'the spirit floats over the drawn head, not in the hair '+JSON.stringify([sp,head]));
  // R244: indoors the spirit is kept down on the floor (under the skirting line), so a side spirit sits beside the clerk's body; it still keeps clear of the hair by sitting to the side.
  else assert(sp.y<=Math.max(foot-c.raise-62,2*48+60)+6&&Math.abs(sp.x-c.x*48)>=30,'the side spirit sits beside the drawn body '+JSON.stringify([sp,foot]));
  // R244: the clerk stands just under the back wall, and the spirit by the head floated on the wallpaper (desktop-18). Its picture now starts under the skirting line.
  assert(sp.y-44>=2*48+10,'the clerk\'s spirit is not on the back wall '+JSON.stringify(sp));
  // R245: the side spirit came down onto the right end of the counter in front of the clerk (mobile-18); it now floats past the counter's drawn edge.
  const reg=m.objects.find(o=>o.id==='register'),half=reg.w/2;
  // It stays near the clerk (not on the far shelf) on the spawn spot and with the hero standing right of the clerk, where the right side is taken.
  const near=(at)=>{const q=r.g.spirits.find(s=>s.id==='clerk');assert(q&&q.side!==0,'the clerk\'s spirit floats beside the clerk '+at+' '+JSON.stringify(q));
   assert(Math.abs(q.x-reg.x*48)>=half+22-1,'the clerk\'s spirit is not on the counter '+at+' '+JSON.stringify([q,reg.x*48,half]));assert(Math.abs(q.x-c.x*48)<=72,'the clerk\'s spirit stays near the clerk '+at+' '+JSON.stringify(q));};
  near('at spawn');r.g.debugWarp('store',7,3.6);r.tick(32);while(r.g.dialogue)r.dialogue();r.tick(32);near('with the hero at (7,3.6)');}
 result.push('R197: コンビニの店員さんの守護霊が、頭にめりこまない PASS');
 result.push('R244: コンビニの店員さんの守護霊が、奥の壁に貼りつかない PASS');
 result.push('R245: コンビニの店員さんの守護霊が、レジ台の上に乗らない PASS');
 // R198: in the town (mobile-16) a pole or street light stood right under a signal on the same sidewalk, so the two read as one tall post.
 {const r=await runtime();r.tick();let pairs=0;
  for(const id of ['town','minamo']){const tall=r.g.GAME_DATA.maps[id].objects.filter(o=>o.kind==='props'&&/^(minamo_)?(light|signal|pole|bus)\d*$/.test(o.id));
   for(const a of tall)for(const b of tall){if(a===b||a.y>=b.y||Math.abs(a.x-b.x)>.5)continue;pairs++;const gap=(b.y*48-b.h)-a.y*48;assert(gap>=40,id+': '+b.id+' starts '+gap.toFixed(0)+'px under '+a.id+' (40px or more, R218)');}}
  assert(pairs>=4,'the town and Minamo still have posts on the same sidewalk ('+pairs+')');}
 result.push('R198: 信号と電柱・街灯が、同じ歩道で1本の柱につながって見えない PASS');
 result.push('R218: 西の歩道の電柱・バスてい・信号が、半マスの すきまで1本につながって見えない PASS');
 // R216: in the town (mobile-16) the lamp of the signal at (18.1, 25.9) was drawn over the vending machine's feet, so the machine's picture stays clear of every signal's picture.
 {const r=await runtime();r.tick();let checked=0;
  for(const id of ['town','minamo']){const props=r.g.GAME_DATA.maps[id].objects.filter(o=>o.kind==='props'&&!o.floor),box=o=>[o.x*48-o.w/2,o.y*48-o.h,o.x*48+o.w/2,o.y*48];
   for(const s of props.filter(o=>/^(minamo_)?signal\d*$/.test(o.id)))for(const o of props){if(!/^(minamo_)?machine\d*$/.test(o.id))continue;const a=box(s),b=box(o);checked++;
    assert(!(a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]),id+': '+o.id+' overlaps '+s.id+' '+JSON.stringify([a,b]));}}
  assert(checked>0,'the town still has a signal and a vending machine');}
 result.push('R216: 町の信号の絵が、自販機の絵に重ならない PASS');
 // R217: on tower 2F the グリッチカラス (x 4, swinging 1.5 tiles) flew over the fan at (2.2, 6.4). An enemy's 56px picture at either end of its swing stays clear of the floor's things.
 {const r=await runtime();r.tick();let checked=0;
  for(const id of ['tower1','tower2','tower3']){const m=r.g.GAME_DATA.maps[id],box=o=>[o.x*48-o.w/2,o.y*48-o.h,o.x*48+o.w/2,o.y*48];
   for(const e of m.enemies){for(const s of [-1.5,1.5]){const x=e.x+(e.axis==='x'?s:0),y=e.y+(e.axis==='x'?0:s),a=box({x,y,w:56,h:68});
    for(const o of m.objects){if(o.floor)continue;const b=box(o);checked++;assert(!(a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]),id+': '+e.id+' at '+x.toFixed(1)+','+y.toFixed(1)+' overlaps '+o.id);}}}}
  assert(checked>0,'the tower floors still have enemies and things');}
 result.push('R217: 塔の敵が、行き来する間に ファン・金庫・セーブたんまつに重ならない PASS');
 // R199: in the tower (mobile-31) the ひかりの ゆか clouds stood on the wall line, half over the wall strip (rows 0-1).
 // The cloud and its platform fill about the lower 3/4 of the 90 px picture, so that part must start on the floor, and each pad still sits on its warp cell.
 {const r=await runtime();r.tick();let pads=0;
  for(const id of ['tower1','tower2','tower3','tower_roof']){const m=r.g.GAME_DATA.maps[id];
   for(const o of m.objects.filter(x=>x.label==='ひかりの ゆか')){pads++;assert(o.y*48-o.h*.75>=2*48,id+' '+o.id+' cloud starts on the floor, not on the wall ('+(o.y*48-o.h*.75)+')');
    assert(m.cells.some(c=>c.warp&&Math.abs(c.x-o.x)<.01&&Math.abs(c.y-o.y)<.01),id+' '+o.id+' still sits on its warp cell');}}
  assert.equal(pads,6,'all 6 pads are checked');}
 result.push('R199: 塔の ひかりの ゆか が、上の壁にめりこまず床の上に乗る PASS');
 // R200: with the pads moved down (R199), the セーブたんまつ name tag (drawTags) sat right on the うえへ sign when the hero faced the terminal.
 // On floors 1-3 the terminal stands lower, so its tag and the stairs signs never share a line, and the zako on y=6.6 can still walk past it.
 {const r=await runtime();r.tick();let floors=0;
  for(const id of ['tower1','tower2','tower3']){const m=r.g.GAME_DATA.maps[id],s=m.objects.find(o=>o.label==='セーブたんまつ');
   for(const [dx,dy,face] of [[0,.8,3],[-1.2,0,2]]){r.g.debugWarp(id,s.x+dx,s.y+dy);r.g.debugFace(face);r.canvasCalls.length=0;r.tick(16);
    const texts=r.canvasCalls.filter(c=>c[0]==='fillText'||c[0]==='strokeText'),tag=texts.find(c=>c[1]==='セーブたんまつ'),signs=texts.filter(c=>[A('うえへ'),A('したへ')].includes(c[1]));
    assert(tag,id+': the terminal tag shows when the hero faces it');assert(signs.length>=1,id+': the stairs signs are drawn');
    for(const c of signs){const half=[...c[1]].length*12+10,tagHalf=[...tag[1]].length*12+10,overX=Math.abs(c[2]-tag[2])<half+tagHalf,overY=tag[3]-25<c[3]+10&&tag[3]+9>c[3]-27;
     assert(!(overX&&overY),id+': the terminal tag at '+Math.round(tag[3])+' is not on the '+c[1]+' sign at '+Math.round(c[3]));}}
   // the terminal's real collider (bounds) stays off every zako's line, over the full 2.5-tile reach an enemy may walk or chase (moveEnemies), with blocked()'s margins.
   const b=r.g.debugBounds(s);assert(b,id+': the terminal has a collider');
   for(const e of m.enemies)for(let k=-2.5;k<=2.5;k+=.125){const x=(e.axis==='x'?e.x+k:e.x)*48,y=(e.axis==='x'?e.y:e.y+k)*48;
    assert(!(x+10>b.x&&x-10<b.x+b.w&&y+3>b.y&&y-8<b.y+b.h),id+': '+e.id+' path is clear of the terminal at '+(x/48).toFixed(2)+','+(y/48).toFixed(2));}
   floors++;}
  assert.equal(floors,3,'floors 1-3 are checked');}
 result.push('R200: 塔のセーブたんまつの名札が、うえへ・したへ の札に重ならない PASS');
 // R202: the pole picture had loose dark dots to its right (cut wires) that showed as broken pixels on the street (mobile-16). Loading clears the small patches but keeps the pole whole.
 {const src=html.match(/const DESPECK=[^\n]*\nfunction despeckPixels[^\n]*\n/);assert(src,'DESPECK and despeckPixels are in index.html');
  const {DESPECK,despeckPixels}=new Function(src[0]+'return {DESPECK,despeckPixels};')();
  const r=await runtime();const poles=r.g.GAME_DATA.maps.town.objects.filter(o=>/^pole/.test(o.id));assert(poles.length>=3&&poles.every(o=>o.kind==='props'&&o.frame===7),'the town poles use props frame 7');
  assert.equal(DESPECK['props:1_3'],12,'the pole frame (row 1, col 3) is cleaned');assert.deepEqual(Object.keys(DESPECK),['props:1_3'],'no other picture is cleaned');
  assert(html.includes('recolor(name,key,entry);despeck(name,key,entry);'),'the loader cleans each frame after it loads');
  const file=path.join(root,'assets','props','props_r1_c3.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);
  // the fake canvas hands the loader the cached pixels, so after loading they hold no loose dots; a fresh decode still has them.
  r.tick(16);assert.equal(despeckPixels(Buffer.from(pngPixels(file).data),w,h,12),0,'the loaded pole has no loose dots');decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
  const patches=()=>{const seen=new Uint8Array(w*h),on=i=>d[i*4+3]>16,out=[];for(let s=0;s<w*h;s++){if(seen[s]||!on(s))continue;const p=[s];seen[s]=1;for(let k=0;k<p.length;k++){const c=p[k],x=c%w;for(let dy=-w;dy<=w;dy+=w)for(let dx=-1;dx<=1;dx++){const q=c+dy+dx;if(x+dx>=0&&x+dx<w&&q>=0&&q<w*h&&!seen[q]&&on(q)){seen[q]=1;p.push(q);}}}out.push(p);}return out.sort((a,b)=>b.length-a.length);};
  const before=patches(),big=before[0].length,loose=before.slice(1).reduce((n,p)=>n+p.length,0),right=before.slice(1).filter(p=>p.every(i=>i%w>=140)).length;
  assert(big>8000,'the pole and its arms are one patch: '+big);assert(right>=10,'there were loose dots right of the pole: '+right);
  const cleared=despeckPixels(d,w,h,12);assert.equal(cleared,loose,'every loose dot and nothing else is cleared');
  const after=patches();assert.equal(after.length,1,'only the pole is left');assert.equal(after[0].length,big,'the pole keeps every pixel');
  const again=despeckPixels(d,w,h,12);assert.equal(again,0,'nothing loose is left');}
 result.push('R202: 町の電柱の絵の右にあった黒い点を消し、絵がこわれて見えないようにした PASS');
 // R785: the school's roof railing and the home's antenna tip kept magenta key colour and read as a purple line on the map (mobile-49). Loading turns it grey; the rest of the picture stays.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const GREY_TOP=[^\n]*\nfunction greyMagenta[^\n]*\n/)[0];
  const {GREY_TOP,greyMagenta,hueOf}=new Function(src+'return {GREY_TOP,greyMagenta,hueOf};')();
  assert.deepEqual(GREY_TOP,{'buildings:0_2':.34,'buildings:0_0':.09,'props:3_2':.47,'props:1_0':1},'only the school, the home, the waste bin and the bench pictures are greyed');
  assert(html.includes('clearBelow(name,key,entry);greyTop(name,key,entry);'),'the loader greys them after loading');
  const r=await runtime();const sc=r.g.GAME_DATA.maps.town.objects.find(o=>o.id==='school');assert(sc&&sc.kind==='buildings'&&sc.frame===2,'the school uses buildings frame 2 (row 0, col 2)');
  const magenta=(d,w,h,upTo)=>{let n=0;for(let i=0;i<Math.floor(h*upTo)*w*4;i+=4){if(d[i+3]<16)continue;const x=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(x&&x[0]>=270&&x[0]<=340&&x[1]>.25&&x[2]<=.85)n++;}return n;};
  for(const [f,upTo,least] of [['buildings_r0_c2.png',.34,400],['buildings_r0_c0.png',.09,20]]){
   const file=path.join(root,'assets','buildings',f),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
   const before=magenta(d,w,h,upTo),below=Buffer.from(d.subarray(Math.floor(h*upTo)*w*4));assert(before>=least,f+' had magenta at its top: '+before);
   assert.equal(greyMagenta(d,w,h,upTo),before,f+': every magenta pixel at the top is greyed');assert.equal(magenta(d,w,h,upTo),0,f+': no magenta is left at the top');
   assert(below.equals(d.subarray(Math.floor(h*upTo)*w*4)),f+': the lower part is unchanged');}}
 result.push('R785: 学校の屋上の手すりと家のアンテナに残った紫を、読み込む時に灰色にした PASS');
 // R809: the waste bin (props 3_2) showed a pink row of key colour inside its mouth in the rooms and shops (mobile-26/27/28/31). Loading greys the top part; the teal bin and its legs stay.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const GREY_TOP=[^\n]*\nfunction greyMagenta[^\n]*\n/)[0];
  const {GREY_TOP,greyMagenta,hueOf}=new Function(src+'return {GREY_TOP,greyMagenta,hueOf};')();
  assert.equal(GREY_TOP['props:3_2'],.47,'the waste bin is greyed down to its mouth');
  const r=await runtime(),bins=[];for(const [id,m] of Object.entries(r.g.GAME_DATA.maps))for(const o of m.objects||[])if(o.kind==='props'&&o.frame===14)bins.push(id+':'+o.id);
  assert(bins.length>=5,'the waste bin (props 14 = row 3, col 2) stands in the room, the shops and ミナモ: '+bins.join(','));
  const magenta=(d,w,from,to)=>{let n=0;for(let i=from*w*4;i<to*w*4;i+=4){if(d[i+3]<16)continue;const x=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(x&&x[0]>=270&&x[0]<=340&&x[1]>.25&&x[2]<=.85)n++;}return n;};
  const file=path.join(root,'assets','props','props_r3_c2.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
  const cut=Math.floor(h*.47),before=magenta(d,w,0,cut),below=Buffer.from(d.subarray(cut*w*4));assert(before>=300,'the bin mouth had magenta: '+before);
  assert(magenta(d,w,Math.floor(h*.29),Math.floor(h*.46))>=250,'the magenta sits inside the mouth (rows 73-113)');
  assert.equal(greyMagenta(d,w,h,.47),before,'every magenta pixel in the mouth is greyed');assert.equal(magenta(d,w,0,cut),0,'no magenta is left in the mouth');
  assert(below.equals(d.subarray(cut*w*4)),'the body and legs are unchanged');}
 result.push('R809: ゴミ箱の口の中に残った紫を、読み込む時に灰色にした PASS');
 // R811: the waste bin (props 3_2) stood on green and brown grass, which showed on the wood floor of the room and the shops (mobile-26). Loading clears it; the teal bin and its legs stay.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const CLEAR_GRASS=[^\n]*\nfunction clearGrassPixels[^\n]*\n/)[0];
  const {CLEAR_GRASS,clearGrassPixels,hueOf}=new Function(src+'return {CLEAR_GRASS,clearGrassPixels,hueOf};')();
  assert.deepEqual(CLEAR_GRASS,{'props:3_2':[.82,110]},'only the waste bin has its grass cleared');
  assert(html.includes('greyTop(name,key,entry);clearGrass(name,key,entry);'),'the loader clears the grass after loading');
  const file=path.join(root,'assets','props','props_r3_c2.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
  const count=(lo,hi,from,to)=>{let n=0;for(let i=from*w*4;i<to*w*4;i+=4){if(d[i+3]<16)continue;const x=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(x&&x[0]>=lo&&x[0]<=hi)n++;}return n;};
  const cut=Math.floor(h*.82),grass=count(0,110,cut,h),teal=count(140,220,cut,h),above=Buffer.from(d.subarray(0,cut*w*4));
  assert(grass>=500,'the bin stood on grass: '+grass);assert(teal>=500,'the bin legs are teal: '+teal);
  assert(clearGrassPixels(d,w,h,.82,110)>=grass,'every grass pixel is cleared');assert.equal(count(0,110,cut,h),0,'no grass is left under the bin');
  assert.equal(count(140,220,cut,h),teal,'the teal legs are kept');assert(above.equals(d.subarray(0,cut*w*4)),'the bin above the grass is unchanged');}
 result.push('R811: ゴミ箱の足元の草を、読み込む時に消した PASS');
 // R817: the neon signboard (station_sign 1_1) stood on tufts of grass and dirt that showed on the purple pavement (mobile-32). Loading clears them; the stone base, the post and the panel stay.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const CLEAR_BASE=[^\n]*\nfunction clearBasePixels[^\n]*\n/)[0];
  const {CLEAR_BASE,clearBasePixels,hueOf}=new Function(src+'return {CLEAR_BASE,clearBasePixels,hueOf};')();
  assert.deepEqual(Object.keys(CLEAR_BASE),['station_sign:1_1'],'only the neon signboard has its base cleared');
  assert(html.includes('clearGrass(name,key,entry);clearBase(name,key,entry);'),'the loader clears the base after the grass');
  const r=await runtime(),signs=[];for(const [id,m] of Object.entries(r.g.GAME_DATA.maps))for(const o of m.objects||[])if(o.kind==='station_sign'&&o.frame===3)signs.push(id+':'+o.id);
  assert.deepEqual(signs,['neon:neon_sign'],'frame 3 (row 1, col 1) is only the neon signboard: '+signs.join(','));
  const file=path.join(root,'assets','station_sign','station_sign_r1_c1.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
  const count=(lo,hi,from,to,smin=.4)=>{let n=0;for(let i=from*w*4;i<to*w*4;i+=4){if(d[i+3]<16)continue;const x=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(x&&x[0]>=lo&&x[0]<=hi&&x[1]>=smin&&x[2]>=.2)n++;}return n;};
  const solid=(from,to)=>{let n=0;for(let i=from*w*4;i<to*w*4;i+=4)if(d[i+3]>=16)n++;return n;};
  const cut=Math.floor(h*.80),grass=count(55,160,cut,h),blue=count(200,250,0,cut),above=Buffer.from(d.subarray(0,cut*w*4));
  assert(grass>=800,'the sign stood on grass: '+grass);assert(blue>=5000,'the panel is blue: '+blue);
  const P=CLEAR_BASE['station_sign:1_1'],xl=Math.round(w*P.xl),xr=Math.round(w*P.xr),yb=Math.round(h*P.yb);
  const rim=()=>{let n=0;for(let y=cut;y<=yb;y++)for(let x=xl;x<=xr;x++){const i=(y*w+x)*4;if(d[i+3]<16)continue;const q=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(!q||(q[2]>P.lmax||q[1]<.3)&&!(q[0]>=55&&q[0]<=160&&q[1]>=.3))n++;}return n;};
  const rimBefore=rim();assert(rimBefore>=6000,'the grey stone and its light rim fill the base: '+rimBefore);
  const cleared=clearBasePixels(d,w,h,P);assert(cleared>=grass,'every grass pixel is cleared: '+cleared);
  assert.equal(rim(),rimBefore,'the grey stone, its light rim and the dark outline inside the base are all kept');
  let darkGreen=0,under=0;for(let y=cut;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]<16)continue;if(y>yb)under++;const q=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(q&&q[0]>=55&&q[0]<=160&&q[1]>=.3)darkGreen++;}
  assert.equal(darkGreen,0,'no green is left, dark outlines of the tufts included');assert.equal(under,0,'nothing is left under the base');
  assert.equal(count(55,160,cut,h,.3),0,'no grass is left round the base');{let dirt=0;for(let i=cut*w*4;i<d.length;i+=4){if(d[i+3]<16)continue;const x=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(x&&(x[0]<=60||x[0]>=320)&&x[1]>=.3&&x[2]>=.2&&x[2]<=P.lmax)dirt++;}assert.equal(dirt,0,'no brown dirt or pink flower is left round the base');}
  assert(solid(cut,Math.floor(h*.95))>=8000,'the stone base and the post are kept: '+solid(cut,Math.floor(h*.95)));
  let outside=0;for(let y=cut;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>=16&&(x<Math.round(w*106/362)||x>Math.round(w*260/362)))outside++;assert.equal(outside,0,'nothing is left beside the base');
  assert(above.equals(d.subarray(0,cut*w*4)),'the panel above the base is unchanged');}
 result.push('R817: ネオンの看板の台の足元の草と土を、読み込む時に消した PASS');
 // R812: the park bench (props 1_0) had magenta key colour round and under its iron legs in the town park and ミナモ (square-25, desktop-25). Loading greys every such pixel; the wood and the green iron stay.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const GREY_TOP=[^\n]*\nfunction greyMagenta[^\n]*\n/)[0];
  const {GREY_TOP,greyMagenta,hueOf}=new Function(src+'return {GREY_TOP,greyMagenta,hueOf};')();
  assert.equal(GREY_TOP['props:1_0'],1,'the whole bench picture is greyed');
  const r=await runtime(),benches=[];for(const [id,m] of Object.entries(r.g.GAME_DATA.maps))for(const o of m.objects||[])if(o.kind==='props'&&o.frame===4)benches.push(id+':'+o.id);
  assert(benches.includes('town:bench')&&benches.includes('minamo:minamo_bench'),'the bench (props 4 = row 1, col 0) stands in the town park and ミナモ: '+benches.join(','));assert.equal(Math.floor(4/4)+'_'+4%4,'1_0','props frame 4 is the picture key 1_0 (4 columns)');assert(benches.length>=4,'the neon benches use it too: '+benches.join(','));
  const file=path.join(root,'assets','props','props_r1_c0.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
  const count=(lo,hi,from=0,to=h)=>{let n=0;for(let i=from*w*4;i<to*w*4;i+=4){if(d[i+3]<16)continue;const x=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(x&&x[0]>=lo&&x[0]<=hi&&x[1]>.25&&x[2]<=.85)n++;}return n;};
  const before=count(270,340),wood=count(10,40),iron=count(160,200),alpha=[];for(let i=3;i<d.length;i+=4)alpha.push(d[i]);
  assert(before>=300,'the bench had magenta: '+before);assert(count(270,340,Math.floor(h*.85))>=50,'some of it sits under the right legs (rows from 210)');
  assert.equal(greyMagenta(d,w,h,1),before,'every magenta pixel is greyed');assert.equal(count(270,340),0,'no magenta is left');
  assert.equal(count(10,40),wood,'the wood keeps its colour');assert.equal(count(160,200),iron,'the green iron keeps its colour');
  for(let i=3,k=0;i<d.length;i+=4,k++)if(d[i]!==alpha[k])assert.fail('the outline of the bench is unchanged');}
 result.push('R812: 公園のベンチの脚に残った紫を、読み込む時に灰色にした PASS');
 // R814: the ネオン trees stood on a round grass patch on the purple paving (desktop-32, mobile-32). bare:true draws them without it; the town and ミナモ trees keep their grass.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const BARE_FROM=[^\n]*\n/)[0];
  const {BARE_FROM,bareGrassPixels,hueOf}=new Function(src+'return {BARE_FROM,bareGrassPixels,hueOf};')();
  assert(html.includes('||o.bare&&bareFrame(o.kind,o.frame,o.flip)||o.roof!=null&&roofFrame('),'the field draws a bare tree with bareFrame');
  const r=await runtime(),trees=[];for(const [id,m] of Object.entries(r.g.GAME_DATA.maps))for(const o of m.objects||[])if(o.kind==='props'&&o.frame<=1&&/tree/.test(o.id))trees.push([id,o]);
  const neon=trees.filter(([id])=>id==='neon'),rest=trees.filter(([id])=>id!=='neon');
  assert(neon.length>=8&&neon.every(([,o])=>o.bare===true),'every ネオン tree is bare: '+neon.map(([,o])=>o.id+'='+o.bare).join(','));
  assert(rest.length>=10&&rest.every(([,o])=>!o.bare),'the town and ミナモ trees keep their grass');
  for(const f of ['props_r0_c0.png','props_r0_c1.png']){const file=path.join(root,'assets','props',f),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
   const count=(lo,hi,from,to=h)=>{let n=0;for(let i=from*w*4;i<to*w*4;i+=4){if(d[i+3]<16)continue;const x=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(x&&x[0]>=lo&&x[0]<=hi)n++;}return n;};
   const cut=Math.floor(h*BARE_FROM),grass=count(50,175,cut),trunk=count(0,49,cut),above=Buffer.from(d.subarray(0,cut*w*4));
   assert(grass>=500,f+' has a grass patch at the foot: '+grass);assert.equal(count(50,175,Math.floor(h*.7),cut)>0,true,f+': the crown above the cut is green');
   assert.equal(bareGrassPixels(d,w,h),grass,f+': every grass pixel is cleared');assert.equal(count(50,175,cut),0,f+': no grass is left');
   assert.equal(count(0,49,cut),trunk,f+': the brown trunk and roots stay');assert(trunk>=100,f+': the trunk reaches the foot: '+trunk);
   assert(above.equals(d.subarray(0,cut*w*4)),f+': the crown and trunk above the cut are unchanged');}}
 result.push('R814: ネオンの木の足元の草を消し、町とミナモの木は草を残した PASS');
 // R816: after the grass went, loose brown specks of soil stayed round the ネオン tree roots (mobile-32) and the shadow sat below the roots. bareSpecks clears every loose speck except pink petals and returns the lowest root row for the shadow.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const BARE_FROM=[^\n]*\n/)[0]+html.match(/const BARE_PETAL=[^\n]*\n/)[0]+html.match(/function bareSpecks[\s\S]*?return \{cleared,low\};\}\n/)[0];
  const {BARE_FROM,bareGrassPixels,bareSpecks,hueOf}=new Function(src+'return {BARE_FROM,bareGrassPixels,bareSpecks,hueOf};')();
  assert(html.includes('sp=bareSpecks(im.data,f.w,f.h)'),'bareFrame clears the loose specks');
  assert(html.includes("else if(o.bare&&bareFrame(o.kind,o.frame,o.flip)){const bf=bareFrame(o.kind,o.frame,o.flip)"),'a bare tree draws its own shadow');
  assert(/ellipse\(o\.x\*TILE,o\.foot-\(bf\.h-1-bf\.low\)\*s,/.test(html),'the bare tree shadow sits on the lowest root row');
  for(const f of ['props_r0_c0.png','props_r0_c1.png']){const file=path.join(root,'assets','props',f),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
   bareGrassPixels(d,w,h);const top=Math.floor(h*BARE_FROM),on=(x,y)=>d[(y*w+x)*4+3]>=16;
   const opaque=()=>{let n=0;for(let y=top;y<h;y++)for(let x=0;x<w;x++)n+=on(x,y);return n;};const before=opaque(),crown=Buffer.from(d.subarray(0,top*w*4));
   const specks=f==='props_r0_c0.png'?[[68,226],[163,226],[84,235],[170,222]]:[];/* the soil specks seen left and right of the roots in mobile-32 */for(const [x,y] of specks)assert(on(x,y),f+': a speck is there before at '+x+','+y);
   const r=bareSpecks(d,w,h);for(const [x,y] of specks)assert(!on(x,y),f+': the speck at '+x+','+y+' is cleared');assert(r.cleared>0,f+': some loose specks were cleared');assert.equal(opaque(),before-r.cleared,f+': only the cleared count went');
   assert(crown.equals(d.subarray(0,top*w*4)),f+': nothing above the cut changes');
   // every pixel left below the cut joins the trunk or is part of a pink petal
   const seen=new Uint8Array(w*h),grow=(x0,y0)=>{const st=[[x0,y0]],out=[];seen[y0*w+x0]=1;while(st.length){const [x,y]=st.pop();out.push([x,y]);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if(nx<0||nx>=w||ny<top||ny>=h||seen[ny*w+nx]||!on(nx,ny))continue;seen[ny*w+nx]=1;st.push([nx,ny]);}}return out;};
   let trunk=0;for(let x=0;x<w;x++)if(on(x,top)&&!seen[top*w+x]&&(on(x,top-1)||x>0&&on(x-1,top-1)||x<w-1&&on(x+1,top-1)))trunk+=grow(x,top).length;
   assert(trunk>=300,f+': the trunk and roots stay: '+trunk);let low=top-1;for(let y=top;y<h;y++)for(let x=0;x<w;x++)if(seen[y*w+x])low=Math.max(low,y);assert.equal(r.low,low,f+': low is the lowest root row');
   assert(h-1-r.low>=8&&h-1-r.low<=30,f+': the roots end above the frame bottom, so the shadow moves up: '+(h-1-r.low));
   let petals=0;for(let y=top;y<h;y++)for(let x=0;x<w;x++){if(seen[y*w+x]||!on(x,y))continue;const blob=grow(x,y);let rr=0,gg=0,bb=0;for(const [px,py] of blob){const i=(py*w+px)*4;rr+=d[i];gg+=d[i+1];bb+=d[i+2];}const n=blob.length*255,x2=hueOf(rr/n,gg/n,bb/n);assert(blob.length>=10&&x2&&(x2[0]>=290||x2[0]<=10)&&x2[1]>=.2,f+': a loose blob left at '+x+','+y+' is a pink petal');petals++;}
   if(f==='props_r0_c0.png')assert.equal(petals,0,'the green tree keeps no loose specks');else assert(petals>=9,'the pink tree keeps its fallen petals, the dark rose ones too: '+petals);}}
 result.push('R816: ネオンの木の根もとに残った土の粒を消し、影を根の下に寄せた PASS');
 // R810: BUG KING's battle frames (bugking 0_0..0_2) showed a pink strip of key colour down the left edge of the crown (mobile-51). Loading greys only that box; the rest of the picture stays.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const GREY_TOP=[^\n]*\nfunction greyMagenta[^\n]*\n/)[0];
  const {GREY_BOX,greyMagenta,hueOf}=new Function(src+'return {GREY_BOX,greyMagenta,hueOf};')();
  assert.deepEqual(Object.keys(GREY_BOX).sort(),['bugking:0_0','bugking:0_1','bugking:0_2','ryosei:0_0','ryosei:0_1','ryosei:0_2','ryosei:0_3'],'only the three BUG KING battle frames and the four command-battle hero frames (R831) are greyed in a box');
  assert(/box=GREY_BOX\[id\]/.test(html)&&html.includes('greyMagenta(im.data,c.width,c.height,box[3],box[2],270,box[0],box[1],box[4],box[5])')&&GREY_BOX['bugking:0_0'][4]===355,'the loader greys the box');
  const r=await runtime(),bk=r.g.GAME_DATA.enemies.bugking;assert(bk.art==='bugking'&&bk.animCols===3,'BUG KING battles use bugking frames 0-2 (row 0)');
  const magenta=(d,w,x0,x1,y0,y1,hi=355,maxL=.93)=>{let n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*w+x)*4;if(d[i+3]<16)continue;const q=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(q&&q[0]>=270&&q[0]<=hi&&q[1]>.25&&q[2]<=maxL)n++;}return n;};
  const red=(d,w)=>{let n=0;for(let y=20;y<32;y++)for(let x=90;x<110;x++){const i=(y*w+x)*4;if(d[i+3]<16)continue;const q=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(q&&(q[0]<20||q[0]>335)&&q[1]>.5)n++;}return n;};
  for(let c=0;c<3;c++){const [l,rt,t,bt,hi,ml]=GREY_BOX['bugking:0_'+c];const file=path.join(root,'assets','bugking','bugking_r0_c'+c+'.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
   const c0=Math.floor(w*l),c1=Math.floor(w*rt),r0=Math.floor(h*t),r1=Math.floor(h*bt);
   assert(magenta(d,w,96,105,28,74)>=60,'frame '+c+': the crown edge (columns 96-104, rows 28-73) had magenta');
   assert(r0>=32,'frame '+c+': the box starts under the red antenna ball (rows 25-31)');const redBefore=red(d,w);assert(redBefore>=20,'frame '+c+': the red antenna ball is there: '+redBefore);const keep=Buffer.from(d),before=magenta(d,w,c0,c1,r0,r1),outside=magenta(d,w,0,w,0,h)-before;
   assert.equal(greyMagenta(d,w,h,bt,t,270,l,rt,hi,ml),before,'frame '+c+': every magenta pixel in the box is greyed');
   assert.equal(magenta(d,w,c0,c1,r0,r1),0,'frame '+c+': no magenta is left on the crown edge');
   assert.equal(red(d,w),redBefore,'frame '+c+': the red antenna ball keeps its colour');
   assert.equal(magenta(d,w,0,w,0,h),outside,'frame '+c+': magenta outside the box (the sparks) stays');
   let changed=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i]!==keep[i]||d[i+1]!==keep[i+1]||d[i+2]!==keep[i+2]||d[i+3]!==keep[i+3]){changed++;assert(x>=c0&&x<c1&&y>=r0&&y<r1,'frame '+c+': only the box changes ('+x+','+y+')');}}
   assert.equal(changed,before,'frame '+c+': only the magenta pixels change');}}
 result.push('R810: BUG KING の王冠の左の縁に残った紫を、読み込む時に灰色にした PASS');
 // R831: the hero in command battles (ryosei 0_0..0_3) showed purple specks of key colour round the shoe soles (mobile-49/50/52). Loading greys magenta below 83% of the height; the shoes keep their colours.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const GREY_TOP=[^\n]*\nfunction greyMagenta[^\n]*\n/)[0];
  const {GREY_BOX,greyMagenta,hueOf}=new Function(src+'return {GREY_BOX,greyMagenta,hueOf};')();
  assert(/sprite\('ryosei',Math\.floor\(gameTime\/180\)%4,96/.test(html),'command battles draw the hero from ryosei frames 0-3 (row 0)');
  const vivid=(d,w,y0,y1)=>{let n=0;for(let y=y0;y<y1;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]<16)continue;const q=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(q&&q[0]>=270&&q[0]<=330&&q[1]>.5&&q[2]>=.25&&q[2]<=.75)n++;}return n;};
  const kind=(d,w,y0,y1,lo,hi)=>{let n=0;for(let y=y0;y<y1;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i+3]<16)continue;const q=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(q&&q[0]>=lo&&q[0]<=hi&&q[1]>.25)n++;}return n;};
  for(let c=0;c<4;c++){const [l,rt,t,bt,hi,ml]=GREY_BOX['ryosei:0_'+c];const file=path.join(root,'assets','ryosei','ryosei_r0_c'+c+'.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
   const r0=Math.floor(h*t);assert(r0>=200&&r0<=215,'frame '+c+': the box starts at the shoes, below the shorts and socks: '+r0);
   assert(vivid(d,w,r0,h)>=4,'frame '+c+': the shoe soles had vivid magenta: '+vivid(d,w,r0,h));
   const keep=Buffer.from(d),navy=kind(d,w,r0,h,200,250),orange=kind(d,w,r0,h,10,45);
   greyMagenta(d,w,h,bt,t,270,l,rt,hi,ml);
   assert.equal(vivid(d,w,0,h)-vivid(keep,w,0,r0),0,'frame '+c+': no vivid magenta is left at the shoes');
   assert.equal(kind(d,w,r0,h,200,250),navy,'frame '+c+': the navy of the shoes stays');assert.equal(kind(d,w,r0,h,10,45),orange,'frame '+c+': the orange of the shoes stays');
   for(let i=0;i<d.length;i+=4)if(d[i]!==keep[i]||d[i+1]!==keep[i+1]||d[i+2]!==keep[i+2]){assert((i>>2)/w>=r0,'frame '+c+': only the shoe rows change');assert.equal(d[i+3],keep[i+3],'frame '+c+': no pixel turns clear');}}}
 result.push('R831: 戦いの主人公の靴の裏に残った紫を、読み込む時に灰色にした PASS');
 // R792: the vending machine (the first enemy) had a purple smear of key colour under its feet and cans (mobile-48). Loading greys the bottom part; the red machine, red can and blue can keep their colours.
 {const src=html.match(/function hueOf[^\n]*\n/)[0]+html.match(/const GREY_TOP=[^\n]*\nfunction greyMagenta[^\n]*\n/)[0];
  const {GREY_BOTTOM,greyMagenta,hueOf}=new Function(src+'return {GREY_BOTTOM,greyMagenta,hueOf};')();
  assert.deepEqual(GREY_BOTTOM,{'enemies:0_0':[.85,250]},'only the vending machine has its bottom greyed');
  assert(/function greyTop\(name,key,entry\)\{const id=name\+':'\+key,low=GREY_BOTTOM\[id\]/.test(html),'the loader greys the vending machine bottom too');
  const r=await runtime();assert.equal(r.g.GAME_DATA.enemies.vending.frame,0,'the vending machine uses enemies frame 0 (row 0, col 0)');
  const purple=(d,w,from,to,lo,hi)=>{let n=0;for(let i=from*w*4;i<to*w*4;i+=4){if(d[i+3]<16)continue;const x=hueOf(d[i]/255,d[i+1]/255,d[i+2]/255);if(x&&x[0]>=lo&&x[0]<=hi&&x[1]>.25&&x[2]<=.85)n++;}return n;};
  const file=path.join(root,'assets','enemies','enemies_r0_c0.png'),w=fs.readFileSync(file).readUInt32BE(16),h=fs.readFileSync(file).readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
  const from=Math.floor(h*.85),before=purple(d,w,from,h,250,340),red=purple(d,w,from,h,341,360)+purple(d,w,from,h,0,20),blue=purple(d,w,from,h,190,240),top=Buffer.from(d.subarray(0,from*w*4));
  assert(before>=500,'the vending machine had purple under it: '+before);assert(red>=500,'the bottom has red too: '+red);
  assert.equal(greyMagenta(d,w,h,1,.85,250),before,'every purple pixel at the bottom is greyed');assert.equal(purple(d,w,from,h,250,340),0,'no purple is left at the bottom');
  assert.equal(purple(d,w,from,h,341,360)+purple(d,w,from,h,0,20),red,'the red machine and can keep their red');assert(blue>=100,'the bottom has the blue can: '+blue);assert.equal(purple(d,w,from,h,190,240),blue,'the blue can keeps its blue');assert(top.equals(d.subarray(0,from*w*4)),'the upper part is unchanged');}
 result.push('R792: 自販機の足元に残った紫を、読み込む時に灰色にした PASS');
 // R227: the station picture had a thin purple sliver far under its steps, drawn as a stray line below ネオン's えき. Loading clears the rows under the art; the lamps in the tower window stay.
 {assert(html.includes("const CLEAR_BELOW={'neon:1_1':.9,'tower:2_3':.85};"),'only the station and the floppy pile frames have their bottom rows cleared');assert(html.includes('despeck(name,key,entry);clearBelow(name,key,entry);'),'the loader clears them after loading');
  const r=await runtime();const st=r.g.GAME_DATA.maps.neon.objects.find(o=>o.id==='neon_station');assert(st&&st.kind==='neon'&&st.frame===4,'the station uses neon frame 4 (row 1, col 1)');
  const file=path.join(root,'assets','neon','neon_r1_c1.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
  const rows=(a,z)=>{let n=0;for(let y=a;y<z;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>16)n++;return n;},from=Math.floor(h*.9);
  assert(rows(from,h)>=40,'the sliver sits in the cleared rows: '+rows(from,h));assert.equal(rows(Math.floor(h*.83),from),0,'the station art ends well above them, so nothing of it is cut');
  assert(rows(85,87)>0,'the lower window lamp (rows 85-86) is part of the picture and is not touched');}
 result.push('R227: ネオンの えきの下に出ていた紫の線を消した PASS');
 // R739: the tower floppy pile (tower:2_3) carried a grey bit of the next sheet cell at its bottom, drawn as a stray line by its shadow, and the pile floated ~19px above the floor.
 {const file=path.join(root,'assets','tower','tower_r2_c3.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
  const rows=(a,z)=>{let n=0;for(let y=a;y<z;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>16)n++;return n;},from=Math.floor(h*.85);
  assert(rows(from,h)>=40,'the grey bit sits in the cleared rows: '+rows(from,h));assert.equal(rows(Math.floor(h*.75),from),0,'the pile ends well above them, so nothing of it is cut');
  let bottom=0;for(let y=0;y<from;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>16)bottom=y+1;
  const gap=(h-bottom)*70/h-64*h/248*Math.min(70/w,70/h);assert(gap>=-1&&gap<=4,'with the foot pad the pile base sits on its shadow (gap '+gap.toFixed(1)+'px at 70px)');
  assert(html.includes('entry.cleared=true;/* R739: measure the footprint again without the cleared bit */if(entry.band)scanAlpha(c,entry);'),'the footprint is measured again after clearing');
  assert(html.includes('scratch.width=img.naturalWidth||img.width;'),'scanAlpha can read a canvas');
  // The node fake canvas cannot run the second scan, so the browser footprint is worked out here the way scanAlpha does (alpha > 80, last solid row above the cleared rows).
  {let sb=-1;for(let y=from-1;y>=0&&sb<0;y--)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>80){sb=y;break;}const pad=64*70/248,colBottom=-70+70*(sb+1)/h+pad;
   assert(sb>=160&&sb<=175,'the rescanned footprint ends at the pile base (row '+sb+'), not at the grey bit');assert(Math.abs(colBottom)<=3,'the collider bottom meets the foot ('+colBottom.toFixed(1)+'px)');}
  const r=await runtime();for(const [m,id] of [['tower1','tw1_floppy'],['tower2','tw2_floppy']]){const o=r.g.GAME_DATA.maps[m].objects.find(x=>x.id===id);assert(o&&o.kind==='tower'&&o.frame===11,id+' uses tower frame 11');}}
 result.push('R739: 塔のフロッピーの山の下の灰色の線を消し、山を影の上に下ろした PASS');
 // R742: the idle talk button sat on the park sandbox with its dark fill (mobile-25); over sand or pond tiles it now takes the see-through behind look, without stepping up.
 {const i=html.indexOf('function coversPlayground(');assert(i>0,'coversPlayground exists');const src=html.slice(i,html.indexOf('\n',i));
  const f=new Function('TILE','return '+src.replace(/^function coversPlayground/,'function'))(48),m={tiles:['....','.::.','.~..']};
  assert.equal(f(m,48,48,96,96),true,'a box over a sand tile counts');assert.equal(f(m,48,96,96,144),true,'a box over a pond tile counts');
  assert.equal(f(m,0,0,48,48),false,'a box over grass only does not');assert.equal(f(m,0,48,48,96),false,'a box ending exactly at a sand tile edge does not');assert.equal(f({},0,0,99,99),false,'a map without tiles does not');
  assert(html.includes("talkLift=lift;el.classList.toggle('ground',!under&&talkIdle&&coversPlayground(m,x0,y0-lift,x1,y1-lift));"),'coverTalkBtn uses it for the see-through look of the idle button only, where the button really stands');
  {const rule=s=>(html.match(new RegExp(s.replace(/\./g,'\\.')+'\\{([^}]*)\\}'))||[])[1];assert(rule('#talk-btn.ground')&&rule('#talk-btn.ground')===rule('#talk-btn.behind')&&rule('#talk-btn.idle.ground')===rule('#talk-btn.idle.behind'),'the ground look is the same see-through style as behind');}
  {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();
   const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;const town=r.g.GAME_DATA.maps.town;r.g.debugWarp('town',town.spawn[0],town.spawn[1]);r.tick(16);r.tick(16);
   assert(btn.classes.has('ground')&&!btn.classes.has('behind'),'at the town spawn the button shows the sandbox through it');assert(!btn.style.translate,'it does not step up for the sandbox');}
  assert(/const TALK_LIFTS=\[96\]/.test(html)&&/if\(under\|\|talkLift&&covers\(0,false,32\)\)lift=/.test(html),'the step up still waits for people and signs only');}
 result.push('R742: 町の「話す」ボタンが公園の砂場に重なる時、砂場が透けて見えるようにした PASS');
 // R643: the right-facing ride frames (hero_ride row 2) carry the top of the next row's cap under the wheels, drawn as a small black piece about 20px under the hero on the title and outside.
 {assert(html.includes('const SPRITE_CROP_BOTTOM={hero_ride:{8:.85,9:.85,10:.85,11:.85}};'),'only the right-facing ride frames are cut at the bottom');
  for(let c=0;c<4;c++){const key='hero_ride r2_c'+c;
   const file=path.join(root,'assets','hero_ride','hero_ride_r2_c'+c+'.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
   const rows=(a,z)=>{let n=0;for(let y=a;y<z;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>16)n++;return n;},from=Math.floor(h*.85);
   assert(rows(from,h)>=200,key+': the cap piece sits in the cut rows: '+rows(from,h));assert.equal(rows(Math.floor(h*.78),from),0,key+': the hero and the wheels end above them, so nothing of the hero is cut');
   assert(rows(Math.floor(h*.7),Math.floor(h*.78))>0,key+': the wheels are drawn just above the gap');}
  const src=html.slice(html.indexOf('function sprite('),html.indexOf('function sprite(')+900);assert(/low=SPRITE_CROP_BOTTOM\[kind\]\?\.\[index\]\|\|0/.test(src)&&src.includes('Math.floor(f.h*low)*s'),'sprite() ends its clip at that part of the frame');}
 result.push('R643: キックボードの主人公の右向きの絵の下に出ていた黒い欠片を消した PASS');
 // R644: the right-facing ride frames end 53 rows above the others, so the wheels floated about 18px over the shadow when riding right.
 {const last=(r,c)=>{const file=path.join(root,'assets','hero_ride','hero_ride_r'+r+'_c'+c+'.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20);decoded.delete(file);const d=Buffer.from(pngPixels(file).data);decoded.delete(file);
   const lim=r===2?Math.floor(h*.85):h;let y0=-1;for(let y=0;y<lim;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>40){y0=y;break;}return{y:y0,h};};
  const pad=JSON.parse(html.match(/const SPRITE_FOOT_PAD=(\{.*?\});/)[1].replace(/(\w+):/g,'"$1":')).hero_ride;
  for(let c=0;c<4;c++){const o=last(0,c),rt=last(2,c);
   const low=rt.y+pad[8+c]*rt.h/248;assert(Math.abs(low-o.y)<=2,'hero_ride r2_c'+c+': the wheels end on the same row as the down-facing frame: '+low.toFixed(1)+' / '+o.y);}}
 result.push('R644: 右向きのキックボードの車輪が影より上に浮かない PASS');
 // R645: on the title Sora's glow was drawn over the rider, so he looked see-through each lap; Sora is drawn first now and the rider passes in front.
 {const body=(html.match(/function drawTitle\(\)\{[^\n]*/)||[''])[0];const so=body.indexOf('drawSora('),he=body.indexOf("sprite('hero_ride'");
  assert(so>=0&&he>=0,'drawTitle draws Sora and the rider');assert(so<he,'Sora is drawn before the title rider, so his body is not washed out by the glow');}
 result.push('R645: タイトルで主人公がソラの光の前を走り、体が透けて見えない PASS');
 // R647: after a town win the enemy kept its angry, red-eyed face and only faded; it now loses its colour and shows rising z marks.
 {const body=(html.match(/function drawBattle\(\)\{[^\n]*/)||[''])[0];assert(/if\(calm>0\)ctx\.filter=`saturate\(/.test(body),'drawBattle drains the beaten enemy colour');
  assert(/enemyName\(def\),def\.flip\);ctx\.globalAlpha=1;ctx\.filter='none';/.test(body),'drawBattle resets the canvas filter right after the enemy');assert(/if\(calm>=1&&hide<1\)calmZs\(/.test(body),'drawBattle shows z marks once the enemy is calm');
  assert(/function calmZs\(/.test(html),'calmZs is defined');}
 // R754: on the tall, narrow vending machine the first z sat on the machine's top-right corner; z marks now start outside the drawn picture's right edge.
 {const body=(html.match(/function drawBattle\(\)\{[^\n]*/)||[''])[0];assert(/calmZs\(270\+calmZx\(eArt,eFrame,eW,ep\.h\),/.test(body),'drawBattle starts the z marks from calmZx');
  const m=html.match(/function calmZx\(kind,frame,w,h\)\{[^\n]*/);assert(m,'calmZx is defined');
  const fx=new Function('frameFor','return '+m[0])(()=>({w:200,h:200}));assert(fx('enemies',0,190,190)>=101,'z marks start at least 6px right of a full-width picture');
  assert(new Function('frameFor','return '+m[0])(()=>null)('enemies',0,190,190)===190*.32,'without a picture the old offset stays');}
 result.push('R754: 倒した敵の z が、細い自販機の右上の角に重ならず絵の右から出る PASS');
 // R755: the indoor battle window was only a faint frame and read as a leftover box; its glass now has a night-sky fill and the frame matches the outdoor houses.
 {const m=html.match(/function battlePlace\(foot\)\{[^\n]*/);assert(m,'battlePlace is defined');const ins=m[0].slice(m[0].indexOf('}else{'));
  assert(/ctx\.globalAlpha=BATTLE_PANE_ALPHA(?:\*wk)?;ctx\.fillStyle=BATTLE_PANE;ctx\.fillRect\(376,254,108,70\)/.test(ins),'indoor window glass is filled');
  assert(ins.indexOf('BATTLE_PANE_ALPHA')<ins.indexOf('fillRect(370,248,120,6)'),'glass is drawn under the frame');
  assert(/ctx\.globalAlpha=BATTLE_ROOM_ALPHA(?:\*wk)?;ctx\.fillStyle='#0b1a2a';ctx\.fillRect\(370,248,120,6\)/.test(ins),'frame uses a firmer alpha');}
 result.push('R755: 戦いの部屋の窓にガラスの色が入り、消し残りの四角に見えない PASS');
 // R758: the indoor battle window floated with no wall around it; a curtain rod, curtains on both sides and a sill now frame it as a window in a wall.
 {const m=html.match(/function battlePlace\(foot\)\{[^\n]*/);const ins=m[0].slice(m[0].indexOf('}else{'));
  assert(/ctx\.fillRect\(352,238,156,4\)/.test(ins)&&/ctx\.fillRect\(362,330,136,7\)/.test(ins),'rod and sill frame the window');
  assert(/ctx\.globalAlpha=BATTLE_CURTAIN_ALPHA(?:\*wk)?;ctx\.fillStyle=BATTLE_CURTAIN;ctx\.fillRect\(354,242,16,88\);ctx\.fillRect\(490,242,16,88\)/.test(ins),'curtains hang on both sides');
  assert(/BATTLE_CURTAIN_ALPHA=\.4\d?/.test(html),'curtains are firmer than the glass');}
 result.push('R758: 戦いの部屋の窓に棒・カーテン・窓の台が付き、宙に浮いた四角に見えない PASS');
 // R802: the curtain rod (y 226) touched the word card's bottom edge (y 224), so the window looked pushed under the card. The window's top now starts 12px lower (shorter window); the sill keeps its place clear of Sora's glow (from y 336).
 {const m=html.match(/function battlePlace\(foot\)\{[^\n]*/);const ins=m[0].slice(m[0].indexOf('}else{'));const ys=[];
  ins.replace(/ctx\.fillRect\((\d+),(\d+),(\d+),(\d+)\)/g,(_,x,y,w,h)=>{if(+y<430)ys.push([+y,+y+ +h]);});
  const top=Math.min(...ys.map(r=>r[0])),bot=Math.max(...ys.map(r=>r[1]));
  assert(ys.length>=10,'the window parts are found');assert(top>=224+12,'the rod starts at least 12px below the word card (y 224), got '+top);assert(bot<=380-44+1,'the sill ends where Sora\'s glow begins, got '+bot);}
 result.push('R802: 戦いの部屋の窓の棒が、ことばカードの下の端から離れ、ソラの光にもかからない PASS');
 // R804: the summon name tag (centre x 270, 30px font, 12px padding) reached the room window's left curtain (x 354) and, with 7-letter names, the frame (x 370). While a summon is on screen the room window fades out, and it comes back as the summon leaves.
 {const m=html.match(/function battlePlace\(foot\)\{[^\n]*/);const ins=m[0].slice(m[0].indexOf('}else{'));
  assert(/const wk=roomWindowFade\(\);if\(wk>0\)\{/.test(ins),'R804: the room window is drawn only while roomWindowFade() > 0');
  for(const k of['BATTLE_PANE_ALPHA','BATTLE_ROOM_ALPHA','BATTLE_CURTAIN_ALPHA'])assert(ins.includes('ctx.globalAlpha='+k+'*wk;'),'R804: '+k+' is scaled by the fade');
   const src=html.match(/function roomWindowFade\(\)\{.*?return t<1700\?[^;]*;\}/);assert(src,'R804: roomWindowFade body found');
  const run=(cast,now)=>new Function('g','gameTime','return ('+src[0]+')()')({battle:{cast}},now);
  assert(run(null,0)===1,'R804: no summon, full window');assert(run({start:0},400)===0&&run({start:0},1600)===0,'R804: gone while the name tag shows');
  assert(run({start:0},0)===0&&run({start:0},1900)>0&&run({start:0},1900)<1&&run({start:0},2100)===1,'R804: gone as soon as the tag appears, and back as the tag fades out');
  const names=['ナオスライム','コードラゴン','サーチフクロウ','ペイントキメラ','ゼロ'];const right=Math.max(...names.map(n=>270+n.length*30/2+12));assert(right>354,'R804: the longest tag ('+right+') would reach the curtain, so the fade is needed');}
 result.push('R804: 呼び出しの間は部屋の窓を消し、名札がカーテンと枠にかからない PASS');
 // R759: outside the battle halo hid the dark houses but left their bright windows as floating dots; windows now fade with the halo and vanish where the houses cannot be seen.
 {const m=html.match(/function battlePlace\(foot\)\{[^\n]*/);const out=m[0].slice(m[0].indexOf('if(m.outside){'),m[0].indexOf('}else{'));
  assert(/battleWindowFade\(wx\+6,wy\+7,hep\)/.test(out)&&/ctx\.globalAlpha=BATTLE_WINDOW_ALPHA\*k/.test(out),'R759: each outside window takes its alpha from the halo cover');
  const f=html.match(/function battleWindowFade\(x,y,ep\)\{[^\n]*\}/),hc=html.match(/function battleHaloCover\(x,y,ep\)\{[^\n]*\}/);assert(f&&hc,'R759: battleWindowFade and battleHaloCover are defined');
  const fade=c=>new Function('battleHaloCover','return ('+f[0]+')')(()=>c)(0,0);
  assert(fade(0)===1&&fade(.5)===0&&fade(.6)===0&&fade(.85)===0&&fade(.3)>0&&fade(.3)<.5&&fade(.49)<.001,'R759: a window is full outside the halo, fades smoothly at its edge and is gone where the halo is thick');
  const halo=(html.match(/function battleHalo\(b,def\)\{[^\n]*/)||[''])[0];for(const s of['cx=270','cy=ep.bot-ep.h*.5','rx=def.boss?240:200','ry=ep.h*.5+60'])assert(halo.includes(s),'R759: battleHalo still uses '+s);for(const s of['rx=def.boss?240:200','ry=ep.h*.5+60','(x-270)/rx','(y-(ep.bot-ep.h*.5))/ry'])assert(hc[0].includes(s),'R759: battleHaloCover uses the same halo shape: '+s);
  const hcf=new Function('g','GAME_DATA','enemyPlace','HALO_CORE','HALO_SOLID','return ('+hc[0]+')')({battle:{type:'x'}},{enemies:{x:{}}},()=>({bot:385,h:190}),.85,.45);
  const hcb=new Function('g','GAME_DATA','enemyPlace','HALO_CORE','HALO_SOLID','return ('+hc[0]+')')({battle:{type:'y'}},{enemies:{y:{boss:true}}},()=>({bot:385,h:260}),.85,.45);
  assert(hcb(270+230,255)>0&&hcf(270+230,255)===0,'R759: a boss halo is wider, so its cover reaches further out');
  assert(Math.abs(hcf(270,290)-.85)<1e-9&&hcf(0,290)===0&&hcf(270+200*.7,290)>0&&hcf(270+200*.7,290)<.85,'R759: the cover follows the halo (solid in the middle, none outside it)');}
 result.push('R759: 外の戦いで、ぼかしに消えた家の窓だけが点々と浮いて残らない PASS');
 // R756: the tower pads at y 3.5 had their back post through the line at the foot of the wall; pads and warp cells now sit at y 3.8 so the whole pad stands on the floor (post top about 74px over the foot).
 {const ch4=scripts.find(s=>s.file==='v5/data/ch4.js').code,pads=[...ch4.matchAll(/tower\('tw[123r]_(?:up|down)',6,[\d.]+,([\d.]+),90,90/g)],cells=[...ch4.matchAll(/y:([\d.]+),warp:'tower/g)];
  assert.equal(pads.length,6,'six tower pads');assert.equal(cells.length,6,'six tower warp cells');
  for(const p of pads)assert(Number(p[1])*48-74>=2*48+10,'pad back post stays below the wall foot line (y '+p[1]+')');
  for(const c of cells)assert(pads.some(p=>p[1]===c[1]),'warp cell sits on a pad row (y '+c[1]+')');}
 result.push('R756: 塔の上へ・下への台が壁の下の線に刺さらず、床の上に乗る PASS');
 // R757: a strip of the map showed under the open talk box (28px above the stage's bottom); a dark fade under the box now covers it.
 {const m=html.match(/#stage:has\(>#dialogue:not\(\[hidden\]\)\)::after\{([^}]*)\}/);assert(m,'R757: dark fade rule under the talk box');
  const r=m[1],h=+(r.match(/height:(\d+)px/)||[])[1],stop=+(r.match(/#10292df2 (\d+)%/)||[])[1],db=+(html.match(/\.dialogue\{[^}]*bottom:(\d+)px/)||[])[1];
  assert(/bottom:0/.test(r)&&/pointer-events:none/.test(r)&&/z-index:9\b/.test(r),'fade sits at the bottom, below the box (z 10), and lets taps through');
  assert(h&&stop&&db&&h*(1-stop/100)>=db,'the fade is solid over the whole strip under the box ('+h+'px, '+stop+'%, box bottom '+db+'px)');}
 result.push('R757: 会話窓の下に地図の切れ端が見えず、暗い帯の上に窓が乗る PASS');
 // R765: slivers of the map showed beside the talk box (20px each side) because the fade was solid only 57px up; it must be solid over most of the box's height (min-height 238px).
 {const r=(html.match(/#stage:has\(>#dialogue:not\(\[hidden\]\)\)::after\{([^}]*)\}/)||[])[1]||'',h=+(r.match(/height:(\d+)px/)||[])[1],stop=+(r.match(/#10292df2 (\d+)%/)||[])[1],mh=+(html.match(/\.dialogue\{[^}]*min-height:(\d+)px/)||[])[1];
  assert(h&&stop&&mh&&h*(1-stop/100)>=mh*0.8,'R765: the fade is solid beside most of the talk box ('+h+'px, '+stop+'%, box '+mh+'px)');
  assert(h-mh-28<=60,'R765: the fade starts no more than 60px above the talk box, so the map above it stays clear');}
 result.push('R765: 会話窓の左右に地図の切れ端が見えない PASS');
 result.push('R647: 勝った後の敵は色が落ちて z が浮かび、おとなしくなったと分かる PASS');
 // R203: in the town (mobile-24) a pole across the road started right under the police officer's feet, so the officer read as standing on its top.
 {const r=await runtime();r.tick();let nPeople=0,nPosts=0;
  for(const id of ['town','minamo','neon']){const objs=r.g.GAME_DATA.maps[id].objects,people=objs.filter(o=>/^(npc|npc2|numberperson)$/.test(o.kind)),posts=objs.filter(o=>o.kind==='props'&&/^(minamo_)?(light|signal|pole)\d*$/.test(o.id));nPeople+=people.length;nPosts+=posts.length;
   for(const p of people)for(const q of posts){if(q.y<=p.y||Math.abs(q.x-p.x)>1)continue;const gap=(q.y*48-q.h)-p.y*48;assert(gap>=48,id+': '+q.id+' starts '+gap.toFixed(0)+'px under '+p.id+"'s feet (48px or more)");}}
  assert(nPeople>=20&&nPosts>=20,'the check still sees the people and the posts ('+nPeople+' / '+nPosts+')');
  const po=r.g.GAME_DATA.maps.town.objects.find(o=>o.id==='police');assert(po&&po.x===9.5&&po.y===19.6,'the police officer stands on the sidewalk across from the police box (R270)');}
 result.push('R203: 町の人が、すぐ下の電柱や信号のてっぺんに乗って見えない PASS');
 // R204: the TV pile in でんきや stuck 70px up into the plain back wall (rows 0-1 and the 10px lip), so by the exit it hid under the HUD (mobile-19).
 // It now stands on the floor; the boss talk tests above stand at y 5.8 (R677), under its foot.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.electric,o=m.objects.find(x=>x.id==='boss');
  assert(o&&o.enemy==='bugking','the TV pile is still the bug king spot');assert(o.y*48-o.h>=2*48+10,'the TV pile top ('+(o.y*48-o.h)+') stays below the wall lip ('+(2*48+10)+')');
  const sv=m.objects.find(x=>x.id==='server');assert(o.y<sv.y,'the pile still stands behind the server');}
 result.push('R204: でんきやの テレビの やま が、奥の壁にかからず床の上に立つ PASS');
 // R286 (R677: the camera is read by the door, since the room no longer scrolls): by the exit (camera at the room bottom, y = h*48-960+130) the pile's art top sat 8px under the goal bar below the HUD (mobile-19).
 // Its picture has ~40px of empty top, so the box top must be at least 140px down the screen for the visible top to clear the bar (~180).
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.electric,o=m.objects.find(x=>x.id==='boss');r.g.debugWarp('electric',...m.spawn);r.tick(400);const camY=r.g.camera.y,top=o.y*48-o.h-camY;
  assert(top>=140,'the TV pile box top is '+top.toFixed(0)+'px down the screen by the exit (140 or more)');
  const sv=m.objects.find(x=>x.id==='server');assert(sv.y-o.y>=1.5,'the server still stands in front with room to walk between ('+(sv.y-o.y).toFixed(1)+' tiles)');}
 result.push('R286: でんきやの入口で、テレビの やま の上が上の帯に隠れない PASS');
 // R288: the art's visible top (about 40/170 of the box is empty) sits about 10px lower than at R286 (182) so it clears the goal bar.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.electric,o=m.objects.find(x=>x.id==='boss');r.g.debugWarp('electric',...m.spawn);r.tick(400);const camY=r.g.camera.y,vis=o.y*48-o.h+o.h*40/170-camY;
  assert(vis>=188,'the TV pile visible top is '+vis.toFixed(0)+'px down the screen by the exit (188 or more)');assert(o.h>=150,'the TV pile stays boss sized ('+o.h+')');}
 result.push('R288: でんきやの入口で、テレビの やま の線が目当ての帯に重ならない PASS');
 // R509: in the browser the pile's drawn top is about 17px under its box top and the goal bar ends about 173px down the screen, so they touched; the box top now stands 168px or more down by the exit (a 10px gap or more).
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.electric,o=m.objects.find(x=>x.id==='boss');r.g.debugWarp('electric',...m.spawn);r.tick(400);const camY=r.g.camera.y,top=o.y*48-o.h-camY,sv=m.objects.find(x=>x.id==='server');
  assert(top+17>=173+10,'the TV pile drawn top is '+(top+17).toFixed(0)+'px down by the exit (183 or more, 10px under the goal bar)');assert(sv.y-o.y>=1.5,'room to walk between the pile and the server ('+(sv.y-o.y).toFixed(1)+')');}
 result.push('R509: でんきやの入口で、テレビの やま の線と目当ての帯の間が10pxあく PASS');
 // R543: R538 covers the strip above the room's top line (hudTop+12, about 196px down in the browser) while this tall room scrolls, so by the exit the pile's drawn top (17px under its box top) must sit 10px or more under that cover, not cut flat by it.
 // R677: the room is 14 rows now and stays still, so nothing is covered by the exit; the pile's drawn top must sit 6px or more under the room top line (hudTop+12) instead.
 {const r=await runtime();r.tick();const m0=r.g.GAME_DATA.maps.electric;r.g.debugWarp('electric',...m0.spawn);r.tick(400);const m=r.g.GAME_DATA.maps.electric,o=m.objects.find(x=>x.id==='boss'),sv=m.objects.find(x=>x.id==='server'),cover=Math.max(r.g.roomTopCover,r.g.hudTop+12),drawn=o.y*48-o.h+17-r.g.camera.y;
  assert.equal(r.g.roomTopCover,0,'R677: the still room has no top cover by the exit');assert(drawn>=cover+6,'the TV pile drawn top is '+drawn.toFixed(0)+'px down by the exit, 6px or more under the room top line ('+cover+')');assert(sv.y-o.y>=1.5,'room to walk between the pile and the server ('+(sv.y-o.y).toFixed(1)+')');}
 result.push('R543: でんきやの入口で、テレビの やま の上が部屋の上のおおいで切れない PASS');
 // R510: over a building the see-through HUD plate was only 35% dark, so the shop's pots and steps sat right behind 「85％」; it is now about 55% dark (the building still shows, the words sit on a calmer plate).
 {const css=(html.match(/#hud\.over \.panel\{[^}]*\}/)||[''])[0],a=parseInt((css.match(/background:#16353b([0-9a-f]{2})/)||[])[1],16);assert(a>=0x80&&a<=0xa0,'R510: the see-through HUD plate is about half dark (0x80..0xa0): '+css);}
 result.push('R510: 上の表示の後ろに建物が来た時、表示の地を半分くらいの濃さにした PASS');
 // R511: the chapter and THE END card was 93% dark, so the title's trees and houses showed through behind its lines; it is now a solid plate.
 {const css=(html.match(/#ending-card\{[^}]*\}/)||[''])[0];assert(/background:#16353b(ff)?[;}]/.test(css),'R511: the ending card plate is solid: '+css);}
 result.push('R511: 章の終わりとおしまいの札の地を不透明にした PASS');
 // R205: in ミナモ (mobile-20) the tired dad stood at y 18.9, in the middle of the road rows 18-19, so he read as standing in traffic.
 {const r=await runtime();r.tick();let n=0;
  for(const [id,m] of Object.entries(r.g.GAME_DATA.maps)){if(!m.tiles)continue;for(const o of m.objects.filter(o=>/^(npc|npc2|numberperson)$/.test(o.kind))){n++;const t=m.tiles[Math.floor(o.y)]&&m.tiles[Math.floor(o.y)][Math.floor(o.x)];assert(t!=='='&&t!=='~',id+': '+o.id+' does not stand on a road or water tile ('+t+')');}}
  assert(n>=20,'the check still sees the people ('+n+')');
  const d=r.g.GAME_DATA.maps.minamo.objects.find(o=>o.id==='minamo_dad');assert(d&&d.dialogue==='minamoDad','the tired dad is still in ミナモ');}
 result.push('R205: 町の人が、車道や川の上に立たない PASS');
 // R206: the town park sign (mobile-25) hung its board and words over the road rows 26-28; the board is now as small as its 24px words allow and the words stand on the sidewalk side of the road.
 for(const mode of ['kids','adult']){const r=await runtime();r.tick();r.start(mode);r.tick(1000);const m=r.g.GAME_DATA.maps.town,o=m.objects.find(x=>x.id==='parksign');
  r.g.debugWarp('town',o.x,o.y+1.8);r.tick(16);r.canvasCalls.length=0;r.tick(16);
  const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===(mode==='adult'?A('こうえん'):'こうえん')).at(-1),img=r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).endsWith('props_r2_c3.png')&&Math.abs(c[2]+c[4]/2-txt?.[2])<4).at(-1);
  assert(txt&&img,'park sign art and words are drawn');const shift=img[3]+img[5]-o.y*48,roadEnd=29*48+shift;
  assert(m.tiles[28][Math.floor(o.x)]==='='&&m.tiles[29][Math.floor(o.x)]==='+','rows 28/29 are still road/sidewalk at the sign');
  assert(txt[3]>=roadEnd,'the words こうえん stand on the sidewalk side of the road (words bottom '+(txt[3]-shift)+', road ends '+(29*48)+')');
  assert(o.w<240,'the board is smaller than before');}
 result.push('R206: 町の「こうえん」の看板の字が、車道の上にかからない PASS');
 // R207: after R206 the park sign's right post stood right behind the bench (mobile-25); the bench now sits well below the sign's feet.
 // R252: the sign, bench and grandpa are measured from the pictures as drawn (centred on x, feet at y), so each gap is in drawn pixels.
 {const r=await runtime();const m=r.g.GAME_DATA.maps.town,f=id=>m.objects.find(x=>x.id===id),s=f('parksign'),b=f('bench'),gp=f('grandpa');
  assert(s&&b&&gp,'park sign, bench and grandpa are in town');
  const drawn=(o,dir)=>{const file=path.join(root,'assets',dir,dir+'_r'+Math.floor(o.frame/4)+'_c'+o.frame%4+'.png'),hd=fs.readFileSync(file),w=hd.readUInt32BE(16),h=hd.readUInt32BE(20),{data}=pngPixels(file),k=Math.min(o.w/w,o.h/h);
   const on=(x,y)=>data[(y*w+x)*4+3]>128,cols=(y0,y1)=>{const c=[];for(let x=0;x<w;x++){let n=0;for(let y=y0;y<y1;y++)n+=on(x,y);c.push(n>0);}return c;};
   let top=0;while(top<h&&!cols(top,top+1).some(Boolean))top++;
   return {k,w,h,top:o.y*48-(h-top)*k,cols,px:x=>o.x*48+(x-w/2)*k};};
  const S=drawn(s,'props'),B=drawn(b,'props'),G=drawn(gp,'npc');
  // the posts are the opaque columns under the board and above the grass tufts at their feet (77-81% down the picture), split at the gap in the middle
  const low=S.cols(Math.round(S.h*.77),Math.round(S.h*.81)),xs=low.map((v,x)=>v?x:-1).filter(x=>x>=0),mid=S.w/2,lp=xs.filter(x=>x<mid),rp=xs.filter(x=>x>mid);
  assert(lp.length&&rp.length,'the two sign posts are found in the picture');
  const postL=[S.px(Math.min(...lp)),S.px(Math.max(...lp))],postR=[S.px(Math.min(...rp)),S.px(Math.max(...rp))];
  const bc=B.cols(0,B.h).map((v,x)=>v?x:-1).filter(x=>x>=0),bench=[B.px(Math.min(...bc)),B.px(Math.max(...bc))];
  const gc=G.cols(Math.round(G.h*.5),Math.round(G.h*.75)).map((v,x)=>v?x:-1).filter(x=>x>=0),body=[G.px(Math.min(...gc)),G.px(Math.max(...gc))];
  const info=JSON.stringify({postL,postR,bench,body,board:S.top});
  assert(bench[0]-postL[1]>=8&&postR[0]-bench[1]>=8,'the bench stands between the sign posts with 8px on each side '+info);
  assert(b.y-s.y>=1.5&&B.top-s.y*48>=8,'the bench back stays below the sign feet '+info);
  // the board keeps a gap over the road rows 26-28
  assert(S.top-29*48>=12,'the park sign board stays 12px off the road '+info);
  // the left post stands on grass, almost a tile from the pond's rim
  const pondRight=Math.max(...m.tiles.slice(31,34).map(row=>row.lastIndexOf('~')+1))*48;assert(postL[0]-pondRight>=24&&postL[1]-pondRight>=40,'the left sign post keeps clear of the pond '+info+' pond '+pondRight);
  // grandpa stands beside the bench, not in it
  assert(Math.abs(gp.y-b.y)>=1.2||bench[0]-body[1]>=16||body[0]-bench[1]>=16,'grandpa stands clear of the bench '+info);
  assert(b.y<m.h-1,'the bench stays inside the park');
  // R788: at feet y 34.7 the bench's legs fell under the bottom edge of the arrival view (about y 34.26) and its blur band (mobile-25, desktop-25).
  assert(b.y<=34.3,'R788: the bench stands whole in the arrival view, feet y '+b.y);
  // R687: grandpa's back stood about 16px from the left post and read as leaning on it (mobile-25); his whole picture keeps 24px off it.
  const gall=G.cols(0,G.h).map((v,x)=>v?x:-1).filter(x=>x>=0);assert(postL[0]-G.px(Math.max(...gall))>=24,'R687: grandpa keeps 24px off the left sign post '+info);
  const sandLeft=Math.min(...m.tiles.slice(31,34).map(row=>row.indexOf(':')))*48;assert(sandLeft-postR[1]>=1,'R687: the right sign post stays off the sandbox rim '+info+' sand '+sandLeft);}
 result.push('R207: 町の公園のベンチが、看板の柱にくっつかない PASS');
 result.push('R687: 町の公園のおじいさんが、看板の左の柱から24px離れて立つ PASS');
 // R253: ミナモ's station stood as the bus stop's red and white sign, so the town read as having two bus stops; it now has the train sign.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.minamo,st=m.objects.find(o=>o.id==='minamo_station'),bus=m.objects.find(o=>o.id==='minamo_bus');
  assert(st&&bus,'ミナモ has a station and a bus stop');assert.equal(st.event,'trainStop');
  assert(st.kind==='station_sign'&&st.frame===0,'the station uses the train sign picture '+st.kind+' '+st.frame);
  assert(!(st.kind===bus.kind&&st.frame===bus.frame),'the station does not share the bus stop picture');
  assert(fs.existsSync(path.join(root,'assets','station_sign','station_sign_r0_c0.png')),'the train sign picture is there');
  assert(!'=~'.includes(m.tiles[Math.floor(st.y)][Math.floor(st.x)]),'the sign stands off the road and water');}
 result.push('R253: ミナモの駅が、バスていと同じ札ではなく電車の札になった PASS');
 // R254: three ミナモ lamps by the north-south road stood on the grass beside the sidewalk (mobile-20); every lamp now stands on a sidewalk, off the road.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.minamo,lights=m.objects.filter(o=>o.id.startsWith('minamo_light'));
  assert(lights.length>=6,'ミナモ keeps its lamps '+lights.length);
  for(const l of lights){assert.equal(m.tiles[Math.floor(l.y)][Math.floor(l.x)],'+',l.id+' stands on a sidewalk ('+l.x+','+l.y+')');
   for(const dx of [-.25,.25])assert(!'=~'.includes(m.tiles[Math.floor(l.y)][Math.floor(l.x+dx)]),l.id+' pole stays off the road and water');}}
 result.push('R254: ミナモの街灯が、草の上ではなく歩道に立つ PASS');
 // R208: in the 1st chapter park (mobile-25) the kid in the sandbox, grandpa and the musician stood so close that their three grey spirits bunched into one cloud over the sandbox and read as the town noises.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();if(!r.g.summons.length)r.g.state.summons=['nao'];
  r.g.debugWarp('town',7,25.5);r.tick(32);const town=r.g.GAME_DATA.maps.town,ids=['kid','grandpa','musician'],sp=r.g.spirits.filter(s=>ids.includes(s.id));
  assert.equal(sp.length,3,'the three park people show their spirits '+JSON.stringify(sp));
  for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){const a=sp[i],b=sp[j];assert(Math.abs(a.x-b.x)>=90||Math.abs(a.y-b.y)>=75,'the halos of '+a.id+' and '+b.id+' do not touch '+JSON.stringify([a,b]));}
  for(const id of ['grandpa','musician']){const o=town.objects.find(x=>x.id===id);for(const dx of [-.4,0,.4])assert(!'~=:'.includes(town.tiles[Math.floor(o.y)][Math.floor(o.x+dx)]),id+' stands on grass, not in the pond, sandbox or road');}}
 result.push('R208: 1しょうの公園で、3人の守護霊がかたまって見えない PASS');
 // R214: at the ミナモ crossing (mobile-20) the left post of the town sign stuck into the cherry tree's crown. The crown is about 85% of the tree picture's width, the sign board about 75% of its own.
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,sign=m.objects.find(o=>o.id==='minamo_sign');
  for(const t of m.objects.filter(o=>o.id.startsWith('minamo_tree'))){const gap=Math.abs(t.x-sign.x)*48-(t.w*.85+sign.w*.75)/2;
   assert(gap>=8||Math.abs(t.y-sign.y)>3,t.id+' crown stays off the minamo sign, gap '+gap.toFixed(1)+'px');}
  const w=m.objects.find(o=>o.id==='minamo_wall2'),t=m.objects.filter(o=>o.id.startsWith('minamo_tree')).sort((a,b)=>Math.hypot(a.x-sign.x,a.y-sign.y)-Math.hypot(b.x-sign.x,b.y-sign.y))[0];
  assert((t.x-w.x)*48-(t.w*.85+w.w)/2>=8,'the moved tree keeps off the worry wall');}
 result.push('R214: ミナモの十字路で、看板が桜の木にささって見えない PASS');
 // R215: in the ミナモ park the bench's right end stood against the left post of the こうえん sign. The bench moved west under the sandbox and the dog stepped down beside it.
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,f=id=>m.objects.find(o=>o.id===id),s=f('minamo_parksign'),b=f('minamo_bench'),d=f('minamo_dog');
  const gap=(s.x-b.x)*48-(s.w*.75+b.w)/2;assert(gap>=24,'the bench stays clear of the park sign posts, gap '+gap.toFixed(1)+'px');
  assert(Math.abs(d.x-b.x)*48>=(d.w+b.w)/2||(d.y-b.y)*48>=d.h,'the dog does not stand inside the bench');
  for(const o of [b,d])assert(m.tiles[Math.floor(o.y)][Math.floor(o.x)]==='.',o.id+' stands on the park grass');
  const sandBottom=Math.max(...m.tiles.map((r,y)=>r.includes(':')?y+1:0));assert((b.y-sandBottom)*48>=55,'the bench back stays below the sandbox edge');}
 result.push('R215: ミナモ公園のベンチが、看板の柱にくっつかない PASS');
 // R219: after ナオスライム was called, its three water-blue blocks stayed under the slime for the whole hold and looked like block legs. Like the paint drops, they now show only for the first 0.9 s.
 {const m=html.match(/if\(b\.cast\.id==='nao'([^{]*)\{[^}]*'#8de2ff'/);assert(m,'the Naoslime effect is found');
  const lim=/&&t<(\d+)/.exec(m[1]);assert(lim&&Number(lim[1])<=900,'the Naoslime blocks stop by the heal at 0.9 s');}
 result.push('R219: ナオスライムを呼んだ後、水色の四角が足のように残らない PASS');
 // R799: at the end of the 0.9 s the three blocks lined up at one height over the slime's feet and read as leftovers. They fade out and rise apart.
 {const m=html.match(/if\(b\.cast\.id==='nao'&&t<900\)\{([^}]*)'#8de2ff'/);assert(m,'the Naoslime effect is found');
  assert(/globalAlpha=a0\*k/.test(m[1]),'the Naoslime blocks fade out with the effect');assert(/-\(1-k\)\*\(60\+i%2\*24\)/.test(m[1]),'the Naoslime blocks rise apart instead of lining up');}
 result.push('R799: ナオスライムの水色の四角が、横一列に並んで残らず薄くなって消える PASS');
 // R225: the cherry tree by the town park sandbox stood on the sandbox's right rim and read as growing in the sand. It moved onto the grass column between the sand and the sidewalk.
 // R688: the cherry tree left the park (it was cut in half at the arrival view's right edge), so every tree is checked: none stands in or on the sandbox's rim.
 {const m=(await runtime()).g.GAME_DATA.maps.town,trees=m.objects.filter(o=>/^tree/.test(o.id));assert(trees.length>=5,'the town still has its trees');
  for(const t of trees){const row=m.tiles[Math.floor(t.y)],sandLeft=row.indexOf(':'),sandRight=row.lastIndexOf(':')+1;
   assert(row[Math.floor(t.x)]!==':',t.id+' does not stand in the sandbox');
   if(sandLeft>=0)assert(t.x*48+t.w*.2<=sandLeft*48||(t.x-sandRight)*48>=t.w*.2,t.id+' keeps its grass tuft off the sandbox rim');}}
 result.push('R225: 町の公園の桜の木が、砂場のふちに立たない PASS');
 // R226: in the own room the ↓ plate sat in the middle of the stairs picture and hid the stairwell. No plate is drawn on an exit that has stairs.
 {const r=await runtime();r.g.debugWarp('room');r.tick(300);while(r.g.dialogue)r.dialogue();r.canvasCalls.length=0;r.tick(16);
  const m=r.g.GAME_DATA.maps.room,p=m.portals[0],st=m.objects.find(o=>o.id==='stairs');assert(st&&Math.abs(st.x-p.x)<=1,'the stairs stand at the room exit');
  // R528: the room's exit now has a 「← 外へ」 plate too, but beside the stairs picture (plate), never on it.
  assert(!r.canvasCalls.some(c=>c[0]==='fillText'&&c[1]==='↓'),'no ↓ is drawn away from the exit');const arrow=r.canvasCalls.find(c=>c[0]==='fillText'&&c[1]==='←');assert(arrow,'the room exit has a ← plate pointing at the stairs (R528)');assert(p.sign==='そとへ'&&p.plate,'the room exit has words and its own plate spot');
  const plateL=arrow[2]-26,plateT=arrow[3]-10-17,stairR=st.x*48+st.w/2,stairT=st.y*48-st.h;assert(plateL>=stairR+8,'the plate starts right of the stairs picture: '+plateL+' vs '+stairR);
  assert(plateL+[...p.sign].length*24+58<=m.w*48,'the plate stays inside the room');assert(plateT>=stairT&&plateT+34<=st.y*48+10,'the plate stands level with the stairs');
  r.g.debugWarp('store');r.tick(300);while(r.g.dialogue)r.dialogue();r.canvasCalls.length=0;r.tick(16);
  assert(r.canvasCalls.some(c=>c[0]==='fillText'&&c[1]==='↓'),'the same frame check sees the ↓ plate in the shop');}
 result.push('R226: 自分の部屋の階段に「↓」の札が重ならない PASS');
 result.push('R528: 自分の部屋の階段の横に「← 外へ」の札が立つ PASS');
 // R529: the talk box was the panel color at 93% (#16353bee), so over the bright town the park board and the cherry tree showed through the words. The talk box is solid now, also while it has focus.
 {const css=html.match(/<style>([\s\S]*?)<\/style>/)[1],rules=[...css.matchAll(/(^|})([^{}]*\bdialogue\b[^{}]*)\{([^}]*)\}/g)].filter(m=>/(^|,)\s*[.#]dialogue(:focus|:focus-visible)?\s*(,|$)/.test(m[2]));
  assert(rules.length>=2,'the talk box rules are found');for(const m of rules){const bg=m[3].match(/background(?:-color)?:\s*(#[0-9a-f]+)/i);if(bg)assert(bg[1].length===7||bg[1].length===4,'the talk box background is solid: '+m[2]+' '+bg[1]);}
  assert(rules.some(m=>/^\.dialogue$/.test(m[2].trim())&&/background:#16353b(;|$)/.test(m[3])),'the .dialogue rule sets a solid background');}
 result.push('R529: 会話の窓が透けず、後ろの町が見えない PASS');
 // R530: the battery nub (.batt::after, right:-8px) sticks out 5px past the 32px box, so the 7px right margin left 2px before 100%. The gap after the nub now matches the 10px before the icon. In compact (scale 1.25, 31px letters) both gaps are about 6px so the row grows by only 1px, since the 31px row already runs past the card at high levels.
 {const css=html.match(/<style>([\s\S]*?)<\/style>/)[1],px=v=>parseFloat(v);const base=css.match(/(?:^|}|\*\/)\.batt\{([^}]*)\}/),nub=css.match(/\.batt::after\{([^}]*)\}/),cmp=css.match(/#stage\.compact \.batt\{([^}]*)\}/);
  assert(base&&nub&&cmp,'the battery icon rules are found');const w=px(base[1].match(/width:(\d+)px/)[1]),bd=px(base[1].match(/border:(\d+)px/)[1]),mg=base[1].match(/margin:0 (\d+)px 0 (\d+)px/).slice(1).map(px),r=-px(nub[1].match(/right:(-?\d+)px/)[1]);
  const out=w-bd+r-w,gap=mg[0]-out;assert(gap>=8&&Math.abs(gap-mg[1])<=2,'gap after the nub '+gap+' vs before the icon '+mg[1]);
  const sc=px(cmp[1].match(/scale\(([\d.]+)\)/)[1]),cm=cmp[1].match(/margin:0 (\d+)px 0 (\d+)px/).slice(1).map(px),half=w/2,cGap=cm[0]-((half-bd+r)*sc-half),cLeft=cm[1]-(half*sc-half);assert(cGap>=6&&Math.abs(cGap-cLeft)<=2&&cm[0]+cm[1]<=27,'compact gap after the nub '+cGap+' vs before '+cLeft);}
 result.push('R530: 電池の絵と「100％」の間が、絵の前と同じくらい空く PASS');
 // R531: in compact (31px) 「Lv 10　HP 168」 plus the battery ran past the top card; the line steps down to a 24px-or-more size only when it overflows, checked on every HUD update and measure.
 {const css=html.match(/<style>([\s\S]*?)<\/style>/)[1],tight=css.match(/#stage\.compact #field-status\.tight\{font-size:(\d+)px\}/);assert(tight&&+tight[1]>=24&&+tight[1]<31,'the tight status size is 24px or more and smaller than 31px');
  const fit=html.match(/function fitStatus\(\)\{([^\n]*?)\}\n/);assert(fit&&/scrollWidth>s\.clientWidth/.test(fit[1])&&/classList\.remove\('tight'\)/.test(fit[1]),'fitStatus measures the line and clears tight first');
  assert(/function updateHud\([^\n]*fitStatus\(\);\}\n/.test(html),'updateHud fits the status line');assert(/function measureHud\(\)\{fitStatus\(\);/.test(html),'measureHud fits the status line');}
 result.push('R531: 小さい画面で Lv が2けたでも、上の札の字が枠を越えない PASS');
 // R532: on a phone the noise band touched the goal strip under the top card; it now starts below the HUD line (hudTop) whatever its height.
 {const src=html.match(/function noiseRow\([^\n]*/)[0];
  for(const hud of [150,190,215,260])for(let k=0;k<300;k++){const f=new Function('g','camera','TILE','H','dimensions','BIG','hudTop','fieldSignRects','const fieldFaceRows=[];'+src+'\nreturn noiseRow;')({y:5000},{y:0},48,960,o=>({w:o.w,h:o.h}),()=>false,hud,[]);const y=f(null);
   assert(y!==-999,'a free row is found');assert(y-22>=hud+8,'the band starts under the HUD line '+[hud,y]);assert(y>=180&&y<=720,'still inside the field '+y);}}
 result.push('R532: 町のノイズの帯が、上の目標の帯に付かない PASS');
 // R766: with the talk box open, the noise band flashed just above it and read as a torn edge of the box; it now keeps clear of the box's dark fade (300px up from the bottom, R765).
 {const src=html.match(/function noiseRow\([^\n]*/)[0];assert(/R766/.test(src)&&/Math\.min\(H-300,dl\.offsetTop\|\|H\)-24/.test(src)&&/hi=Math\.min\(H-240,tt-23\)/.test(src),'noiseRow keeps the talk fade clear');
  assert(/height:300px;background:linear-gradient\(#10292d00/.test(html),'the talk fade is still 300px tall');
  const mk=(open,top=694)=>new Function('g','camera','TILE','H','dimensions','BIG','hudTop','fieldSignRects','$','const fieldFaceRows=[];'+src+'\nreturn noiseRow;')({y:5000},{y:0},48,960,o=>({w:o.w,h:o.h}),()=>false,190,[],()=>({hidden:!open,offsetTop:top}));
  for(let k=0;k<200;k++){const y=mk(true,560)(null);assert(y!==-999&&y+22<560-24,'a taller box keeps the band above its top '+y);}
  let low=0;for(let k=0;k<400;k++){const y=mk(true)(null);assert(y!==-999,'a free row is found with the talk box open');assert(y+22<960-300-24,'the band stays above the talk fade '+y);if(mk(false)(null)+22>=960-324)low++;}
  assert(low>0,'without the talk box the band can still use the low rows');}
 result.push('R766: 会話窓が出ている間、ノイズの帯が窓のすぐ上に出ない PASS');
 // R767: the wall clock (interior 14) got the round floor shadow under its foot, so it seemed to float in front of the wall; things hung on the wall have no floor shadow.
 {assert(/function wallHung\(o\)\{return o\.kind==='interior'&&o\.frame===14;\}/.test(html),'R767: wallHung marks the wall clock');
  assert(html.includes("else if(o.kind!=='fan'&&!wallHung(o))ellipse(o.x*TILE,o.foot-2,"),'R767: the floor shadow skips things hung on the wall');
  const r=await runtime(),clocks=[];for(const [id,m] of Object.entries(r.g.GAME_DATA.maps))for(const o of m.objects||[])if(o.kind==='interior'&&o.frame===14)clocks.push(id+':'+o.id);
  assert(clocks.length>=4,'R767: the clocks are found ('+clocks.join(',')+')');}
 result.push('R767: 壁の時計の下に床の影が出ない PASS');
 // R770: the battle waves stopped at y 580, so beside the HP and log panels the side margins turned flat under a cut-off wave; they now run to the bottom.
 {const i=html.indexOf('function drawBattle(){'),body=html.slice(i,html.indexOf('\n',i));
  assert(body.includes('for(let y=0;y<H+24;y+=12){'),'R770: the battle waves are drawn down to the bottom of the screen');assert(!body.includes('y<580;'),'R770: the waves no longer stop at 580');}
 result.push('R770: 戦いの背景の波が画面の下の端まで続く PASS');
 // R533: outside, a grey spirit by a head near the top sat in the row of the goal strip; it now starts under the HUD line (hudTop) but never below the feet, and indoors keeps the floor rule.
 {const src=html.match(/function spiritBase\([^\n]*/)[0],mk=(outside,camY,hud)=>new Function('g','GAME_DATA','camera','hudTop','SPIRIT_FLOOR_TOP',src+'\nreturn spiritBase;')({map:'m'},{maps:{m:{outside}}},{y:camY},hud,154);
  for(const hud of [190,215,260])for(const side of [-1,0,1])for(let foot=hud-40;foot<hud+400;foot+=7){const o={foot:1000+foot,h:80},b=mk(true,1000,hud)(o,side),plain=side?o.foot-62:o.foot-o.h-2;
   assert(b>=plain,'never lifted '+[hud,side,foot]);assert(b<=Math.max(plain,o.foot),'never below the feet '+[hud,side,foot,b]);if(!side||mk(true,1000,hud)(o,side,1)!==plain)assert(b===plain,'over the head and raw are not moved '+[hud,side,foot]);else if(o.foot>=1000+hud+60)assert(b-54-6>=1000+hud,'the halo starts under the HUD line '+[hud,side,foot,b]);if(plain-60>=1000+hud)assert(b===plain,'untouched lower down '+[hud,side,foot]);}
  assert(mk(false,0,215)({foot:120,h:80},1)===154,'indoors the floor rule stays');
  assert(/function spiritSide\([^\n]*spiritBase\(o,-1,1\)[^\n]*spiritBase\(o,1,1\)[^\n]*spiritBase\(o,0,1\)/.test(html),'spiritSide weighs the unmoved place');}
 result.push('R533: 外の灰色の守護霊が、上の目標の帯の列に浮かない PASS');
 // R577: outside, a side spirit slid down by R533 came level with the shoulder and its picture sat on the body; while slid it now moves out past the 50px body, raw keeps 34px.
 {const bsrc=html.match(/function spiritBase\([^\n]*/)[0],xsrc=html.match(/function spiritX\([^\n]*/)[0]+'return x;}',out=Number(html.match(/const SPIRIT_SLID_OUT=(\d+);/)[1]);
  const mk=(camY,hud)=>new Function('g','GAME_DATA','camera','hudTop','SPIRIT_FLOOR_TOP','TILE','SPIRIT_SLID_OUT',bsrc+'\n'+xsrc+'\nreturn [spiritBase,spiritX];')({map:'m'},{maps:{m:{outside:true}}},{y:camY},hud,154,48,out);
  for(const hud of [190,215,260])for(const side of [-1,1])for(let foot=hud-40;foot<hud+400;foot+=7){const[sb,sx]=mk(1000,hud),o={x:5,foot:1000+foot,h:80},px=5*48,x=sx(o,side,[]),d=sb(o,side)-sb(o,side,1);
   assert.equal(sx(o,side,[],1),px+34*side,'raw stays 34px '+[hud,side,foot]);
   if(d===0)assert.equal(x,px+34*side,'not slid, not moved '+[hud,side,foot]);
   if(d>=20)assert(Math.abs(x-px)-22>=25,'slid: picture starts past the body '+[hud,side,foot,x]);
   assert(Math.abs(x-px)<=34+out,'never far from its person '+[hud,side,foot,x]);}
  assert(/spiritX\(o,-1,list,1\)[^\n]*spiritX\(o,1,list,1\)/.test(html),'spiritSide weighs the raw x');assert(/const dl=spiritX\(o,-1,list\),dr=spiritX\(o,1,list\);if\(off\(dl\)!==off\(dr\)\)/.test(html),'the screen edge test (R279) uses the drawn x');}
 result.push('R577: 外で下にずれた守護霊が、人の体に重ならない PASS');
 // R578: the town band crossed the faces of other people on screen; their head rows (fieldFaceRows from faceRows) are kept clear like the signs.
 {assert(/function noiseRow\(target\)\{const keep=\[[^\n]*\.\.\.fieldFaceRows,/.test(html),'noiseRow keeps the face rows clear');
  assert(/drawables\.sort\(\(a,b\)=>a\.foot-b\.foot\);fieldFaceRows=faceRows\(drawables\);/.test(html),'the field measures the faces each frame');
  const src=n=>html.match(new RegExp('function '+n+'\\([^\\n]*'))[0];
  const faces=new Function('camera','TILE','W','dimensions','frameFor','isPerson',src('faceRows')+'\nreturn faceRows;')({x:0,y:100},48,540,o=>({w:o.w,h:o.h}),()=>({top:0}),k=>k==='npc'||k==='npc2');
  const rows=faces([{kind:'npc',x:3,foot:500,w:50,h:70},{kind:'numberperson',x:6,foot:700,w:50,h:70},{kind:'buildings',x:5,foot:600,w:200,h:200},{kind:'npc',x:30,foot:400,w:50,h:70},{kind:'hero',x:4,foot:450,w:50,h:70}]);
  assert.equal(rows.length,2,'only people on screen count '+JSON.stringify(rows));
  assert(rows[0][0]<=330-6&&rows[0][1]>=330+30,'the face of a person (top 330) is inside its row '+rows[0]);
  // R820: a wandering enemy's head is kept clear too (the band crossed the crow in mobile-09).
  {const er=faces([{kind:'enemies',x:5,foot:500,w:56,h:68},{kind:'enemies',x:30,foot:500,w:56,h:68}]);assert.equal(er.length,1,'an enemy on screen counts as a face '+JSON.stringify(er));assert(er[0][0]<=332-6&&er[0][1]>=332+30,'the enemy head (top 332) is inside its row '+er[0]);}
  // R1479: in ミナモ the band hid the round plate on top of the bus stop pole (mobile-36); a bus stop's plate is kept clear like a face, other props are not.
  {const br=faces([{kind:'minamo_bus',event:'busStop',x:5,foot:500,w:30,h:90},{kind:'minamo_sign',x:6,foot:500,w:136,h:136},{kind:'bus',event:'busStop',x:30,foot:500,w:30,h:90}]);assert.equal(br.length,1,'only the bus stop on screen counts '+JSON.stringify(br));assert(br[0][0]<=310-6&&br[0][1]>=310+36,'the bus stop plate (top 310) is inside its row '+br[0]);}
  const mk=faceRows=>new Function('g','camera','TILE','H','dimensions','BIG','hudTop','fieldSignRects','fieldFaceRows',src('noiseRow')+'\nreturn noiseRow;')({y:1400},{y:0},48,960,o=>({w:o.w,h:o.h}),()=>false,190,[],faceRows);
  let shown=0;for(let k=0;k<300;k++){const a=240+Math.random()*400,fr=[[a,a+41]];const y=mk(fr)(null);if(y===-999)continue;shown++;assert(y+22<a||y-22>a+41,'not across a face '+[y,a]);}
  assert(shown>200,'the band still shows beside the faces '+shown);}
 result.push('R578: 町のノイズの帯が、画面にいる人の顔の上を横切らない PASS');
 // R843: the band ran through a gray spirit beside a person (desktop-36). The rows of every spirit drawn this frame are added to fieldFaceRows before the band picks its row.
 {assert(/drawSpirits\(drawables\);fieldFaceRows\.push\(\.\.\.spiritRows\(\)\);/.test(html),'the spirits drawn this frame add their rows to the kept rows');
  const sr=html.match(/function spiritRows\(\)[^\n]*/);assert(sr,'spiritRows exists');
  const rowsOf=(list,camY)=>new Function('spiritsDrawn','camera',sr[0]+'\nreturn spiritRows();')(list,{x:0,y:camY});
  const rs=rowsOf([{x:200,y:700},{x:300,y:500}],200);assert.equal(rs.length,2,'one row per spirit');
  assert(rs[0][0]<=500-54&&rs[0][1]>=500+14,'the gray halo (54px above the foot to 14px below, on screen y 500) is inside its row '+rs[0]);
  assert(rs[1][0]<=300-68&&rs[1][1]>=300+28,'the glow (68px above to 28px below) is inside its row '+rs[1]);
  assert.deepEqual(rowsOf([],0),[],'no spirits, no rows');
  const src=n=>html.match(new RegExp('function '+n+'\\([^\\n]*'))[0];
  const mk=fr=>new Function('g','camera','TILE','H','dimensions','BIG','hudTop','fieldSignRects','fieldFaceRows',src('noiseRow')+'\nreturn noiseRow;')({y:1400},{y:0},48,960,o=>({w:o.w,h:o.h}),()=>false,190,[],fr);
  let shown=0;for(let k=0;k<300;k++){const sy=320+Math.random()*360,fr=rowsOf([{x:100,y:sy}],0);const y=mk(fr)(null);if(y===-999)continue;shown++;assert(y+22<sy-54||y-22>sy+14,'the band does not cross the spirit halo '+[y,sy]);}
  assert(shown>200,'the band still shows beside a spirit '+shown);}
 result.push('R843: 町のノイズの帯が、人のそばの灰色の守護霊の上を横切らない PASS');
 // R534: after a win the enemy fades to 40%, and its ground shadow under it fades the same way (it stayed full and showed through the machine).
 {const m=html.match(/function drawBattle\(\)\{[^\n]*?ellipse\(270,ep\.bot-5-fl\[0\]\*es,fl\[1\]\*es,fl\[2\]\*es,(`[^`]*`)\);ctx\.globalAlpha=seen;sprite\(/);assert(m,'the enemy shadow is drawn right before the fade');
  const col=(calm,hide=0)=>new Function('calm','hide','return '+m[1])(calm,hide),alpha=s=>Number(/rgba\(14,28,44,([0-9.]+)\)/.exec(s)[1]);
  // R678: the shadow is as dark as the hero's (#0e1c2c, alpha .66) so the enemy no longer floats over the waves.
  assert(Math.abs(alpha(col(0))-.66)<.005,'during the fight the shadow is as strong as the hero shadow: '+col(0));
  assert.equal(col(0).replace(/,[0-9.]+\)$/,''),'rgba(14,28,44','R678: the enemy shadow has the hero shadow colour');
  assert(Math.abs(alpha(col(1))/alpha(col(0))-.4)<.02,'after the win the shadow fades like the enemy (40%): '+col(1));
  assert(alpha(col(0,1))===0,'R564: during a summon the shadow goes with the enemy: '+col(0,1));}
 result.push('R534: 勝った後、敵の足元の影も敵と同じだけうすくなる PASS');
 result.push('R678: 戦闘の敵の足元の影が主人公の影と同じ濃さで見える PASS');
 // R535: while a summon is on screen the other battle parts dim, but the log that says what the summon did stays clear.
 {const css=html.match(/[^}]*\.casting[^{]*\{opacity:\.35[^}]*\}/);assert(css,'the casting dim rule is found');
  assert(/\.casting \.commands/.test(css[0])&&/\.casting \.hp-card/.test(css[0]),'the commands and HP card still dim: '+css[0]);
  assert(!/battle-log/.test(css[0])&&!/\.casting [^{]*battle-log[^{]*\{[^}]*opacity/.test(html),'the battle log is not dimmed while casting');}
 result.push('R535: 呼び出しの間も、戦闘の文はうすくならず読める PASS');
 // R744: while a summon is up the enemy panel dimmed too, and its gold HP bar read as a grey, empty bar (as if the enemy were beaten).
 {const css=html.match(/[^}]*\.casting[^{]*\{opacity:\.35[^}]*\}/);assert(css&&!/battle-top/.test(css[0]),'R744: the enemy panel is not in the casting dim rule: '+(css&&css[0]));
  assert(!/\.casting [^{]*battle-top[^{]*\{[^}]*opacity/.test(html),'R744: no other rule dims the enemy panel while casting');}
 result.push('R744: 呼び出しの間も、敵の札と体力の帯はうすくならず、空の帯に見えない PASS');
 result.push('R536: 数の人の札の板が、上の札と同じ20pxだけ画面の縁から離れる（ネオンの着いた所） PASS');
 // R537: my room and the library (14 rows) were 26px taller than the band, so they scrolled and the wall's top edge sat right on the goal strip. They now stay still with their top 22px under the strip (hudTop+12), like a short centred room.
 {const r=await runtime();for(const id of ['room','minamo_library','store']){const m=r.g.GAME_DATA.maps[id],mh=m.h*48;r.g.debugWarp(id,m.w/2,1.6);r.tick(32);const top=-r.g.camera.y,ht=r.g.hudTop;assert(mh>960-ht-130,id+' is taller than the band');assert.equal(top,ht+12,id+': at the top the room starts 12px under the HUD line');
  assert(mh<=960-ht-130+48,id+' is at most one tile taller than the band');r.g.debugWarp(id,m.w/2,m.h-1);r.tick(32);assert.equal(-r.g.camera.y,ht+12,id+': the room does not scroll, so its top edge never slides up beside the strip');assert(ht+12+mh<=960-80,id+': the last row stays above the lowest 80px');}
  // R677: no room in the game is taller than this any more, so a 17-row copy of the electric shop checks that a tall room still scrolls and stops at its top.
  {const e=r.g.GAME_DATA.maps.electric;r.g.GAME_DATA.maps.r677tall={...e,h:17,objects:[],portals:[]};r.g.debugWarp('r677tall',e.w/2,1.6);r.tick(32);assert.equal(-r.g.camera.y,r.g.hudTop+12,'a tall room scrolls and stops 12px under the HUD line at its top');delete r.g.GAME_DATA.maps.r677tall;}
  // R732: the store is 14 rows now like the other rooms, so a 13-row copy of it (its old size) checks that a short room still stays centred.
  const s={...r.g.GAME_DATA.maps.store,h:13,objects:[],portals:[]};r.g.GAME_DATA.maps.r732short=s;r.g.debugWarp('r732short',s.w/2,s.h/2);r.tick(32);const band=960-r.g.hudTop-130;assert(s.h*48<=band,'the short room fits the band');assert.equal(r.g.camera.y,(s.h*48-band)/2-r.g.hudTop,'the short room stays centred');delete r.g.GAME_DATA.maps.r732short;}
 result.push('R537: 自分の部屋と図書館で、部屋の上の壁が目標の帯から22px離れる PASS');
 // R538: the back of the electric shop scrolls; scrolled down, its floor ran up under the HUD and the goal strip sat on the floor. Above the room's top line (hudTop+12) the surround colour now covers it.
 // R677: the electric shop is 14 rows now, so the mechanism is checked on a 17-row copy of it (the old size), and the shop itself joins the still rooms.
 {const r=await runtime(),e0=r.g.GAME_DATA.maps.electric,e={...e0,h:17,objects:[],portals:[]};r.g.GAME_DATA.maps.r677tall=e;r.g.debugWarp('r677tall',e.w/2,e.h-1.5);r.tick(32);const cap=r.g.hudTop+12;assert(r.g.roomFill.top<cap,'scrolled down, the tall room top is above the line');assert.equal(r.g.roomTopCover,cap,'the part above the line is covered');
  r.g.debugWarp('r677tall',e.w/2,1.6);r.tick(32);assert.equal(r.g.roomTopCover,0,'at its top the wall shows and nothing is covered');delete r.g.GAME_DATA.maps.r677tall;
  for(const id of ['room','store','minamo_library','electric']){const m=r.g.GAME_DATA.maps[id];r.g.debugWarp(id,m.w/2,m.h-1);r.tick(32);assert.equal(r.g.roomTopCover,0,id+' does not scroll, so nothing is covered');}
  r.g.debugWarp('town',2,2);r.tick(32);assert.equal(r.g.roomTopCover,0,'outside nothing is covered');}
 result.push('R538: 電気屋の奥を下へ進んでも、床が上の帯の下に入らない PASS');
 // R677: the back of the electric shop was 17 rows, so by the door the camera sat at its bottom and the back wall never showed. It is 14 rows like my room now.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.electric,ht=()=>r.g.hudTop;assert.equal(m.h,14,'the electric shop back room is 14 rows like my room');assert.equal(m.h,r.g.GAME_DATA.maps.room.h,'same height as my room');
  const door=r.g.GAME_DATA.maps.town.objects.find(o=>o.id==='electric');assert.deepEqual(door.arrival,m.spawn,'the town door lands on the spawn point');
  r.g.debugWarp('electric',...m.spawn);r.tick(400);assert.equal(-r.g.camera.y,ht()+12,'by the door the room top (the back wall) is on screen, 12px under the HUD line');assert.equal(r.g.roomFill.top,ht()+12,'the room fill starts at the wall top');
  r.g.debugWarp('electric',m.w/2,1.6);r.tick(32);const top=r.g.camera.y;r.g.debugWarp('electric',m.w/2,m.h-1);r.tick(32);assert.equal(r.g.camera.y,top,'the room does not scroll');
  for(const o of m.objects){assert(o.y<=m.h-1.5,o.id+' stands on the floor above the door row ('+o.y+')');assert(o.y*48-o.h>=2*48,o.id+' does not start above the back wall ('+(o.y*48-o.h)+')');}
  assert(Math.abs(m.portals[0].y-(m.h-0.8))<1e-9,'the exit sits 0.8 row above the front wall like the other rooms ('+m.portals[0].y+')');}
 result.push('R677: 電気屋の奥に着いた時、奥の壁が見え、部屋が動かない PASS');
 // R228: in the town the pole south of the junkyard stood right behind a tree, so its top stuck out of the leaves (a tree with a pole for a trunk). No post stands behind a tree's leaves now.
 {const g=(await runtime()).g;for(const id of ['town','minamo','neon']){const m=g.GAME_DATA.maps[id],posts=m.objects.filter(o=>/(^|_)(pole|signal|light)\d*$/.test(o.id)),trees=m.objects.filter(o=>/(^|_)tree\d*$/.test(o.id));assert(posts.length&&trees.length,id+': posts and trees are found');
  for(const t of trees)for(const p of posts)assert(!(Math.abs(t.x-p.x)*48<t.w*.45&&t.y>p.y&&(t.y-p.y)*48<t.h*.8),`${id}: ${p.id} stands behind the leaves of ${t.id}`);}}
 result.push('R228: 町の電柱が、木の葉の後ろから突き出ない PASS');
 // R235: in ミナモ the tree south of the bus stop stood 1.5 tiles from a street light, so its leaves touched the lamp head. A tree beside a post now leaves a gap.
 {const g=(await runtime()).g;for(const id of ['minamo']){const m=g.GAME_DATA.maps[id],posts=m.objects.filter(o=>/(^|_)(pole|signal|light)\d*$/.test(o.id)),trees=m.objects.filter(o=>/(^|_)tree\d*$/.test(o.id));
  for(const t of trees)for(const p of posts)if(Math.abs(t.y-p.y)<1.5)assert(Math.abs(t.x-p.x)*48-t.w*.85/2-14>=10,`${id}: the leaves of ${t.id} touch ${p.id}`);}
  const m=g.GAME_DATA.maps.minamo,mom=m.objects.find(o=>o.id==='minamo_mom'),house=m.objects.find(o=>o.id==='minamo_friend');assert(mom.x*48-34-22>=house.x*48+house.w/2,'the woman by the moved tree keeps her spirit off the friend\'s house');}
 result.push('R235: ミナモの木の葉が、となりの街灯にふれない PASS');
 // R237: in ミナモ the woman west of the tree stood just behind its foot, so the leaves hid her right side. A person beside a tree now stands clear of the leaves or in front of the trunk.
 {const g=(await runtime()).g;const m=g.GAME_DATA.maps.minamo,trees=m.objects.filter(o=>/(^|_)tree\d*$/.test(o.id)),people=m.objects.filter(o=>o.kind==='npc'||o.kind==='npc2');assert(people.length&&trees.length,'minamo: people and trees are found');
  for(const t of trees)for(const p of people){const near=Math.abs(t.x-p.x)*48<t.w*.85/2+p.w/2&&p.y<=t.y&&(t.y-p.y)*48<t.h*.8;assert(!near,`minamo: ${p.id} stands behind the leaves of ${t.id}`);}}
 result.push('R237: ミナモの人が、木の葉の後ろに隠れない PASS');
 // R238: in the town park grandpa's grey spirit floated over the pond (mobile-25) and read as a noise in the water; a spirit now keeps off water tiles.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();if(!r.g.summons.length)r.g.state.summons=['nao'];
  const m=r.g.GAME_DATA.maps.town,gp=m.objects.find(o=>o.id==='grandpa');r.g.debugWarp('town',gp.x,gp.y-3);r.tick(32);const sp=r.g.spirits.find(s=>s.id==='grandpa');assert(sp,'grandpa\'s spirit is drawn: '+JSON.stringify(r.g.spirits));
  let wet=0;for(let y=sp.y-50;y<=sp.y+6;y+=2)for(let x=sp.x-22;x<=sp.x+22;x+=2)if(m.tiles[Math.floor(y/48)]?.[Math.floor(x/48)]==='~')wet++;assert.equal(wet,0,`grandpa's spirit at ${sp.x},${sp.y} (side ${sp.side}) floats over the pond`);}
 result.push('R238: 公園の おじいさんの守護霊が、池の上に浮かない PASS');
 // R239: ネオン's welcome board was the town's wooden park board (mobile-23); it is the glowing city signboard from the station_sign art now.
 {const g=(await runtime()).g;const sign=g.GAME_DATA.maps.neon?.objects.find(o=>o.id==='neon_sign');assert(sign,'neon: the welcome board is found');assert.equal(sign.kind,'station_sign','neon: the welcome board uses the station_sign art');assert.equal(sign.frame,3,'neon: the welcome board is the glowing signboard (frame 3)');
  const list=JSON.parse(fs.readFileSync(path.join(root,'assets','station_sign','station_sign_frames.json'),'utf8'));const f=list.find(x=>x.row===1&&x.col===1);assert(f&&fs.existsSync(path.join(root,'assets','station_sign',f.file)),'station_sign frame 3 picture exists');
  assert(/station_sign:4\b/.test(html)&&/station_sign:2\b/.test(html),'index.html loads the station_sign pictures');}
 result.push('R239: ネオンの かんばんが、町の木の板ではなく光る看板 PASS');
 // R709: the paving right of the station was bare on arrival; a planted tree stands there. Its crown (about 44px each side of its middle) stays inside
 // the arrival view (x 9.38 to 20.63) and outside the view after the first step left (from x 7.25, R704), so no thin cut sliver shows at either edge.
 {const g=(await runtime()).g;const m=g.GAME_DATA.maps.neon,t=m.objects.find(o=>o.id==='neon_tree_station'),st=m.objects.find(o=>o.id==='neon_station');assert(t,'neon: the tree right of the station is found');assert.equal(t.kind,'props','neon: the station tree uses the props art');const crown=45/48;assert(t.x-crown>st.x+st.w/96,'neon: the station tree stands clear of the station');assert(t.x+crown<=20.6,'neon: the station tree crown stays inside the arrival view');assert(t.x-crown>=7.25+540/48,'neon: the station tree crown stays outside the view after the first step left');assert(t.y<m.spawn[1]-1,'neon: the station tree stands above the arrival row');g.debugWarp('neon',m.spawn[0],m.spawn[1]);for(let x=m.spawn[0];x<=23;x+=0.25)assert(!g.debugBlocked(x*48,m.spawn[1]*48),'neon: the walk east along the arrival row is open at x '+x);}
 result.push('R709: ネオンに着いた時、駅の右の床に木が立ち、着いた画面の中に収まり、1歩左の画面の端には切れて出ない PASS');
 // R724: the paving left of the station above the welcome board was bare on arrival; a second tree mirrors the R709 one there,
 // inside the arrival view, clear of the station and the board, and the walk west along the arrival row to the cafe stays open.
 {const g=(await runtime()).g;const m=g.GAME_DATA.maps.neon,by=id=>m.objects.find(o=>o.id===id),t=by('neon_tree_station_w'),st=by('neon_station'),sign=by('neon_sign');
  assert(t&&t.kind==='props'&&t.frame===0,'R724: the tree left of the station is a planted tree');const crown=45/48;
  assert(t.x+crown<st.x-st.w/96,'R724: the tree stands clear of the station');assert(t.x-crown>=9.38,'R724: the crown stays inside the arrival view');
  assert(t.y<=sign.y-sign.h/48-0.5,'R724: the tree foot stands above the welcome board');assert(t.y<m.spawn[1]-1,'R724: the tree stands above the arrival row');
  g.debugWarp('neon',m.spawn[0],m.spawn[1]);for(let x=m.spawn[0];x>=7;x-=0.25)assert(!g.debugBlocked(x*48,m.spawn[1]*48),'R724: the walk west along the arrival row is open at x '+x);}
 result.push('R724: ネオンに着いた時、駅の左の看板の上の床に木が立ち、駅と看板にかからず、カフェへの道はふさがらない PASS');
 // R840: the paving right of the south road was bare on arrival; a vending machine stands there, inside the arrival view, above the 話す button row,
 // clear of the lamp at (17.6,17.85) and of the vacuum's sidewalk walk at x 16.4, and the vacuum's walk stays open.
 {const g=(await runtime()).g;const m=g.GAME_DATA.maps.neon,by=id=>m.objects.find(o=>o.id===id),v=by('neon_vending');
  assert(v&&v.kind==='props'&&v.frame===3,'R840: the vending machine on the neon paving is found');const half=v.w/96;
  assert(v.x-half>=17&&v.x+half<=20.6,'R840: the vending machine stands on the paving right of the south road, inside the arrival view');
  assert(v.y>=18.5&&v.y<=20,'R840: the vending machine foot stands on the paving below the sidewalk row 17, above the 話す button row');
  assert(v.x-half>17.6+0.5,'R840: the vending machine stands clear of the lamp');
  const nz3=m.enemies.find(e=>e.id==='nz3');assert(v.x-half>nz3.x+0.5,'R840: the vending machine stands clear of the vacuum walk');
  g.debugWarp('neon',16.4,17.4);for(let y=17.4;y<=20;y+=0.25)assert(!g.debugBlocked(16.4*48,y*48),'R840: the vacuum sidewalk stays open at y '+y);}
 result.push('R840: ネオンに着いた時、南の道の右の空いた床に自販機が立ち、街灯と掃除機の通り道にかからない PASS');
 // R726: the plaza between the station and the cloud gate was bare; a pair of trees fills it at row 8, outside the station's sides, each clear of the
 // near building (the cafe and the ranking tower), off the two side paths, and the walk up the middle to the gate stays open.
 {const g=(await runtime()).g;const m=g.GAME_DATA.maps.neon,by=id=>m.objects.find(o=>o.id===id);
  const tw=by('neon_tree_plaza0'),te=by('neon_tree_plaza1'),st=by('neon_station'),cafe=by('neon_cafe'),rank=by('neon_ranking'),gate=by('neon_cloudgate');
  assert(tw&&te,'R726: both plaza trees are found');assert(tw.kind==='props'&&tw.frame===0&&te.kind==='props'&&te.frame===0,'R726: the plaza trees use the props tree art');
  const crown=45/48;
  assert(tw.x+crown<st.x-st.w/96&&te.x-crown>st.x+st.w/96,'R726: the plaza trees stand outside the station sides');
  assert(tw.x-crown>cafe.x+cafe.w/96,'R726: the left tree stands clear of the net cafe');
  assert(te.x+crown<rank.x-rank.w/96,'R726: the right tree stands clear of the ranking tower');
  assert(tw.y>gate.y&&tw.y<st.y-1&&te.y===tw.y,'R726: the plaza trees stand below the cloud gate foot and above the station row');
  // the player rounds the station by the side lanes; the trees sit outside those lanes, so x 10.5 (left) and 19.5 (right) stay open past them.
  g.debugWarp('neon',m.spawn[0],m.spawn[1]);
  for(const lx of [10.5,19.5])for(let y=7;y<=9;y+=0.5)assert(!g.debugBlocked(lx*48,y*48),'R726: the lane beside the plaza trees is open at x '+lx+' y '+y);}
 result.push('R726: ネオンの駅と くもの もんの間の空いた広場に木を2本立て、駅とカフェとタワーにかからず、もんへの道はふさがらない PASS');
 // R727: the plaza trees stood with 10px of crown inside the arrival view at both screen edges, a thin cut slice. Each crown now stays out of it.
 {const g=(await runtime()).g;const m=g.GAME_DATA.maps.neon,by=id=>m.objects.find(o=>o.id===id);
  const tw=by('neon_tree_plaza0'),te=by('neon_tree_plaza1'),crown=45/48,v0=m.spawn[0]-540/96,v1=m.spawn[0]+540/96;
  assert(Math.abs(v0-9.375)<0.01,'R727: the arrival view starts at x 9.375 (got '+v0+')');
  assert(tw.x+crown<=v0,'R727: the left plaza tree crown stays outside the arrival view');
  assert(te.x-crown>=v1,'R727: the right plaza tree crown stays outside the arrival view');}
 result.push('R727: ネオンに着いた時、広場の木の冠が画面の左右の端に細く切れて出ない PASS');
 // R710: the electric shop's back room was bare below the bench and the sofa (mobile-28); junk boxes stand in the lower right corner,
 // inside the right wall, clear of the bench, and the walk from the spawn down to the door stays open.
 {const g=(await runtime()).g;const m=g.GAME_DATA.maps.electric,b=m.objects.find(o=>o.id==='boxes'),bench=m.objects.find(o=>o.id==='bench');assert(b,'electric: the junk boxes are found');assert.equal(b.kind,'repair_bench','electric: the boxes use the repair_bench art');assert.equal(b.frame,2,'electric: the boxes are repair_bench frame 2');assert(b.x+b.w/96<=m.w-0.4,'electric: the boxes stay inside the right wall');assert(b.y-b.h/48>bench.y,'electric: the boxes stand below the bench');assert(b.x-b.w/96>m.portals[0].x+1,'electric: the boxes stand clear of the door');g.debugWarp('electric',m.spawn[0],m.spawn[1]);for(let y=m.spawn[1];y<=12.5;y+=0.25)assert(!g.debugBlocked(m.spawn[0]*48,y*48),'electric: the walk from the spawn to the door is open at y '+y);}
 result.push('R710: 電気屋の奥の右下の空いた床に段ボールが積まれ、壁と作業台にかからず、入口から外への道はふさがらない PASS');
 // R731: the upper right of the electric shop (right of the TV pile, above the server) was bare floor; a potted plant stands there,
 // under the back wall, inside the right wall, off the pile and the server, and the walks to the server and the pile stay open.
 {const g=(await runtime()).g;const m=g.GAME_DATA.maps.electric,by=id=>m.objects.find(o=>o.id===id),p=by('elplant'),pile=by('boss'),sv=by('server');
  assert(p&&p.kind==='interior'&&p.frame===13&&!p.action&&!p.event,'R731: the electric shop has a plain potted plant');
  assert(p.y*48-p.h>=2*48+10,'R731: the plant starts under the back wall and its lip (as R204, R703)');assert(p.x+p.w/96<=m.w-0.4,'R731: the plant stays inside the right wall');
  assert(p.x*48-p.w/2>=pile.x*48+pile.w/2+48,'R731: the plant stands a tile or more right of the TV pile');
  assert(p.y*48<=sv.y*48-sv.h,'R731: the plant foot stays above the server top');
  for(const q of m.objects.filter(o=>o!==p&&!o.floor&&o.collider!==false))assert(Math.abs(q.x-p.x)*48>=(q.w+p.w)/2||Math.abs(q.y-p.y)*48>=Math.max(q.h,p.h)*.8,'R731: the plant does not stand on '+q.id);
  g.debugWarp('electric',m.spawn[0],m.spawn[1]);for(let y=m.spawn[1];y>=pile.y+0.2;y-=0.25)assert(!g.debugBlocked(m.spawn[0]*48,y*48),'R731: the walk up to the TV pile is open at y '+y);
  for(let x=m.spawn[0];x<=sv.x;x+=0.25)assert(!g.debugBlocked(x*48,(sv.y+0.9)*48),'R731: the walk to the server is open at x '+x);
  for(let x=pile.x+pile.w/96+0.3;x<=p.x;x+=0.25)assert(!g.debugBlocked(x*48,(p.y+0.6)*48),'R731: the strip between the plant and the server stays open at x '+x);}
 result.push('R731: 電気屋の奥の右上の空いた床に鉢植えが立ち、壁とテレビの山とサーバーにかからず、道はふさがらない PASS');
 // R714: with the boxes in the lower right, the lower left under the sofa was the only bare floor of the back room. The tool cart fills that corner,
 // inside the left wall, below the sofa, left of the repair man (who stays reachable from the spawn), lined up with the boxes, and the door path stays open.
 {const r=await runtime();r.tick();const g=r.g,m=g.GAME_DATA.maps.electric,f=id=>m.objects.find(o=>o.id===id),c=f('cart'),sofa=f('sofa'),rep=f('repair'),bx=f('boxes'),door=m.portals[0];
  assert(c&&c.kind==='repair_bench'&&c.frame===3&&!c.action&&!c.event,'R714: the back room has the tool cart, a plain piece of furniture');
  const l=c.x*48-c.w/2,rr=c.x*48+c.w/2;assert(l>=sofa.x*48-sofa.w/2-6&&c.y<=m.h-1.5,'R714: the cart stands as far off the left wall as the sofa, above the door row');
  assert(c.y*48-c.h>=sofa.y*48,'R714: the cart stands below the sofa');assert(rr<=rep.x*48-rep.w/2,'R714: the cart stays left of the repair man');
  assert(rr<=door.x*48-48,'R714: the cart stands clear of the door');assert(Math.abs(c.y-bx.y)<=0.3,'R714: the cart lines up with the boxes across the room');
  for(const q of m.objects.filter(o=>o!==c&&!o.floor&&o.collider!==false))assert(Math.abs(q.x-c.x)*48>=(q.w+c.w)/2||Math.abs(q.y-c.y)*48>=Math.max(q.h,c.h)*.8,'R714: the cart does not stand on '+q.id);
  g.debugWarp('electric',m.spawn[0],m.spawn[1]);r.tick(16);for(let y=m.spawn[1];y<=12.5;y+=0.25)assert(!g.debugBlocked(m.spawn[0]*48,y*48),'R714: the walk from the spawn to the door is open at y '+y);
  for(let x=m.spawn[0];x>=rep.x+1;x-=0.1)assert(!g.debugBlocked(x*48,rep.y*48),'R714: the walk to the repair man stays open at x '+x.toFixed(1));
  for(let y=rep.y+0.25;y<=12.5;y+=0.25)assert(!g.debugBlocked(rep.x*48,y*48),'R714: the floor under the repair man, right of the cart, stays open at y '+y);
  while(g.dialogue)r.dialogue();r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/repair_bench/repair_bench_r1_c1.png')),'R714: the cart picture is drawn');}
 result.push('R714: 電気屋の奥の左下の空いた床に工具のワゴンを置き、修理屋さんへの道と外への道をふさがない PASS');
 // R243: the park sign stands on two posts far apart, and the small round shadow lay on the grass between and below them (ミナモ, desktop-26). Its shadow now joins both post feet.
 {const m=html.match(/const FOOT_SHADOW=\{props:\{11:\[(\d+),(\d+),(\d+),([0-9.]+)\]\}[,}]/);assert(m,'the park sign has its own shadow');const [rx,rise,ry,tilt]=m.slice(1).map(Number);
  assert(/const fsh=o\.w>=100&&FOOT_SHADOW\[o\.kind\]\?\.\[o\.frame\]/.test(html),'only the boards w 100 and up use it (R273 widened it from the park boards)');
  const file=path.join(root,'assets','props','props_r2_c3.png'),png=fs.readFileSync(file),width=png.readUInt32BE(16),height=png.readUInt32BE(20),{data}=pngPixels(file);assert.equal(width,236);
  const low=[];for(let x=0;x<width;x++){let b=-1;for(let y=0;y<height;y++)if(data[(y*width+x)*4+3]>40)b=y;low.push(b);}
  const feet=[[0,118],[118,236]].map(([a,b])=>{let at=a;for(let x=a;x<b;x++)if(low[x]>low[at])at=x;return [at,low[at]];});
  // Each post foot (lowest opaque pixel) must fall inside the tilted ellipse, so the shadow touches both feet.
  const cy=248-rise;for(const [x,y] of feet){const dx=x-118,dy=y-cy,u=dx*Math.cos(tilt)+dy*Math.sin(tilt),v=-dx*Math.sin(tilt)+dy*Math.cos(tilt);assert((u/rx)**2+(v/ry)**2<=1,`the shadow covers the post foot at ${x},${y}`);}
  const maps=(await runtime()).g.GAME_DATA.maps,small=Object.values(maps).flatMap(mp=>mp.objects).filter(o=>o.kind==='props'&&o.frame===11&&o.w<100);assert(small.length,'small boards share the picture and keep the round shadow');
  for(const id of ['parksign','minamo_parksign']){const o=Object.values(maps).flatMap(mp=>mp.objects).find(x=>x.id===id);assert(o&&o.kind==='props'&&o.frame===11&&o.w>=160,id+' is a big board on props 11');}}
 result.push('R243: 「こうえん」の看板の影が、2本の柱の足元をつなぐ PASS');
 // R289: the ミナモ park board was 240px, much taller than the houses and trees around it; it now matches the town board (224px), the smallest that keeps the 24px words between the posts.
 // R661: the game starts in adult mode, where the boards are 200px (公園, 2 letters); this size rule is about こうえん, so it is measured in kids mode.
 {const rk=await runtime();rk.tick();rk.start('kids');rk.tick(200);const maps=rk.g.GAME_DATA.maps,s=maps.minamo.objects.find(o=>o.id==='minamo_parksign'),town=maps.town.objects.find(o=>o.id==='parksign');
  assert(s.w<240&&s.w===town.w,'the ミナモ park board is the same size as the town one, w '+s.w);assert(s.w*111/236>=[...s.sign].length*24+6,'the 24px words still fit between the posts');
  assert(s.x===9&&s.y===26.6,'the park board keeps its feet');}
 result.push('R289: ミナモの「こうえん」の看板が、町の看板と同じ大きさで字が収まる PASS');
 // R255: at the start of 3章 (and on every train arrival, at the neon spawn) the 「いいね 3204」 person stood right under the talk button (mobile-28/29), and no step up was free of the lamp and the sign.
 {const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;const m=r.g.GAME_DATA.maps.neon;r.g.debugWarp('neon',m.spawn[0],m.spawn[1]);r.tick(16);r.tick(16);
  assert(!btn.classes.has('behind'),'nobody stands behind the talk button on arrival in ネオン');
  const o=m.objects.find(x=>x.id==='neon_num2');assert.equal(m.tiles[Math.floor(o.y)][Math.floor(o.x)],'+','neon_num2 stands on the sidewalk by the south road, not on the road');}
 result.push('R255: ネオンに着いた時、「はなす」ボタンの下に「いいね」の人がいない PASS');
 // R256: the town guide board and the ミナモ welcome board were blank wood (mobile-16/20); each now carries a word, and the 24px word stays inside the board between its posts (about 65% of the picture's width).
 {const r=await runtime(),maps=r.g.GAME_DATA.maps;
  for(const [map,id,word] of [['town','sign','ちず'],['minamo','minamo_sign','ミナモ']]){const o=maps[map].objects.find(x=>x.id===id);
   assert(o&&o.kind==='props'&&o.frame===11&&o.dialogue,id+' is a talking board on props 11');assert.equal(o.sign,word,id+' shows its word');
   assert([...o.sign].length*24+5<=o.w*.6,id+' word fits between the posts ('+o.w+'px board)');}}
 result.push('R256: 町とミナモの木の看板に字がある PASS');
 // R271: the ミナモ welcome board (R256 made it 136px) hung over the east-west road rows 18-19 (mobile-20); its feet moved south so the board's top stays below the road with the sidewalk showing.
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,s=m.objects.find(o=>o.id==='minamo_sign');
  const file=path.join(root,'assets','props','props_r'+Math.floor(s.frame/4)+'_c'+s.frame%4+'.png'),hd=fs.readFileSync(file),w=hd.readUInt32BE(16),h=hd.readUInt32BE(20),{data}=pngPixels(file),k=Math.min(s.w/w,(s.h||1e9)/h);
  let top=0;while(top<h&&![...Array(w).keys()].some(x=>data[(top*w+x)*4+3]>128))top++;
  const board=s.y*48-(h-top)*k,cols=[Math.floor(s.x-s.w/96),Math.floor(s.x+s.w/96)];
  const roadBottom=Math.max(...m.tiles.map((row,y)=>[...row.slice(cols[0],cols[1]+1)].includes('=')&&y<s.y?y+1:0))*48;
  assert(board-roadBottom>=12,'the ミナモ board stays 12px below the road, board '+board.toFixed(1)+' road '+roadBottom);
  assert.equal(m.tiles[Math.floor(s.y)][Math.floor(s.x)],'.','the ミナモ sign stands on grass');}
 result.push('R271: ミナモの看板の板が、車道にかからない PASS');
 // R272: the pole north of the town's ちず sign stood on the board's roof (mobile-16), so pole and sign read as one tall post; every post over the board's width keeps 40px over its top.
 {const m=(await runtime()).g.GAME_DATA.maps.town,s=m.objects.find(o=>o.id==='sign');
  const file=path.join(root,'assets','props','props_r'+Math.floor(s.frame/4)+'_c'+s.frame%4+'.png'),hd=fs.readFileSync(file),w=hd.readUInt32BE(16),h=hd.readUInt32BE(20),{data}=pngPixels(file),k=Math.min(s.w/w,(s.h||1e9)/h);
  let top=0;while(top<h&&![...Array(w).keys()].some(x=>data[(top*w+x)*4+3]>128))top++;
  const board=s.y*48-(h-top)*k;let posts=0;
  for(const p of m.objects.filter(o=>o.kind==='props'&&/^(light|signal|pole|bus)\d*$/.test(o.id)&&o.y<s.y&&Math.abs(o.x-s.x)*48<s.w/2)){posts++;
   assert(board-p.y*48>=40,p.id+' stands '+(board-p.y*48).toFixed(1)+'px over the ちず board (40px or more)');}
  assert(posts>=1,'a post still stands on the sidewalk north of the ちず sign');
  assert.equal(m.tiles[Math.floor(s.y)][Math.floor(s.x)],'+','the ちず sign stands on the sidewalk');
  const r=await runtime();r.tick();r.g.debugWarp('town',6,25.5);r.tick(16);for(let x=9;x<=12.6;x+=.1)assert(!r.g.debugBlocked(x*48,25.5*48),'the start row (y 25.5) stays open past the ちず sign at x '+x.toFixed(1));}
 result.push('R272: 町の電柱が「ちず」の看板の上に立って見えない PASS');
 // R684: on arrival in town (camera x = spawn*48-270) the ちず board stood at x 12 and half of it was cut at the right edge of the 540px view (mobile-25/33).
 // The board and the postbox are now wholly inside the first view, with 6px or more to spare, and the walk up to the crow c1 stays open.
 {const m=(await runtime()).g.GAME_DATA.maps.town,cam=Math.max(0,m.spawn[0]*48-270);
  for(const id of ['sign','post']){const o=m.objects.find(x=>x.id===id);assert(o,id+' is in town');const l=o.x*48-o.w/2-cam,r=o.x*48+o.w/2-cam;
   assert(l>=6&&r<=534,'R684: '+id+' stands wholly inside the arrival view: '+l.toFixed(1)+'..'+r.toFixed(1));}
  const s=m.objects.find(x=>x.id==='sign'),crow=m.enemies.find(e=>e.id==='c1'),r=await runtime();r.g.debugWarp('town',6,25.5);r.tick(50);
  for(let y=crow.y;y<=crow.y+1.6;y+=.1)assert(!r.g.debugBlocked(crow.x*48,y*48),'R684: the walk up to the crow c1 stays open at y '+y.toFixed(1));
  assert(Math.abs(s.x-6)*48>=150,'R684: the ちず board stays clear of the home door');}
 result.push('R684: 町に着いた時、「ちず」の看板が右端で切れずに全部見える PASS');
 // R725: on arrival in town the crow c1 flew up and down right over the transformer on the left of the pole east of it (mobile-33/34), so it read as part of the pole.
 // The crow's 56px box (the field size of every noise) now stays left of the pole's first opaque column and right of the postbox's last one along its whole lane.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.town,crow=m.enemies.find(e=>e.id==='c1'),cl=crow.x*48-28,cr=crow.x*48+28,top=(crow.y-1.5)*48-68,bot=(crow.y+1.5)*48;
  const cols=o=>{const file=path.join(root,'assets','props','props_r'+Math.floor(o.frame/4)+'_c'+o.frame%4+'.png'),b=fs.readFileSync(file),w=b.readUInt32BE(16),h=b.readUInt32BE(20),{data}=pngPixels(file),k=Math.min(o.w/w,(o.h||1e9)/h);
   let l=w,rr=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>128){if(x<l)l=x;if(x>rr)rr=x;}return{l:o.x*48-o.w/2+l*k,r:o.x*48-o.w/2+(rr+1)*k,t:o.y*48-h*k,b:o.y*48};};
  let near=0;for(const o of m.objects.filter(o=>o.kind==='props'&&/^(pole\d*|post)$/.test(o.id))){const c=cols(o);if(c.b<top||c.t>bot||c.r<cl-60||c.l>cr+60)continue;near++;
   assert(c.l>=cr+2||c.r<=cl,'R725: the crow c1 lane stays off '+o.id+' ('+c.l.toFixed(1)+'..'+c.r.toFixed(1)+' vs crow '+cl.toFixed(1)+'..'+cr.toFixed(1)+')');}
  assert(near>=2,'R725: the check sees the pole and the postbox beside the crow ('+near+')');}
 result.push('R725: 町に着いた時、カラスのノイズが電柱の変圧器に重ならない PASS');
 // R688: on arrival in town the park cherry tree (tree7, x 11.55, 118px) stood on the right edge of the 540px view and only its left half showed (mobile-25/33/34).
 // No tree is now cut by the arrival view: each one is wholly inside it or wholly outside it.
 {const m=(await runtime()).g.GAME_DATA.maps.town,cam=Math.max(0,m.spawn[0]*48-270);
  assert(!m.objects.some(o=>o.id==='tree7'),'R688: the cut-off cherry tree is gone from the sandbox side');
  const camY=Math.min(Math.max(0,m.spawn[1]*48-480),m.h*48-960);
  for(const o of m.objects.filter(o=>/^tree/.test(o.id))){const l=o.x*48-o.w/2-cam,r=o.x*48+o.w/2-cam,feet=o.y*48-camY;if(feet<=0||feet-(o.h||o.w)>=960)continue;
   assert(r<=0||l>=540||(l>=0&&r<=540),'R688: '+o.id+' is not cut by the arrival view edge: '+l.toFixed(1)+'..'+r.toFixed(1));}}
 result.push('R688: 町に着いた時、公園の桜の木が右端で半分に切れない PASS');
 // R692: on arrival in town the flower bed below the pond (flowers2, feet y 35.3) showed only its tips at the bottom edge of the view (mobile-25/33).
 // It is gone, and every flower bed in town is wholly inside or wholly outside the arrival view, up and down as well as sideways.
 {const r=await runtime();r.tick();r.g.debugWarp('town',6,25.5);r.tick(16);r.tick(16);const m=r.g.GAME_DATA.maps.town,cam=r.g.camera;
  assert(!m.objects.some(o=>o.id==='flowers2'),'R692: the cut-off flower bed is gone from below the pond');
  const beds=m.objects.filter(o=>/^flowers/.test(o.id));assert(beds.length>=1,'R692: a flower bed still stands in town');
  for(const o of beds){const l=o.x*48-o.w/2-cam.x,rr=o.x*48+o.w/2-cam.x,t=o.y*48-(o.h||o.w)-cam.y,b=o.y*48-cam.y;
   const out=rr<=0||l>=540||b<=0||t>=960;assert(out||(l>=0&&rr<=540&&t>=0&&b<=960),'R692: '+o.id+' is not cut by the arrival view '+JSON.stringify([l,rr,t,b].map(v=>+v.toFixed(1))));}}
 result.push('R692: 町に着いた時、池の下の花だんが画面の下の端で切れない PASS');
 // R694: the そとへ plate on tower floor 1 stood at y 11.4 with two bare floor rows under it, so it read as floating mid-floor (mobile-39/40).
 // It sits on the bottom row like the store's plate, inside the floor, clear of the CRT, and walking south from the spawn still leads outside.
 {const r=await runtime();r.tick();r.start();r.tick(1000);assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();
  const m=r.g.GAME_DATA.maps.tower1,p=m.portals[0],crt=m.objects.find(o=>o.id==='tw1_crt');
  assert(p.y>=m.h-1,'R694: the そとへ plate sits on the bottom floor row (y '+p.y+')');assert(p.y*48+17<=m.h*48,'R694: the plate stays inside the floor');
  assert(crt.x*48+crt.w/2<=p.x*48-26,'R694: the plate keeps clear of the broken CRT');
  r.g.debugWarp('tower1',5,10);r.tick(16);while(r.g.dialogue)r.dialogue();r.key('ArrowDown');for(let i=0;i<120&&r.g.map==='tower1';i++){r.tick(16);while(r.g.dialogue)r.dialogue();}r.key('ArrowDown',true);
  assert.equal(r.g.map,'neon','R694: walking south from the spawn still leads out of the tower');}
 result.push('R694: 塔1階の「外へ」の札が床のまん中に浮かず、一番下の段にある PASS');
 // R685: tower floor 1 had no down pad, so its upper left and lower left were bare blue grid (mobile-39/40). A data pillar and a broken CRT fill them,
 // inside the floor, off the virus ball's lane, the そとへ plate and the walk from the spawn to the up pad, the guide and the cables.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.tower1,ball=m.enemies.find(e=>e.id==='tz1'),p=m.portals[0];
  for(const id of ['tw1_pillar','tw1_crt']){const o=m.objects.find(x=>x.id===id);assert(o&&o.kind==='tower',id+' stands on tower floor 1');
   const l=o.x*48-o.w/2,rr=o.x*48+o.w/2;assert(l>=0&&rr<=m.w*48&&o.y*48<=m.h*48&&o.y*48-o.h>=48,id+' stays inside the floor');
   assert(rr<=(ball.x-1.5)*48-24,id+' stays west of the virus ball lane');assert(rr<=p.x*48-26,id+' stays west of the そとへ plate');
   for(const q of m.objects.filter(x=>x!==o&&x.kind!=='npc2'))assert(Math.abs(q.x-o.x)*48>=(q.w+o.w)/2||Math.abs(q.y-o.y)*48>=Math.max(q.h,o.h)*.8,id+' does not stand on '+q.id);}
  r.g.debugWarp('tower1',5,10);r.tick(16);for(let y=10;y>=3.5;y-=.1)assert(!r.g.debugBlocked(5*48,y*48),'the walk north from the spawn stays open at y '+y.toFixed(1));
  for(let x=5;x<=8.4;x+=.1)assert(!r.g.debugBlocked(x*48,3.8*48+40)||x>7.4,'the walk east to the up pad stays open at x '+x.toFixed(1));}
 result.push('R685: 塔1階の左上と左下に、データの柱と壊れたテレビを置いた PASS');
 // R713: with the CRT in the lower left, the lower right under the rack was the only bare grid on floor 1 (mobile-40). A floppy pile fills that corner,
 // inside the floor, east of the virus ball's lane and the そとへ plate, off the rack, and the walk from the spawn down to the plate stays open.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.tower1,ball=m.enemies.find(e=>e.id==='tz1'),p=m.portals[0],o=m.objects.find(x=>x.id==='tw1_floppy');
  assert(o&&o.kind==='tower'&&o.frame===11,'R713: a floppy pile stands on tower floor 1');
  const l=o.x*48-o.w/2,rr=o.x*48+o.w/2;assert(l>=0&&rr<=m.w*48-20&&o.y<=m.h-0.3&&o.y*48-o.h>=48,'R713: the pile stays inside the floor');
  assert(l>=(ball.x+1.5)*48+24,'R713: the pile stays east of the virus ball lane');assert(l>=p.x*48+26,'R713: the pile stays east of the そとへ plate');
  const crt=m.objects.find(x=>x.id==='tw1_crt');assert(Math.abs(o.y-crt.y)<=0.3,'R713: the pile lines up with the CRT across the floor');
  for(const q of m.objects.filter(x=>x!==o&&x.kind!=='npc2'))assert(Math.abs(q.x-o.x)*48>=(q.w+o.w)/2||Math.abs(q.y-o.y)*48>=Math.max(q.h,o.h)*.8,'R713: the pile does not stand on '+q.id);
  r.g.debugWarp('tower1',5,10);r.tick(16);for(let y=10;y<=p.y-0.5;y+=.25)assert(!r.g.debugBlocked(5*48,y*48),'R713: the walk from the spawn to the plate stays open at y '+y);}
 result.push('R713: 塔1階の右下の空いた床に、フロッピーの山を外への道をふさがずに置いた PASS');
 // R715: on floor 2 the bottom rows under the cube and the floppy pile were bare grid (mobile-07). A pipe fills the lower left and a rack the lower right,
 // inside the floor, lined up with each other, clear of the spawn column, the むげんローディング lane and every other thing, and the spawn can still walk down.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.tower2,f=id=>m.objects.find(o=>o.id===id),pipe=f('tw2_pipe'),rack=f('tw2_rack'),inf=m.enemies.find(e=>e.type==='infload2');
  assert(pipe&&pipe.kind==='tower'&&pipe.frame===12&&!pipe.action&&!pipe.event,'R715: a pipe stands on tower floor 2');assert(rack&&rack.kind==='tower'&&rack.frame===0&&!rack.action,'R715: a rack stands on tower floor 2');
  assert(Math.abs(pipe.y-rack.y)<=0.3,'R715: the pipe and the rack line up across the floor');
  assert(rack.x<m.spawn[0]&&pipe.x>m.spawn[0],'R715: the rack stands on the left (floor 1 has its rack on the right) and the pipe on the right');
  for(const [o,above] of [[rack,f('tw2_cube')],[pipe,f('tw2_floppy')]])assert(o.y*48-o.h-above.y*48>=24,'R715: '+o.id+' leaves a gap under '+above.id+', so they do not read as one stack');
  for(const o of [pipe,rack]){const l=o.x*48-o.w/2,rr=o.x*48+o.w/2;assert(l>=0&&rr<=m.w*48-20&&o.y<=m.h-0.3&&o.y*48-o.h>=48&&o.y>=f('tw2_cube').y+1.5,'R715: '+o.id+' stays inside the floor, in the bottom rows');
   assert(rr<=m.spawn[0]*48-48||l>=m.spawn[0]*48+48,'R715: '+o.id+' stays off the spawn column');assert(l>=inf.x*48+28+12||rr<=inf.x*48-28-12,'R715: '+o.id+' stays off the むげんローディング lane');
   for(const q of m.objects.filter(x=>x!==o))assert(Math.abs(q.x-o.x)*48>=(q.w+o.w)/2||Math.abs(q.y-o.y)*48>=Math.max(q.h,o.h)*.8,'R715: '+o.id+' does not stand on '+q.id);}
  r.g.debugWarp('tower2',5,10);r.tick(16);for(let y=10;y<=12;y+=.25)assert(!r.g.debugBlocked(5*48,y*48),'R715: the floor under the spawn stays open at y '+y);
  const a=(rack.x*48+rack.w/2)/48+.1,b=(pipe.x*48-pipe.w/2)/48-.1;for(let x=a;x<=b;x+=.2)assert(!r.g.debugBlocked(x*48,(m.h-1.2)*48),'R715: the bottom row between the rack and the pipe stays open right up to them at x '+x.toFixed(1));
  r.imageLog.length=0;r.tick(16);for(const png of ['tower_r3_c0.png','tower_r0_c0.png'])assert(r.imageLog.some(u=>String(u).includes('assets/tower/'+png)),'R715: '+png+' is drawn');}
 result.push('R715: 塔2階の下の空いた床の左にラック、右に管を置いた PASS');
 // R716: on floor 3 the bottom rows under the chart and the crystal were bare grid, as on floor 2 before R715. A data column fills the lower left and cables the lower right,
 // lined up, inside the floor, clear of the spawn column, with a gap under the things above, not standing on anything, and the spawn can still walk down.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.tower3,f=id=>m.objects.find(o=>o.id===id),col=f('tw3_column'),cab=f('tw3_cable');
  assert(col&&col.kind==='tower'&&col.frame===10&&!col.action&&!col.event,'R716: a data column stands on tower floor 3');assert(cab&&cab.kind==='tower'&&cab.frame===1&&!cab.action&&!cab.event,'R716: cables lie on tower floor 3');
  assert(Math.abs(col.y-cab.y)<=0.3&&col.x<m.spawn[0]&&cab.x>m.spawn[0],'R716: the column on the left and the cables on the right line up across the floor');
  for(const [o,above] of [[col,f('tw3_chart')],[cab,f('tw3_crystal')]])assert(o.y*48-o.h-above.y*48>=24,'R716: '+o.id+' leaves a gap under '+above.id);
  for(const o of [col,cab]){const l=o.x*48-o.w/2,rr=o.x*48+o.w/2;assert(l>=0&&rr<=m.w*48-20&&o.y<=m.h-0.3&&o.y>=f('tw3_chart').y+1.5,'R716: '+o.id+' stays inside the floor, in the bottom rows');
   assert(rr<=m.spawn[0]*48-48||l>=m.spawn[0]*48+48,'R716: '+o.id+' stays off the spawn column');
   {const e=m.enemies.find(x=>x.id==='tz3');assert(o.y*48-o.h>=(e.y+2.5)*48+24,'R716: '+o.id+' stays below the virus ball lane');}
   for(const q of m.objects.filter(x=>x!==o))assert(Math.abs(q.x-o.x)*48>=(q.w+o.w)/2||Math.abs(q.y-o.y)*48>=Math.max(q.h,o.h)*.8,'R716: '+o.id+' does not stand on '+q.id);}
  r.g.debugWarp('tower3',5,10);r.tick(16);for(let y=10;y<=12;y+=.25)assert(!r.g.debugBlocked(5*48,y*48),'R716: the floor under the spawn stays open at y '+y);
  const a=(col.x*48+col.w/2)/48+.1,b=(cab.x*48-cab.w/2)/48-.1;for(let x=a;x<=b;x+=.2)assert(!r.g.debugBlocked(x*48,(m.h-1.2)*48),'R716: the bottom row between them stays open at x '+x.toFixed(1));
  r.imageLog.length=0;r.tick(16);for(const png of ['tower_r2_c2.png','tower_r0_c1.png'])assert(r.imageLog.some(u=>String(u).includes('assets/tower/'+png)),'R716: '+png+' is drawn');}
 result.push('R716: 塔3階の下の空いた床の左に光の柱、右にケーブルを置いた PASS');
 // R717: on the roof the bottom rows and the left side under the down floor were bare grid, as on floors 2 and 3 before R715/R716. A data cloud fills the lower left and a fan unit
 // the lower right, lined up, inside the floor, clear of the spawn column, with a gap under the cloud above, not standing on anything, no talk, and the spawn can still walk down.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.tower_roof,f=id=>m.objects.find(o=>o.id===id),cl=f('twr_cloud2'),fan=f('twr_fan');
  assert(cl&&cl.kind==='tower'&&cl.frame===13&&!cl.action&&!cl.event&&!cl.dialogue,'R717: a data cloud drifts on the roof');assert(fan&&fan.kind==='tower'&&fan.frame===9&&!fan.action&&!fan.event&&!fan.dialogue,'R717: a fan unit stands on the roof');
  assert(Math.abs(cl.y-fan.y)<=0.3&&cl.x<m.spawn[0]&&fan.x>m.spawn[0],'R717: the cloud on the left and the fan on the right line up across the floor');
  {const up=f('twr_cloud1');assert(fan.y*48-fan.h-up.y*48>=24,'R717: the fan leaves a gap under twr_cloud1');}
  for(const o of [cl,fan]){const l=o.x*48-o.w/2,rr=o.x*48+o.w/2;assert(l>=0&&rr<=m.w*48-20&&o.y<=m.h-0.3&&o.y>=m.spawn[1]+1.5,'R717: '+o.id+' stays inside the floor, in the bottom rows');
   assert(rr<=m.spawn[0]*48-48||l>=m.spawn[0]*48+48,'R717: '+o.id+' stays off the spawn column');
   for(const q of m.objects.filter(x=>x!==o))assert(Math.abs(q.x-o.x)*48>=(q.w+o.w)/2||Math.abs(q.y-o.y)*48>=Math.max(q.h,o.h)*.8,'R717: '+o.id+' does not stand on '+q.id);}
  r.g.debugWarp('tower_roof',5,10);r.tick(16);for(let y=10;y<=12;y+=.25)assert(!r.g.debugBlocked(5*48,y*48),'R717: the floor under the spawn stays open at y '+y);
  const a=(cl.x*48+cl.w/2)/48+.1,b=(fan.x*48-fan.w/2)/48-.1;for(let x=a;x<=b;x+=.2)assert(!r.g.debugBlocked(x*48,(m.h-1.2)*48),'R717: the bottom row between them stays open at x '+x.toFixed(1));
  r.imageLog.length=0;r.tick(16);for(const png of ['tower_r3_c1.png','tower_r2_c1.png'])assert(r.imageLog.some(u=>String(u).includes('assets/tower/'+png)),'R717: '+png+' is drawn');}
 result.push('R717: 屋上の下の空いた床の左にデータの雲、右に室外機を置いた PASS');
 // R718: the friend's back wall was bare paper while the own room and the library each hang a clock. A clock hangs high on that wall, inside it, over the sofa, clear of the TV,
 // walk-through (no collider, no talk), and it is drawn.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.minamo_friend,f=id=>m.objects.find(o=>o.id===id),ck=f('mf_clock'),sofa=f('mf_sofa'),tv=f('mf_tv'),room=r.g.GAME_DATA.maps.room.objects.find(o=>o.id==='clock');
  assert(ck&&ck.kind===room.kind&&ck.frame===room.frame&&ck.collider===false&&!ck.action&&!ck.event&&!ck.dialogue&&!ck.label,'R718: the friend house hangs the same walk-through clock as the own room');
  assert(ck.y*48-ck.h>=8&&ck.y*48<=2*48-4,'R718: the clock stays on the back wall, under the rail: '+[ck.y*48-ck.h,ck.y*48]);
  assert(ck.x*48-ck.w/2>=20&&ck.x*48+ck.w/2<=m.w*48-20,'R718: the clock stays inside the wall paper');
  assert(Math.abs(ck.x-sofa.x)<=0.6,'R718: the clock hangs over the sofa');
  assert(ck.y*48<=sofa.y*48-sofa.h-24,'R718: the clock keeps 24px or more clear above the sofa');
  assert(ck.x*48+ck.w/2<=tv.x*48-tv.w/2-48,'R718: the clock keeps clear of the TV');
  for(const q of m.objects.filter(o=>o!==ck&&!o.floor))assert(Math.abs(q.x-ck.x)*48>=(q.w+ck.w)/2||q.y*48-q.h>=ck.y*48,'R718: the clock does not hang over '+q.id);
  r.g.debugWarp('minamo_friend',2.6,3.2);r.tick(16);assert(!r.g.debugBlocked(ck.x*48,2*48+6),'R718: the floor right under the clock, at the foot of the wall, stays open');
  r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/interior/interior_r3_c2.png')),'R718: the clock art is drawn');}
 result.push('R718: 友達の家の何も無い壁に、ソファの上の高い所へ時計をかけた PASS');
 // R719: the store's back wall was bare paper while the own room, the library and the friend house each hang a clock. A clock hangs high on that wall, inside it,
 // over the snack shelf, clear of the register and the clerk, walk-through (no collider, no talk), and it is drawn.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.store,f=id=>m.objects.find(o=>o.id===id),ck=f('storeclock'),sn=f('snacks'),reg=f('register'),cl=f('clerk'),room=r.g.GAME_DATA.maps.room.objects.find(o=>o.id==='clock');
  assert(ck&&ck.kind===room.kind&&ck.frame===room.frame&&ck.collider===false&&!ck.action&&!ck.event&&!ck.dialogue&&!ck.label,'R719: the store hangs the same walk-through clock as the own room');
  assert(ck.y*48-ck.h>=8&&ck.y*48<=2*48-4,'R719: the clock stays on the back wall, under the rail: '+[ck.y*48-ck.h,ck.y*48]);
  assert(ck.x*48-ck.w/2>=20&&ck.x*48+ck.w/2<=m.w*48-20,'R719: the clock stays inside the wall paper');
  assert(Math.abs(ck.x-sn.x)<=0.6,'R719: the clock hangs over the snack shelf');
  assert(ck.y*48<=sn.y*48-sn.h-24,'R719: the clock keeps 24px or more clear above the snack shelf');
  assert(ck.x*48+ck.w/2<=reg.x*48-reg.w/2-24&&ck.x*48+ck.w/2<=cl.x*48-cl.w/2-24,'R719: the clock keeps clear of the register and the clerk');
  for(const q of m.objects.filter(o=>o!==ck&&!o.floor))assert(Math.abs(q.x-ck.x)*48>=(q.w+ck.w)/2||q.y*48-q.h>=ck.y*48,'R719: the clock does not hang over '+q.id);
  r.g.debugWarp('store',2,3.2);r.tick(16);assert(!r.g.debugBlocked(ck.x*48,2*48+6),'R719: the floor right under the clock, at the foot of the wall, stays open');
  r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/interior/interior_r3_c2.png')),'R719: the clock art is drawn');}
 result.push('R719: コンビニの何も無い壁に、おかしの棚の上の高い所へ時計をかけた PASS');
 // R686: on arrival in ミナモ (camera x = spawn*48-270) the park bench stood across the left edge of the 540px view, half cut (mobile-29/35).
 // It cannot move east (R215 keeps it 24px off the park board's posts), so it stands wholly west of the arrival view, on grass, clear of the flowers and the dog.
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,f=id=>m.objects.find(o=>o.id===id),b=f('minamo_bench'),d=f('minamo_dog'),left=m.spawn[0]*48-270;
  const l=b.x*48-b.w/2,r=b.x*48+b.w/2;assert(r<=left||(l>=left+6&&r<=left+534),'R686: the bench is not cut by the side edge on arrival ('+l.toFixed(1)+'..'+r.toFixed(1)+', view from '+left.toFixed(1)+')');
  assert(l>=0,'R686: the bench stays on the map');
  {const left=m.spawn[0]-270/48,sand=[];for(const y of [22,23])m.tiles[y].split('').forEach((c,x)=>{if(c===':')sand.push(x);});assert(sand.length,'R693: the park sand is still there');assert(Math.max(...sand)+1<=left,'R693: the park sand ends before the arrival view (ends at x '+(Math.max(...sand)+1)+', view from '+left.toFixed(2)+')');}
  for(const dx of [-.9,0,.9])assert.equal(m.tiles[Math.floor(b.y)][Math.floor(b.x+dx)],'.','R686: the bench stands on grass');
  for(const o of m.objects.filter(x=>x!==b&&x.kind==='props'&&Math.abs(x.y-b.y)<=1.6))assert(Math.abs(o.x-b.x)*48>=(o.w+b.w)/2+8,'R686: the bench keeps off '+o.id);
  assert(Math.abs(d.x-b.x)*48>=(d.w+b.w)/2||(d.y-b.y)*48>=d.h,'R686: the dog does not stand inside the bench');}
 result.push('R686: ミナモに着いた時、公園のベンチが画面の左端で半分切れない PASS');
 // R273: the ちず and ミナモ boards share the park sign picture (props 11) but are w 104 and 136, so they kept the small round shadow between and below their two feet; now they use the two-feet shadow too.
 {const m=html.match(/const FOOT_SHADOW=\{props:\{11:\[(\d+),(\d+),(\d+),([0-9.]+)\]\}[,}]/),cut=html.match(/const fsh=o\.w>=(\d+)&&FOOT_SHADOW/);assert(m,'props 11 has its own shadow');assert(cut,'the two-feet shadow has a width cut');const min=Number(cut[1]);
  const maps=(await runtime()).g.GAME_DATA.maps,all=Object.values(maps).flatMap(mp=>mp.objects);
  for(const [id,text] of [['sign','ちず'],['minamo_sign','ミナモ']]){const o=all.find(x=>x.id===id);assert(o&&o.kind==='props'&&o.frame===11&&o.sign===text,id+' is the '+text+' board on props 11');assert(o.w>=min,id+' (w '+o.w+') gets the two-feet shadow');}
  const [rx,rise,ry]=m.slice(1,4).map(Number);for(const id of ['sign','minamo_sign']){const k=all.find(x=>x.id===id).w/236;assert(ry*k>=3&&rx*k>=30,'the '+id+' shadow stays visible: '+(rx*k).toFixed(1)+' x '+(ry*k).toFixed(1));}}
 result.push('R273: 「ちず」と「ミナモ」の看板の影が、2本の柱の足元をつなぐ PASS');
 // R257: in とう2F the dark crow sank into the dark blue grid (mobile-07). Noises on the tower's dark grid ('g', indoors) stand on a pale halo; the town's green and grey ground stays as it was.
 {assert(/if\(o\.kind==='enemies'&&darkGround\(m,o\)\)enemyHalo\(o\);const see=seeThrough\(o\)/.test(html),'field noises on a dark floor get the halo, drawn under their picture');
  assert(/const DARK_TILES='g';\nfunction darkGround\(m,o\)\{if\(m\.outside\)return false;/.test(html),'only the indoor tower grid counts as dark (ネオン stays as it was)');
  const maps=(await runtime()).g.GAME_DATA.maps,under=(m,e)=>m.tiles?.[Math.floor(e.y)]?.[Math.floor(e.x)];
  const crow=maps.tower2.enemies.find(e=>e.type==='crow2');assert(crow&&under(maps.tower2,crow)==='g'&&!maps.tower2.outside,'the とう2F crow stands on the dark grid, so it gets the halo');
  for(const e of maps.town.enemies)assert(maps.town.outside,'town noise '+e.id+' keeps its plain look');}
 result.push('R257: 暗い床の上のノイズに、うすい光の輪がある PASS');
 // R258: at the start of 1しょう (mobile-25) the sandbox kid and the musician's spirit stood under the talk button.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();if(!r.g.summons.length)r.g.state.summons=['nao'];
  const btn=r.els.get('talk-btn');btn.offsetWidth=142;btn.offsetHeight=80;const town=r.g.GAME_DATA.maps.town;r.g.debugWarp('town',town.spawn[0],town.spawn[1]);r.tick(16);r.tick(16);
  assert(!btn.classes.has('behind'),'nobody and no spirit stands behind the talk button at the town spawn');
  for(const id of ['kid','musician']){const o=town.objects.find(x=>x.id===id);assert(!'~='.includes(town.tiles[Math.floor(o.y)][Math.floor(o.x)]),id+' stands off the pond and the road');}}
 result.push('R258: 1しょうの始めに、「はなす」ボタンの下に人がいない PASS');
 // R259: the sandbox kid's grey spirit floated over the hedge behind the sandbox (mobile-25); the hedge row has a gap there now.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();if(!r.g.summons.length)r.g.state.summons=['nao'];
  const town=r.g.GAME_DATA.maps.town;r.g.debugWarp('town',town.spawn[0],town.spawn[1]);r.tick(16);r.tick(16);
  const s=r.g.spirits.find(x=>x.id==='kid');assert(s,'the kid spirit is drawn at the town spawn');
  for(const o of town.objects.filter(o=>/^hedge/.test(o.id))){const hx=o.x*48,hf=o.y*48;assert(!(Math.abs(s.x-hx)<22+o.w/2&&s.y>hf-o.h&&s.y-44<hf),'kid spirit is clear of '+o.id);}}
 result.push('R259: 砂場の子の守護霊が、生け垣の上に浮かない PASS');
 // R261: the ↓ plate of the indoor exits stood 1.5 to 2 tiles above the front wall, a mat in the middle of the floor. It sits by the wall now, still within the walkable floor.
 {const r=await runtime();const maps=r.g.GAME_DATA.maps;let n=0;
  for(const [id,m] of Object.entries(maps)){if(m.outside)continue;for(const p of m.portals){if(id==='tower1'||m.objects.some(o=>o.id==='stairs'&&Math.abs(o.x-p.x)<=1&&Math.abs(o.y-p.y)<=1.5))continue;n++;
   // R296: the exits now carry a そとへ plate, which is 34 tall instead of 30 (the tower's own plate, R287, is checked under R138).
   const gap=m.h*48-(p.y*48+(p.sign?17:15));assert(gap>=0&&gap<=24,id+': the ↓ plate sits by the front wall (gap '+gap+'px)');
   const dy=p.y*48-(m.h-1)*48;assert(dy<22&&Math.sqrt(22*22-dy*dy)>=19,id+': the exit is still reached from the bottom of the floor, also a little to the side of the plate');}}
  assert(n>=7,'the shops, houses and halls are checked ('+n+')');}
 result.push('R261: 部屋の出口の「↓」の札が、手前の壁のそばにある PASS');
  // R262: the summon's ring stays right of the battle hero (with its shake and the ring's 5px line), and only one Sora is on screen during a summon.
 {const rx=Number((html.match(/ctx\.ellipse\(270,SUMMON_RING_Y,(\d+)\*Math\.min\(1,t\/400\)/)||[])[1]);const hm=html.match(/sprite\('ryosei',Math\.floor\(gameTime\/180\)%4,(\d+)\+\(g\.status\?Math\.sin\(gameTime\/35\)\*(\d+):0\),HERO_BATTLE_Y[^;]*?,(\d+),(\d+)\)/);
  assert(rx>0&&hm,'the summon ring and the battle hero are found');const heroRight=Number(hm[1])+Number(hm[2])+Number(hm[3])/2;const shake=Number((html.match(/if\(t<600\)ctx\.translate\(Math\.sin\(gameTime\/25\)\*(\d+)/)||[])[1]);assert(shake>0,'the summon shake is found');assert(270-rx-2.5-shake>heroRight+2,'the summon ring ('+(270-rx-2.5-shake)+') stays right of the hero ('+heroRight+')');
  assert(html.includes('if(!b.cast)drawSora(SORA_BATTLE_X,SORA_BATTLE_Y,22)'),'the small Sora hides while a summon is called');}
 result.push('R262: 呼び出しの輪が主人公の足にかからず、ソラが2つ出ない PASS');
 // R263: at the start of 1しょう (mobile-25) grandpa's grey spirit floated on the park sign's left post; it now floats clear of the post and of the pond.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();if(!r.g.summons.length)r.g.state.summons=['nao'];
  const m=r.g.GAME_DATA.maps.town,s=m.objects.find(o=>o.id==='parksign');r.g.debugWarp('town',...m.spawn);r.tick(32);const sp=r.g.spirits.find(x=>x.id==='grandpa');assert(sp,'grandpa\'s spirit is drawn at the chapter start: '+JSON.stringify(r.g.spirits));
  const file=path.join(root,'assets','props','props_r'+Math.floor(s.frame/4)+'_c'+s.frame%4+'.png'),hd=fs.readFileSync(file),w=hd.readUInt32BE(16),h=hd.readUInt32BE(20),{data}=pngPixels(file),k=Math.min(s.w/w,s.h/h);
  const xs=[];for(let x=0;x<w/2;x++){for(let y=Math.round(h*.77);y<Math.round(h*.81);y++)if(data[(y*w+x)*4+3]>128){xs.push(x);break;}}
  assert(xs.length,'the left sign post is found in the picture');const postL=[s.x*48+(Math.min(...xs)-w/2)*k,s.x*48+(Math.max(...xs)-w/2)*k];
  // the spirit's picture is 44px wide, centred on x, with its feet at y
  assert(sp.x+22<=postL[0],'grandpa\'s spirit at '+sp.x+','+sp.y+' (side '+sp.side+') stays left of the sign post '+JSON.stringify(postL));
  let wet=0;for(let y=sp.y-50;y<=sp.y+6;y+=2)for(let x=sp.x-22;x<=sp.x+22;x+=2)if(m.tiles[Math.floor(y/48)]?.[Math.floor(x/48)]==='~')wet++;assert.equal(wet,0,'and off the pond');}
 result.push('R263: 1しょうの始めに、公園のおじいさんの守護霊が看板の柱にかからない PASS');
 // R264: in 2しょう (mobile-27) the カテイノジジョウ name tag of the quest goal stood off the left of the screen and one letter peeked in at the edge.
 // A tag is drawn only while its thing is on screen, and a name tag near the edge slides inside the screen.
 {const src=n=>{const m=html.match(new RegExp('function '+n+'\\([^\\n]*'));assert(m,n+' exists');return m[0];};
  const run=(cam,boss,asGoal)=>{const labels=[],rects=[],rows=[];new Function('g','camera','TILE','W','hudTop','fieldSignRects','gameTime','questDest','questStep','dimensions','frameFor','rect','label',src('drawTags')+'\nreturn drawTags;')({map:'minamo'},cam,48,540,190,rows,0,()=>asGoal?{map:'minamo',obj:boss}:null,()=>0,()=>({w:170,h:120}),()=>null,(x,y,w,h)=>rects.push([x,w]),(t,x)=>labels.push([t,x]))({objects:[boss]},asGoal?null:boss);return{labels,rects,rows};};
  const cam={x:400,y:0},boss={x:4.6,y:10,kind:'worry',label:'カテイノジジョウ'};
  let r=run(cam,boss,true);assert.equal(r.labels.length,0,'the goal tag of a thing off the left edge is not drawn: '+JSON.stringify(r.labels));assert.equal(r.rows.length,0,'and it keeps no row for the noise band');
  r=run(cam,{...boss,x:(cam.x+560)/48},false);assert.equal(r.labels.length,0,'nor off the right edge');
  for(const x of [cam.x+10,cam.x+530,cam.x+270]){r=run(cam,{...boss,x:x/48},true);assert.deepEqual(r.labels.map(l=>l[0]),['カテイノジジョウ','▼'],'the tag of a thing on screen is drawn');const [rx,rw]=r.rects[0];assert(rx>=cam.x&&rx+rw<=cam.x+540,'the tag at '+x+' stays inside the screen: '+JSON.stringify(r.rects[0]));}}
 result.push('R264: 画面の外にいる相手の名前の札が、画面の端からのぞかない PASS');
 // R265: カテイノジジョウ has no art yet, so its name is drawn with its stand-in box (fallback), and that name still peeked in at the left edge in 2しょう.
 // Like the tags (R264), on the field it is drawn only while the thing is on screen, and near the edge it slides inside; in battle it stays where it was.
 {const i=html.indexOf('function fallback('),j=html.indexOf('\n// R143',i);assert(i>0&&j>i,'fallback exists');
  const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>(t[k]=v,true)});
  const run=(screen,cam,x)=>{const labels=[],rows=[];new Function('ctx','g','camera','W','fieldSignRects','ASSET_COLS','isPerson','BIG','rect','ellipse','label',html.slice(i,j)+'\nreturn fallback;')(ctx,{screen},cam,540,rows,{},()=>false,()=>false,()=>{},()=>{},(t,lx)=>labels.push([t,x+lx]))('worry',0,x,500,170,128,'カテイノジジョウ');return{labels,rows};};
  const cam={x:253,y:0},half=8*12;
  let r=run('field',cam,cam.x-32);assert.equal(r.labels.length,0,'the name of a stand-in off the left edge is not drawn: '+JSON.stringify(r.labels));assert.equal(r.rows.length,0,'and it keeps no row for the noise band');
  r=run('field',cam,cam.x+560);assert.equal(r.labels.length,0,'nor off the right edge');
  for(const x of [cam.x+5,cam.x+535,cam.x+270]){r=run('field',cam,x);assert.equal(r.labels.length,1,'the name of a stand-in on screen is drawn');const lx=r.labels[0][1];assert(lx-half>=cam.x&&lx+half<=cam.x+540,'the name at '+x+' stays inside the screen: '+lx);}
  r=run('battle',cam,-500);assert.deepEqual(r.labels,[['カテイノジジョウ',-500]],'in battle the name stays on its thing');}
 result.push('R265: 絵がまだ無い相手の名前も、画面の端からのぞかない PASS');
 // R267: in ミナモ (mobile-20) the park board stood at the left edge and only 「ん」 of こうえん showed; a board's words are drawn only while all of them are on screen.
 {const src=n=>{const m=html.match(new RegExp('function '+n+'\\([^\\n]*'));assert(m,n+' exists');return m[0];};
  const run=(cam,o,signOf=o=>o.sign)=>{const labels=[],rows=[],ctx={strokeText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}};new Function('camera','TILE','W','fieldSignRects','ctx','rect','label','signY','SIGN_EDGE','SIGN_PLATE','signOf','SIGN_TAIL','SIGN_BOARD_TOP','dimensions',src('signHalf')+'\n'+src('signX')+'\n'+src('signCut')+'\n'+src('drawSign')+'\nreturn drawSign;')(cam,48,540,rows,ctx,()=>{},(t,x)=>labels.push([t,x]),()=>500,16,'#000',signOf,22,{'props:11':.2},()=>({w:200,h:224}))(o)/* R784: drawSign reads the board top and size for the kept rows */;return{labels,rows};};
  const cam={x:455,y:0},park={x:9,y:26.6,kind:'props',frame:11,sign:'こうえん'};
  let r=run(cam,park);assert.equal(r.labels.length,0,'the words of a board cut by the left edge are not drawn: '+JSON.stringify(r.labels));assert.equal(r.rows.length,0,'and keep no row');
  r=run({x:432-540+10,y:0},park);assert.equal(r.labels.length,0,'nor by the right edge');
  for(const cx of [380,432+52-540,170]){r=run({x:cx,y:0},park);assert.deepEqual(r.labels.map(l=>l[0]),['こうえん'],'the words of a board fully on screen at camera '+cx+' are drawn');}
  // R85/R346: a number person's sign still slides in at the edge while half its width is enough to bring it whole on screen; past that it is not drawn, so it never shows cut.
  const likes={x:9.2,y:10,kind:'numberperson',frame:0,sign:'いいね 3204'},lh=[...'いいね 3204'].reduce((a,c)=>a+(/[0-9, ]/.test(c)?14:24),0)/2;
  for(const cx of [400,439]){r=run({x:cx,y:0},likes);assert.equal(r.labels.length,1,'a number person\'s sign slides in at the edge (R85), camera '+cx);assert(r.labels[0][1]-lh>=cx&&r.labels[0][1]+lh<=cx+540,'and is drawn whole (R346): '+r.labels[0][1]);}
  r=run(cam,likes);assert.equal(r.labels.length,0,'a sign that cannot come whole on screen is not drawn (R346): '+JSON.stringify(r.labels));assert.equal(r.rows.length,0,'and keeps no row');
  // R344: in おとな mode the board reads 公園 (two letters), and the edge test measures those two letters, not the four kana.
  const adult=o=>A(o.sign);r=run(cam,park,adult);assert.equal(r.labels.length,0,'公園 cut by the left edge is not drawn either');
  for(const cx of [380,170]){r=run({x:cx,y:0},park,adult);assert.deepEqual(r.labels.map(l=>l[0]),['公園'],'公園 fully on screen at camera '+cx+' is drawn');}
  const cut=park.x*48-540/2-(540/2-[...'こうえん'].length*12-4)-5;r=run({x:cut,y:0},park);assert.equal(r.labels.length,0,'こうえん just past the edge limit is not drawn');
  r=run({x:cut,y:0},park,adult);assert.deepEqual(r.labels.map(l=>l[0]),['公園'],'公園 at the same spot is drawn whole: it is two letters narrower');}
 result.push('R267: 看板の字が画面の端で切れて1文字だけ見えることがない PASS');
 // R266: the worry walls in ミナモ are drawn with the worry_wall art, not the grey stand-in box; カテイノジジョウ keeps its stand-in for now.
 {const r=await runtime();r.tick();assert.equal(r.g.assets.worry_wall,4,'loaded worry_wall');const D=r.g.GAME_DATA,m=D.maps.minamo;assert(r.g.debugStartChapter(2));
  const walls=m.objects.filter(o=>o.dialogue==='worryWall');assert(walls.length>=3);for(const w of walls)assert.equal(w.kind,'worry_wall','wall '+w.id+' uses the art');
  const w=walls[0];r.g.debugWarp('minamo',w.x,w.y+1.4);r.tick(16);r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/worry_wall/worry_wall_r0_c0.png')),'the wall picture is drawn');
  r.key('ArrowUp');r.tick(800);r.key('ArrowUp',true);r.tick(16);assert(r.g.position.y>w.y*48-4,'the drawn wall still blocks the way');}
 // While the wall art is missing, the stand-in box still shows its name (RULES: a square and a name until the art comes).
 {const r=await runtime({missingFiles:['worry_wall_r0_c0.png']});r.tick();assert(r.g.debugStartChapter(2));const w=r.g.GAME_DATA.maps.minamo.objects.find(o=>o.dialogue==='worryWall');r.g.debugWarp('minamo',w.x,w.y+3);r.tick(16);r.canvasCalls.length=0;r.tick(16);assert(r.canvasCalls.some(c=>c[0]==='fillText'&&String(c[1]).includes('しんぱいの かべ')),'the stand-in wall keeps its name');}
 result.push('R266: ミナモの「しんぱいの かべ」が、届いた絵で描かれる PASS');
 // R268: the カテイノジジョウ in the ミナモ park is drawn with the kateino art, not the grey stand-in box; its name tag and footprint stay as they were.
 {const r=await runtime();r.tick();assert.equal(r.g.assets.kateino,9,'loaded kateino');const m=r.g.GAME_DATA.maps.minamo;assert(r.g.debugStartChapter(2));
  const b=m.objects.find(o=>o.id==='minamo_boss');assert.equal(b.kind,'kateino','the boss uses the art');assert.equal(b.label,'カテイノジジョウ','and keeps its name');
  r.g.debugWarp('minamo',b.x,b.y+2);r.tick(16);r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/kateino/kateino_r0_c0.png')),'the boss picture is drawn');
  {const k=Math.min(b.w/349,b.h/281),w=349*k*(b.collider.right-b.collider.left),h=281*k*(b.collider.bottom-b.collider.top);assert(Math.abs(w-170*.7)<=1&&Math.abs(h-128*.22)<=1,'the footprint keeps the old 119x28 size: '+w+'x'+h);}
  r.key('ArrowUp');r.tick(800);r.key('ArrowUp',true);r.tick(16);assert(r.g.position.y>b.y*48-4,'the drawn boss still blocks the way');}
 // R601: on arriving in ミナモ the boss stood just past the left edge of the view, so only its right arm showed beside the place-name card. It now stays wholly out of the arrival view.
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(2));r.tick(16);r.tick(16);const b=r.g.GAME_DATA.maps.minamo.objects.find(o=>o.id==='minamo_boss'),k=Math.min(b.w/349,b.h/281),right=b.x*48+(316-349/2)*k,cam=r.g.camera;/* kateino_r0_c0.png is 349 wide and its last opaque column is 315 */
  console.log('R601 boss right edge',right.toFixed(1),'camera left',cam.x);assert(right<=cam.x,'the kateino boss is wholly left of the arrival view: '+right+' > '+cam.x);
  const sand=r.g.GAME_DATA.maps.minamo.tiles[22][Math.floor(b.x)];assert.equal(sand,':','the boss still stands on the park sand');}
 result.push('R601: ミナモに着いた時、2章のボスの腕が左端にのぞかない PASS');
 // While the art is missing, the stand-in box still shows its name.
 {const r=await runtime({missingFiles:['kateino_r0_c0.png']});r.tick();assert(r.g.debugStartChapter(2));const b=r.g.GAME_DATA.maps.minamo.objects.find(o=>o.id==='minamo_boss');r.g.debugWarp('minamo',b.x,b.y+3);r.tick(16);r.canvasCalls.length=0;r.tick(16);assert(r.canvasCalls.some(c=>c[0]==='fillText'&&String(c[1]).includes('カテイノジジョウ')),'the stand-in boss keeps its name');}
 result.push('R268: ミナモの公園のカテイノジジョウが、届いた絵で描かれる PASS');
 // R270: at the start of 1しょう (mobile-24) the police officer by the police box stood under the メニュー button, and his grey spirit too.
 // He stands on the sidewalk across the road from the police box, so his body clears the button and his spirit clears the button and the quest line (game px: button to y 84, quest line to y 172 and x 424).
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();r.tick(16);r.tick(16);
  const m=r.g.GAME_DATA.maps.town,po=m.objects.find(o=>o.id==='police'),kb=m.objects.find(o=>o.id==='koban'),cam=r.g.camera;
  assert(Math.abs(po.x-kb.x)<=3&&po.y-kb.y<=4,'he still stands near the police box: '+[po.x,po.y]);
  const top=po.y*48-po.h-cam.y;assert(top>172+8,'his head is under the quest line: '+top.toFixed(0));assert(po.y*48-cam.y<960-24,'and his feet are on screen');
  const sp=r.g.spirits.find(s=>s.id==='police');assert(sp,'his spirit is drawn: '+JSON.stringify(r.g.spirits.map(s=>s.id)));
  const sx0=sp.x-34-cam.x,sy0=sp.y-54-6-cam.y;assert(sy0>84,'the spirit is under the メニュー button: '+sy0);assert(sx0>424||sy0>172,'the spirit clears the quest line: '+[sx0,sy0]);
  assert(talk(r,'town',po.x,po.y+0.9).includes('カギ'),'talking to him opens his words');}
 result.push('R270: 1しょうの始めで、おまわりさんがメニューのボタンの下に隠れない PASS');
 // R607: after R577 slid the officer's grey spirit 14px further out, it sat on the shiba dog's head beside him (mobile-33). The dog sits on his left now, clear of the spirit and its halo.
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();r.tick(16);r.tick(16);
  const m=r.g.GAME_DATA.maps.town,d=m.objects.find(o=>o.id==='dog'),sp=r.g.spirits.find(s=>s.id==='police');assert(sp&&d,'the spirit and the dog are there');
  const dl=d.x*48-d.w/2,dr=d.x*48+d.w/2,dt=d.y*48-d.h,db=d.y*48,gap=Math.max(dl-(sp.x+34),sp.x-34-dr,dt-(sp.y+6),sp.y-60-db);
  assert(gap>=4,'the police spirit and its halo stay off the dog, gap '+gap.toFixed(1)+'px '+JSON.stringify({sp,d:[d.x,d.y,d.w,d.h]}));
  const crow=m.enemies.find(e=>e.id==='c1');assert(Math.abs(d.x-crow.x)*48>=(d.w+40)/2,'the dog stays off the crow lane under it');}
 result.push('R607: 1しょうの始めで、おまわりさんの守護霊が犬の頭に重ならない PASS');
 // R608: the cloud gate's feet sat behind the HUD but showed as a dark scrap between the place card and the メニュー button (mobile-38). A thing whose feet are above the HUD's lower edge is drawn only inside the place card.
 {const src=(html.match(/function hudClip\(m,o\)\{[^\n]*\}/)||[''])[0];assert(src,'hudClip is there');
  const df=(html.match(/const heads=\[\];for\(const o of drawables\)\{[^\n]*/)||[''])[0];assert(/continue;const clip=hudClip\(m,o\);if\(clip\)\{ctx\.save\(\);ctx\.beginPath\(\);if\(clip\[4\]==='cut'\)\{ctx\.rect\(camera\.x-W,camera\.y-H,W\*3,H\*3\);ctx\.rect\(clip\[0\],clip\[1\],clip\[2\],clip\[3\]\);for\(const b of clip\.slice\(5\)\)ctx\.rect\(b\[0\],b\[1\],b\[2\],b\[3\]\);ctx\.clip\('evenodd'\);\}else\{ctx\.rect\(clip\[0\],clip\[1\],clip\[2\],clip\[3\]\);ctx\.clip\(\);\}\}/.test(df)&&/if\(clip\)ctx\.restore\(\);\}$/.test(df),'drawField clips each thing behind the HUD and restores after it');
  const r=await runtime();r.tick();r.click('start-btn');r.button('おとなモード');while(r.g.dialogue)r.dialogue();if(r.g.screen==='battle')r.g.debugWin();while(r.g.dialogue)r.dialogue();
  r.g.debugWarp('neon',15,13.6);r.tick(16);r.tick(16);const cam=r.g.camera,hudTop=r.g.hudTop,gate=r.g.GAME_DATA.maps.neon.objects.find(o=>o.id==='neon_cloudgate');
  const clipOf=(outside,o,panel)=>new Function('camera','hudTop','hudPanel','isPerson','questRect',(html.match(/function questGapCut\(m,o\)\{[^\n]*\}/)||[''])[0]+';'+src+';return hudClip;')({x:Math.round(cam.x),y:Math.round(cam.y)},hudTop,panel,k=>k==='hero'||/^npc/.test(k),null)({outside},{kind:'buildings',...o});
  const panel={l:20,t:24,r:380,b:hudTop-60},foot=gate.y*48,c=clipOf(true,{id:gate.id,foot},panel);
  assert(foot+8-cam.y<=hudTop-10,'at the station the gate stands behind the HUD: '+[foot-cam.y,hudTop]);
  const rx=Math.round(cam.x),ry=Math.round(cam.y);assert(c&&c[0]+c[2]===rx+380&&c[1]===ry+24&&c[1]+c[3]===ry+panel.b,'the gate is drawn only inside the place card, not under the メニュー button: '+JSON.stringify(c));
  assert(clipOf(true,{id:'hero',foot},panel)===null,'the hero is never cut');assert(clipOf(false,{id:'x',foot},panel)===null,'inside a room nothing is cut');
  assert(clipOf(true,{id:'x',foot:cam.y+hudTop+40},panel)===null,'a thing standing below the HUD is drawn whole');
  for(const kind of ['enemies','numberperson','npc'])assert(clipOf(true,{id:'x',kind,foot},panel)===null,'a walking '+kind+' is not cut at the line');
  assert(/hudPanel=\{l:[^}]*,b:Math\.round\(\(p\.bottom-s\.top\)\*H\/s\.height\)\}/.test(html),'measureHud measures the place card bottom');
  const c2=clipOf(true,{id:'x',foot},{l:20,t:24,r:380});assert(c2&&c2[1]+c2[3]===Math.round(cam.y)+hudTop-10,'without a measured card bottom the HUD edge is used');}
 result.push('R608: ネオンの駅で、くもの もんの足が上の表示とメニューのすき間からのぞかない PASS');
 // R610: the street pole's cross-arm showed as a scrap in the thin gap between the place card and the goal tag (mobile-25, mobile-34).
 // A thing standing below the HUD whose top rises above the goal tag is not drawn in that gap (only over the tag's width).
 {const src=(html.match(/function questGapCut\(m,o\)\{[^\n]*\}/)||[''])[0];assert(src,'questGapCut is there');
  const hc=(html.match(/function hudClip\(m,o\)\{[^\n]*\}/)||[''])[0];assert(/if\(o\.foot\+8-camera\.y>hudTop-10\)return questGapCut\(m,o\);/.test(hc),'a thing below the HUD goes through questGapCut');
  assert(/questRect=q\.width>0&&q\.height>0\?\{l:/.test(html),'measureHud measures the goal tag');
  const hudEl={classList:{over:false,contains(){return this.over;}}},cut=(o,qr,panel)=>new Function('questRect','hudPanel','camera','dimensions','frameFor','TILE','$',src+';return questGapCut;')(qr,panel,{x:0,y:0},x=>({w:x.w,h:x.h}),()=>({top:0}),48,()=>hudEl)({outside:true},o);
  const panel={l:20,t:24,r:380,b:226},qr={l:20,t:240,r:380};
  const pole={kind:'props',x:3,foot:360,w:124,h:180};const c=cut(pole,qr,panel);
  assert(c&&c[4]==='cut'&&c[0]===20&&c[1]===226&&c[2]===360&&c[3]===14,'a pole rising behind the goal tag is not drawn in the gap above it: '+JSON.stringify(c));
  assert(cut({kind:'props',x:3,foot:360,w:124,h:100},qr,panel)===null,'a thing whose top is below the goal tag is drawn whole');
  assert(cut({kind:'props',x:9,foot:360,w:124,h:180},qr,panel)===null,'a thing right of the goal tag is drawn whole');
  assert(cut(pole,null,panel)===null,'without a goal tag nothing is cut');
  assert(cut(pole,{l:20,t:300,r:380},panel)===null,'a wide gap (no tag right under the card) is not cut');
  assert(cut({kind:'buildings',x:3,foot:360,w:200,h:180},qr,panel)===null&&cut({kind:'trees',x:3,foot:360,w:124,h:180},qr,panel)===null,'a building or tree gets no band cut across it');
  assert(cut({kind:'props',x:3,foot:360,w:124,h:180},{l:20,t:240,r:160},panel)===null,'a pole on the end of the tag is not cut in half');
  assert(cut({kind:'props',x:3,foot:360,w:124,h:100,lift:60},qr,panel),'a lifted thing counts its lift');
  hudEl.classList.over=true;assert(cut(pole,qr,panel),'the pole is cut even while the place card is see-through');hudEl.classList.over=false;
 }
 result.push('R610: ヒダマリの電柱の上の端が、場所の札と目標の札のすき間にのぞかない PASS');
 // R771: the goal tag is see-through, so the pole's arms and transformer showed under its words (mobile-25/33/34). With a measured tag bottom the cut runs to it.
 {const src=(html.match(/function questGapCut\(m,o\)\{[^\n]*\}/)||[''])[0];assert(src,'questGapCut is there');
  const hudEl={classList:{over:false,contains(){return this.over;}}},cut=(o,qr,panel)=>new Function('questRect','hudPanel','camera','dimensions','frameFor','TILE','$',src+';return questGapCut;')(qr,panel,{x:0,y:0},x=>({w:x.w,h:x.h}),()=>({top:0}),48,()=>hudEl)({outside:true},o);
  const panel={l:20,t:24,r:380,b:226},qr={l:20,t:240,r:380,b:280};
  const c=cut({kind:'props',x:3,foot:360,w:124,h:180},qr,panel);
  assert(c&&c[4]==='cut'&&c[1]===226&&c[3]===54,'a pole rising behind the goal tag is not drawn behind the tag either: '+JSON.stringify(c));
  const c2=cut({kind:'props',x:3,foot:360,w:124,h:100},qr,panel);
  assert(c2&&c2[1]===226&&c2[3]===54,'a pole whose top is behind the tag is cut at the tag too: '+JSON.stringify(c2));
  assert(cut({kind:'props',x:3,foot:360,w:124,h:70},qr,panel)===null,'a thing whose top is below the tag is drawn whole');
  assert(cut({kind:'buildings',x:3,foot:360,w:200,h:180},qr,panel)===null,'a building still gets no cut');
  assert(/qb-hudPanel\.b,'cut'\]/.test(src),'the cut reaches the tag bottom');}
 result.push('R771: ヒダマリの電柱の腕と変圧器が、すけた目標の札の字の下に見えない PASS');
 // R800: the transformer and arm ends hung below the tag bottom and showed as grey scraps under it (mobile-25). Under the tag a pole keeps only its post.
 {const src=(html.match(/function questGapCut\(m,o\)\{[^\n]*\}/)||[''])[0];assert(src,'questGapCut is there');
  const hudEl={classList:{over:false,contains(){return this.over;}}},cut=(o,qr,panel)=>new Function('questRect','hudPanel','camera','dimensions','frameFor','TILE','$',src+';return questGapCut;')(qr,panel,{x:0,y:0},x=>({w:x.w,h:x.h}),()=>({top:0}),48,()=>hudEl)({outside:true},o);
  const panel={l:20,t:24,r:380,b:226},qr={l:20,t:240,r:380,b:280};
  const c=cut({kind:'props',frame:7,x:3,foot:520,w:124,h:248},qr,panel);
  assert(c&&c.length===7&&c[3]===54,'a pole under the tag gets a band and a post: '+JSON.stringify(c));
  const [band,post]=[c[5],c[6]];
  assert(band[0]===20&&band[1]===280&&band[2]===360&&band[3]===396-280,'the band runs from the tag bottom to where the arms end: '+JSON.stringify(band));
  assert(post[0]===144-57&&post[2]===30&&post[1]===280&&post[3]===band[3],'the post (frame columns 62-89 of 236) is drawn inside the band: '+JSON.stringify(post));
  assert(cut({kind:'props',frame:5,x:3,foot:520,w:124,h:248},qr,panel).length===5,'a street light keeps the plain cut');
  assert(cut({kind:'props',frame:7,x:3,foot:320,w:124,h:248},qr,panel).length===5,'a pole whose arms end above the tag bottom gets no band');
  assert(/for\(const b of clip\.slice\(5\)\)ctx\.rect\(b\[0\],b\[1\],b\[2\],b\[3\]\);ctx\.clip\('evenodd'\)/.test(html),'the draw loop adds the band and the post to the even-odd clip');}
 result.push('R800: ヒダマリの電柱の変圧器と腕の切れ端が、目標の札の下にのぞかない PASS');
 // R612: a road centre dash in the goal tag's row, just right of its "→", read as part of the tag (mobile-33, mobile-25).
 {const src=(html.match(/function questRowDash\(x,y,w,h\)\{[^\n]*\}/)||[''])[0];assert(src,'questRowDash is there');
  const g=(html.match(/function ground\(m\)\{.*/)||[''])[0];assert(/&&!questRowDash\(px\+mid-2,py\+6,4,27\)\)rect\(px\+mid-2,py\+6,4,27,/.test(g)&&/&&!questRowDash\(px\+6,py\+midY-2,27,4\)\)rect\(px\+6,py\+midY-2,27,4,/.test(g),'ground() asks questRowDash before both road dashes');
  assert(/questRect=q\.width>0&&q\.height>0\?\{[^}]*b:Math\.round\(\(q\.bottom-s\.top\)\*H\/s\.height\)\}/.test(html),'measureHud measures the goal tag bottom');
  const f=(qr,cam)=>new Function('questRect','camera',src+';return questRowDash;')(qr,cam||{x:0,y:0}),qr={l:14,t:172,r:300,b:202};
  assert(f(qr)(330,180,27,4),'a dash right of the tag in its row is not drawn');
  assert(f(qr)(330,210,27,4)===false&&f(qr)(330,160,27,4)===false,'a dash above or below the row is drawn');
  assert(f(qr)(0,180,10,4)===false,'a dash left of the tag is drawn');
  assert(f(qr,{x:100,y:-50})(430,130,27,4),'the camera offset is counted');
  assert(f(null)(330,180,27,4)===false&&f({l:14,t:172,r:300})(330,180,27,4)===false,'without a measured tag every dash is drawn');
 }
 result.push('R612: 道の真ん中の白い線が、目標の札の「→」の続きに見えない PASS');
 {assert(html.includes("if(!b.cast)drawSora(SORA_BATTLE_X,SORA_BATTLE_Y,22),soraTag(g.aiName||'ソラ');"),'the battle orb shows the AI partner name');
  const m=html.match(/function soraTag\(n\)\{ctx\.font="(\d+)px[^]*?y=SORA_BATTLE_Y\+(\d+);/);assert(m&&Number(m[1])>=24,'the partner name is 24px or larger');
  const top=Number((html.match(/SORA_BATTLE_Y=(\d+)/)||[])[1])+Number(m[2]);assert(top>0&&top<=480,'the partner name sits above the HP card');}
 result.push('R276: 戦闘の光の玉の下にAIの相棒の名前が出る PASS');
 // R585: the partner name had only an outline, so BUG KING's purple stripes ran through it. It now sits on a dark plate that stays on screen and above the HP card.
 {const m=html.match(/function soraTag\(n\)\{[^]*?const tw=ctx\.measureText\(n\)\.width,x=Math\.min\(SORA_BATTLE_X,540-tw\/2-10\),y=SORA_BATTLE_Y\+(\d+);rect\(x-tw\/2-(\d+),y-(\d+),tw\+(\d+),(\d+),SORA_TAG_PLATE\)/);
  assert(m,'the partner name is drawn on a plate (rect with SORA_TAG_PLATE) before its letters');
  const y=Number((html.match(/SORA_BATTLE_Y=(\d+)/)||[])[1])+Number(m[1]),pad=Number(m[2]),top=y-Number(m[3]),h=Number(m[5]);
  assert(Number(m[4])===pad*2,'the plate has the same margin on both sides');assert(pad>=6,'the plate leaves at least 6px beside the letters');
  assert(top<=y-24&&top+h>=y+4,'the plate covers the 24px letters from top to bottom');assert(top+h<=488-12,'the plate ends 12px or more above the HP card (top 488)');
  assert(10>=pad,'the plate stays inside the right edge (x is clamped 10px from it)');
  const a=Number((html.match(/SORA_TAG_PLATE='rgba\(\d+,\d+,\d+,(\.?\d+)\)'/)||[])[1]);assert(a>=.7,'the plate is dark enough that the stripes do not show through ('+a+')');
  assert(/SORA_TAG_PLATE\);[^}]*?ctx\.fillStyle='#d8f5ef';ctx\.fillText\(n,x,y\)/.test(html),'the letters get their own colour back after the plate');}
 result.push('R585: 戦闘のソラの名前が濃い札の上に出て、後ろの縞が字にかからない PASS');
 // R586: outside, the strip above the place card showed the roof and tree tops of the row above as loose bits; the top shade is solid there and eases back to the old shade just under the card's top.
 {const m=html.match(/const shade=ctx\.createLinearGradient\(0,0,0,230\);shade\.addColorStop\(0,m\.outside\?'#173739':'#173739d9'\);if\(m\.outside\)\{const t=Number\.isFinite\(hudPanel\.t\)\?Math\.max\((\d+),Math\.min\((\d+),hudPanel\.t\)\):24;shade\.addColorStop\(\(t-(\d+)\)\/230,'#173739'\);shade\.addColorStop\(\(t\+(\d+)\)\/230,'#173739d9'\);\}shade\.addColorStop\(1,'#17373900'\);/);
  assert(m,'outside, the top shade is solid down to just above the place card and then goes back to the old shade');
  const lo=Number(m[1]),hi=Number(m[2]),a=Number(m[3]),b=Number(m[4]);
  for(const pt of [0,4,24,60,100,400]){const t=Math.max(lo,Math.min(hi,pt)),s1=(t-a)/230,s2=(t+b)/230;assert(s1>=0&&s1<s2&&s2<1,'the shade stops stay in order inside 0..1 for a card top of '+pt+': '+s1+' '+s2);}
  assert(a<=8&&b<=16,'the solid part ends at the card top and the old shade is back within 16px under it');}
 result.push('R586: 屋外で、上の地名の札より上の細い帯に、屋根や木の切れはしが見えない PASS');
 // R588: the battle waves ran straight through the enemy, so BUG KING was hard to pick out on its purple stripes. A soft patch of the ground colour now lies behind the enemy.
 {assert(/ctx\.stroke\(\);\}ctx\.globalAlpha=1;battleHalo\(b,def\);const calm=/.test(html),'the patch is drawn after the waves and before the enemy');
  const m=html.match(/function battleHalo\(b,def\)\{const ep=enemyPlace\(b,def\.boss\?260:190\),cx=(\d+),cy=ep\.bot-ep\.h\*\.5,rx=def\.boss\?(\d+):(\d+),ry=ep\.h\*\.5\+(\d+);/);
  assert(m,'the patch is centred on the enemy (enemyPlace)');assert(Number(m[1])===270,'the patch has the enemy x (270)');
  assert(Number(m[3])>=190/2+40&&Number(m[2])>=275/2+40,'the patch is wider than the enemy');
  const core=Number((html.match(/const HALO_CORE=(\.?\d+)[,;]/)||[])[1]);assert(core>=.6&&core<1,'the patch hides most of the waves but not all ('+core+')');
  assert(/const gr=ctx\.createRadialGradient\(0,0,rx\*HALO_SOLID,0,0,rx\),c=def\.color\[0\];gr\.addColorStop\(0,c\);gr\.addColorStop\(1,c\+'00'\)/.test(html),'the patch is solid in the middle and fades out to the edge in the ground colour');
  const solid=Number((html.match(/HALO_SOLID=(\.?\d+);/)||[])[1]);assert(solid>0&&solid<.8,'the solid middle is part of the patch ('+solid+')');
  const grounds=[];for(const f of fs.readdirSync(path.join(root,'data')).filter(f=>f.endsWith('.js')))for(const c of fs.readFileSync(path.join(root,'data',f),'utf8').matchAll(/\bcolor:\['([^']*)'/g))grounds.push(c[1]);
  assert(grounds.length>=5,'enemy ground colours were found ('+grounds.length+')');for(const c of grounds)assert(/^#[0-9a-f]{6}$/i.test(c),'the ground colour is #rrggbb so +00 makes it see-through: '+c);}
 result.push('R588: 戦闘で敵の後ろに地の色のぼかしが敷かれ、波の線が敵にかからない PASS');
 // R591: on the title the genre box (遊びながら…) sat over the left house's roof (mobile-01). The houses stand lower on the title only, and the box sits closer to the line above it.
 {const drop=Number((html.match(/const TITLE_HOUSE_DROP=(\d+);/)||[])[1]);assert(drop>=20&&drop<=40,'R591: the title houses stand 20 to 40px lower ('+drop+')');
  const body=(html.match(/function drawTitle\(\)\{[^\n]*/)||[''])[0];
  /* R815: the card screens now stand the houses on the horizon above the card (foot 216), so the card's own place is checked in the R815 block */assert(/sprite\('buildings',0,trees\?105:170,trees\?585\+TITLE_HOUSE_DROP:216,/.test(body)&&/sprite\('buildings',1,trees\?425:380,trees\?588\+TITLE_HOUSE_DROP:216,/.test(body),'R591: only the title (trees) moves the houses down by TITLE_HOUSE_DROP');
  const mt=Number((html.match(/#title-genre\{display:table;margin:(-?\d+)px auto 0;/)||[])[1]);assert(mt<=-8&&mt>=-16,'R591: the genre box pulls up 8 to 16px into the margin above ('+mt+')');}
 result.push('R591: タイトルの説明の箱が家の屋根に重ならない PASS');
 // R776: at a 26px drop the left house's antenna touched the genre box's bottom edge (mobile-01); the houses now stand at least 34px lower so the antenna tip keeps clear of the box.
 {const drop=Number((html.match(/const TITLE_HOUSE_DROP=(\d+);/)||[])[1]);assert(drop>=34&&drop<=40,'R776: the title houses stand 34 to 40px lower ('+drop+')');}
 result.push('R776: タイトルの左の家のアンテナが説明の箱に届かない PASS');
// R801: behind the title trees only the store's flat roof and AC unit showed, as a floating gray scrap (mobile-01); the title now draws the store only when the trees are off (the chapter card).
{const body=(html.match(/function drawTitle\(\)\{[\s\S]*?\n/)||[''])[0];assert(/\*\/if\(!trees\)sprite\('buildings',1,/.test(body),'R801: the title skips the store sprite while the trees are drawn');assert(/sprite\('buildings',0,trees\?105:170,/.test(body)&&!/if\(!trees\)sprite\('buildings',0,/.test(body),'R801: the left house still stands behind the title trees');}
result.push('R801: タイトルの木の間に店の屋根の切れ端が出ない PASS');
 // R592: the rank 86 plate stood level with ミオ's head and still read as hers; a tail under the plate now points down at num1 itself.
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon,mio=m.objects.find(x=>x.id==='neon_mio'),o=m.objects.find(x=>x.id==='neon_num1');
  for(const step of [0,1]){if(step){r.g.debugWarp('neon',o.x+2,o.y+1.6);r.tick(16);}r.canvasCalls.length=0;r.tick(16);
   const calls=r.canvasCalls,at=calls.findLastIndex(c=>c[0]==='strokeText'&&c[1]===NUM(r,o));assert(at>=0,'R592: num1 sign is drawn');const pl=calls.findLast((c,i)=>i<at&&c[0]==='plate');assert(pl,'R592: num1 plate found');
   const bottom=pl[2]+pl[4],tip=calls.findLast((c,i)=>i<at&&c[0]==='plateline'&&c[2]>bottom),base=calls.findLast((c,i)=>i<at&&c[0]==='platemove');
   assert(tip&&base,'R592: the plate has a tail');assert(Math.abs(base[2]-bottom)<=1,'R592: the tail hangs from the plate bottom (tail top '+base[2]+', plate bottom '+bottom+')');
   assert(Math.abs(tip[1]-o.x*48)<=1,'R592: the tail points at num1 (tip x '+tip[1]+', num1 x '+o.x*48+')');assert(tip[2]-bottom>=12,'R592: the tail is long enough to see ('+(tip[2]-bottom)+'px)');
   assert(tip[2]<=o.y*48-o.h*0.6,'R592: the tail tip stays above num1 face (tip y '+tip[2]+', foot '+o.y*48+')');assert(mio.x*48-tip[1]>=90,'R592: the tail is far from ミオ');}}
 result.push('R592: 「ランク 86位」の札のしっぽが、その人を指す PASS');
 // R291: the quiz answer box opened over a battle let the big HP digits show through its text; the modal box has no see-through background.
 {const bg=(html.match(/\.modal>\.panel\{[^}]*background:(#[0-9a-f]+)/)||[])[1];assert(bg&&(bg.length===4||bg.length===7),'R291: the modal box background is opaque: '+bg);}
 result.push('R291: 答え合わせの箱の後ろの字が透けない PASS');
 // R293: in the ネオン arrival view, num1's 「じゅんい 86」 sign stays over its person instead of sliding in from the left edge.
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(3));const o=r.g.GAME_DATA.maps.neon.objects.find(x=>x.id==='neon_num1');r.tick(16);r.canvasCalls.length=0;r.tick(16);
  const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)).at(-1);assert(txt,'R293: num1 sign is drawn in the arrival view');assert(Math.abs(txt[2]-o.x*48)<1,'R293: num1 sign sits over its person (sign x '+txt[2]+', person x '+o.x*48+')');}
 result.push('R293: ネオンの着いた所で「ランク 86い」の札が人の上にある PASS');
 // R294: talking to ミオ, her name tag and num1's 「じゅんい 86」 sign no longer touch end to end; they sit at different heights.
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon,mio=m.objects.find(x=>x.id==='neon_mio'),o=m.objects.find(x=>x.id==='neon_num1');
  r.g.debugWarp('neon',mio.x,mio.y+1.1);r.g.debugFace(3);r.tick(16);r.canvasCalls.length=0;r.tick(16);
  // both plates are about 34 tall; baselines 38 or more apart leave a visible gap (4px or more) between them.
  const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)).at(-1),name=r.canvasCalls.filter(c=>c[0]==='fillText'&&c[1]===mio.label).at(-1);
  assert(txt&&name,'R294: num1 sign and ミオ name tag are both drawn');assert(name[3]<=txt[3]-38,'R294: ミオ tag sits above the rank 86 sign (tag text y '+name[3]+', sign text y '+txt[3]+')');}
 result.push('R294: ミオの名札と「ランク 86い」の札が重ならない PASS');
 // R604: after R603 raised ミオ 12px, her name tag plate came level with the foot of the street lamp at (12.4,18.6). It must keep 8px or more clear of every lamp pixel (alpha over 40), so the tag never touches or reads as the lamp's.
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon,mio=m.objects.find(x=>x.id==='neon_mio');
  r.g.debugWarp('neon',mio.x,mio.y+1.1);r.g.debugFace(3);r.tick(16);r.canvasCalls.length=0;r.tick(16);
  const name=r.canvasCalls.findIndex(c=>c[0]==='fillText'&&c[1]===mio.label);assert(name>0,'R604: ミオ name tag is drawn');const tag=r.canvasCalls.slice(0,name).filter(c=>c[0]==='tag').at(-1);assert(tag,'R604: ミオ name tag plate is drawn');
  const [,tx,ty,tw,th]=tag,lamps=r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).endsWith('props_r1_c1.png'));
  /* R807: the crossing lamps moved up onto the sidewalk (17.85), so none sits beside her tag any more; every lamp on screen is checked instead of only the nearby ones */
  assert(lamps.length,'R604: a street lamp is drawn on the screen with ミオ');
  for(const l of lamps){const file=root+'/'+l[1],b=fs.readFileSync(file),pw=b.readUInt32BE(16),ph=b.readUInt32BE(20),{data}=pngPixels(file);let near=Infinity;
   for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){if(data[(y*pw+x)*4+3]<=40)continue;const sx=l[2]+(x+.5)*l[4]/pw,sy=l[3]+(y+.5)*l[5]/ph,dx=Math.max(tx-sx,0,sx-tx-tw),dy=Math.max(ty-sy,0,sy-ty-th);near=Math.min(near,Math.hypot(dx,dy));}
   assert(near>=8,'R604: ミオ tag stays 8px or more clear of the lamp at '+l[2]+','+l[3]+' (nearest lamp pixel '+near.toFixed(1)+'px)');}}
 result.push('R604: ミオの名札が街灯から8px以上はなれている PASS');
 // R748: talking to a numbered person, its 「かずの ひと」 name tag covered the stone foot of the lamp at (12.4,18.6). Every number person's tag keeps 8px or more clear of every lamp pixel (alpha over 40).
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon;
  for(const o of m.objects.filter(x=>x.kind==='numberperson')){r.g.debugWarp('neon',o.x,o.y+1.1);r.g.debugFace(3);r.tick(16);r.canvasCalls.length=0;r.tick(16);
   const name=r.canvasCalls.findIndex(c=>c[0]==='fillText'&&c[1]===o.label);assert(name>0,'R748: '+o.id+' name tag is drawn');const tag=r.canvasCalls.slice(0,name).filter(c=>c[0]==='tag').at(-1);assert(tag,'R748: '+o.id+' name tag plate is drawn');
   /* R807: the crossing lamps moved up to 17.85 and no longer sit beside num1's tag; every lamp on screen is checked */
   const [,tx,ty,tw,th]=tag,lamps=r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).endsWith('props_r1_c1.png'));
   if(o.id==='neon_num1')assert(lamps.length,'R748: a street lamp is drawn on the screen with num1, so the check looks at it');
   for(const l of lamps){const file=root+'/'+l[1],b=fs.readFileSync(file),pw=b.readUInt32BE(16),ph=b.readUInt32BE(20),{data}=pngPixels(file);let near=Infinity;
    for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){if(data[(y*pw+x)*4+3]<=40)continue;const sx=l[2]+(x+.5)*l[4]/pw,sy=l[3]+(y+.5)*l[5]/ph,dx=Math.max(tx-sx,0,sx-tx-tw),dy=Math.max(ty-sy,0,sy-ty-th);near=Math.min(near,Math.hypot(dx,dy));}
    assert(near>=8,'R748: '+o.id+' tag stays 8px or more clear of the lamp at '+l[2]+','+l[3]+' (nearest lamp pixel '+near.toFixed(1)+'px)');}}}
 result.push('R748: かずの人の名札が街灯から8px以上はなれている PASS');
 // R503: the rank 86 plate reached ミオ's side and read as her sign; ミオ now stands so the plate ends 10px or more clear of her picture box.
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon,mio=m.objects.find(x=>x.id==='neon_mio'),o=m.objects.find(x=>x.id==='neon_num1');
  r.tick(16);r.canvasCalls.length=0;r.tick(16);
  const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===NUM(r,o)).at(-1);assert(txt,'R503: num1 sign is drawn in the arrival view');
  const plate=r.canvasCalls.filter(c=>c[0]==='plate'&&Math.abs(c[2]-(txt[3]-25))<1&&c[1]<=txt[2]&&c[1]+c[3]>=txt[2]).at(-1);assert(plate,'R503: num1 plate found');
  assert(mio.x*48-mio.w/2-(plate[1]+plate[3])>=10,'R503: the plate ends clear of ミオ (plate right '+(plate[1]+plate[3])+', ミオ left '+(mio.x*48-mio.w/2)+')');
  const tile=m.tiles[Math.floor(mio.y)][Math.floor(mio.x)];assert.equal(tile,'+','R503: ミオ still stands on the sidewalk');}
 result.push('R503: 「ランク 86い」の札がミオから離れている PASS');
 // R504: the scooter rider of the title kept crossing the street behind the chapter card and was cut in half by its edge; only the title draws him now.
 {const r=await runtime();r.tick();assert.equal(r.g.screen,'title');const ride=()=>{r.imageLog.length=0;r.tick(16);return r.imageLog.some(u=>String(u).includes('assets/hero_ride/'));};
  assert(ride(),'R504: the title still shows the rider');
  r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  r.g.debugWarp('town',8,27);r.g.debugEvent([{chapterClear:true}]);assert.equal(r.g.screen,'ending');
  assert(!ride(),'R504: no rider behind the chapter card');assert(r.imageLog.some(u=>String(u).includes('assets/buildings/')),'R504: the card screen still draws its street (the houses behind it; R570 leaves out the trees)');assert(!r.imageLog.some(u=>String(u).includes('assets/props/')),'R570: no tree or lamp slices beside the chapter card');}
 result.push('R504: 章の札の後ろをスクーターの主人公が通らない PASS');
 // R505: on a phone the ミナモ welcome board stood about 12 tiles above the town's spawn and its board was under the place box and goal line;
 // it now stands near the park sign so the whole board shows below them (on a 390x844 phone the HUD bottom is about 8.8 tiles above the hero's feet; the old board top was about 11.3 tiles up).
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,f=id=>m.objects.find(o=>o.id===id),s=f('minamo_sign'),ps=f('minamo_parksign'),bin=f('minamo_bin');
  const file=path.join(root,'assets','props','props_r'+Math.floor(s.frame/4)+'_c'+s.frame%4+'.png'),hd=fs.readFileSync(file),w=hd.readUInt32BE(16),h=hd.readUInt32BE(20),{data}=pngPixels(file),k=Math.min(s.w/w,(s.h||1e9)/h);
  let top=0;while(top<h&&![...Array(w).keys()].some(x=>data[(top*w+x)*4+3]>128))top++;
  const rise=m.spawn[1]-(s.y-(h-top)*k/48);assert(rise<=8.8,'R505: the ミナモ board top is '+rise.toFixed(2)+' tiles above the spawn (at most 8.8)');
  assert(Math.abs(s.x-m.spawn[0])<=4,'R505: the board stands near the spawn column');
  assert((s.x-ps.x)*48-(s.w+ps.w)*.75/2>=12,'R505: the ミナモ board keeps clear of the park sign');
  assert(Math.abs(bin.x-s.x)*48>=(bin.w+s.w*.75)/2||bin.y<=s.y-(h-top)*k/48,'R505: the bin does not stand on the board posts');}
 result.push('R505: ミナモに着いた時、ミナモの看板が上の札に隠れない PASS');
 // R539: at 12.4,22.6 the bin's feet were about 8.8 tiles above the spawn, so on arrival it stood right after the arrow at the end of the goal line and read as part of it.
 // It now stands in the park between the bench and the park board's left post, low enough to show whole under the HUD, on the grass and clear of both.
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,f=id=>m.objects.find(o=>o.id===id),bin=f('minamo_bin'),b=f('minamo_bench'),ps=f('minamo_parksign'),d=f('minamo_dog');
  const binTop=bin.y-63/48;assert(m.spawn[1]-binTop<=7.6,'R539: the whole bin (63px tall) shows under the goal line on arrival (top '+(m.spawn[1]-binTop).toFixed(2)+' tiles above the spawn; the old place was 10.8)');
  assert(m.tiles[Math.floor(bin.y)][Math.floor(bin.x)]==='.','R539: the bin stands on the park grass');
  assert((bin.x-b.x)*48-(bin.w+b.w)/2>=0||(bin.y-b.y)*48>=40,'R539: the bin keeps off the bench');
  assert((ps.x*48-ps.w*.22)-(bin.x*48+bin.w/2)>=16,'R539: the bin keeps 16px from the park board left post (its blocking band starts at .22)');
  assert(Math.ceil(bin.y)*48-bin.y*48>=12,'R539: the bin feet keep off the sidewalk row');
  assert(Math.abs(bin.x-d.x)*48>=(bin.w+d.w)/2,'R539: the bin does not stand on the dog');}
 result.push('R539: ミナモに着いた時、ゴミ箱が上の目標の帯の端に付いて見えない PASS');
 // R540: at 10,22.6 the park tree's feet were 8.8 tiles above the spawn, so on arrival only its trunk foot showed as a thin strip right under the goal line.
 // It moved north to 21.3, so on a phone its foot is behind the place box. No tree in view of the spawn may stand with its feet in that band again.
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,[sx,sy]=m.spawn;
  for(const t of m.objects.filter(o=>o.id.startsWith('minamo_tree')&&Math.abs(o.x-sx)*48<270+o.w/2)){const d=sy-t.y;
   assert(!(d>8&&d<9.9),'R540: '+t.id+' feet are not just under the goal line on arrival ('+d.toFixed(2)+' tiles above the spawn)');}
  const t=m.objects.find(o=>o.id==='minamo_tree5');assert.equal(t.y,21.3,'R540: the park tree moved north');
  assert.equal(m.tiles[Math.floor(t.y)][Math.floor(t.x)],'.','R540: the park tree stands on the grass');
  assert((t.y-Math.floor(t.y))*48>=12,'R540: the park tree feet keep off the sidewalk row');}
 result.push('R540: ミナモに着いた時、公園の木の根元が上の目標の帯のすぐ下にのぞかない PASS');
 // R548: at size 130 the park tree's crown (137px tall) still peeked out above the place box on arrival. Row 20 is sidewalk and the park board is south of it,
 // so it keeps its feet at 21.3 and is smaller: its top must be at least 25px lower than before, and it keeps the same frame and place.
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,ids=m.objects.filter(o=>o.id.startsWith('minamo_tree')).map(o=>o.id).sort();
  assert.equal(JSON.stringify(ids),JSON.stringify(Array.from({length:9},(_,i)=>'minamo_tree'+i).sort()),'R548: the minamo trees keep their ids '+JSON.stringify(ids));
  const t=m.objects.find(o=>o.id==='minamo_tree5');assert.equal(t.x,10);assert.equal(t.y,21.3);assert.equal(t.frame,1);
  assert(137-t.h>=25,'R548: the park tree crown starts at least 25px lower than at 130 ('+t.h+'px tall)');
  assert(t.h>=100,'R548: the park tree is still a tree, not a bush ('+t.h+'px)');
  for(const o of m.objects.filter(o=>o.id.startsWith('minamo_tree')&&o.id!=='minamo_tree5'))assert.equal(o.w,130,'R548: '+o.id+' keeps its size');}
 result.push('R548: ミナモに着いた時、公園の木の頭が上の札の上にのぞかない PASS');
 // R544: the east lamp at 16.4,22.6 stood at the right screen edge on arrival, its head squeezed between the menu button and the edge.
 // No lamp may stand cut by a side edge of the arrival view (about 270px each side of the spawn, 561px above it on a phone).
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,[sx,sy]=m.spawn,lights=m.objects.filter(o=>o.id.startsWith('minamo_light'));
  for(const l of lights){const dx=Math.abs(l.x-sx)*48,above=(sy-l.y)*48,w=l.w||48;
   assert(Number.isFinite(dx)&&Number.isFinite(above),'R544: '+l.id+' has a place');
   const cut=dx>270-w/2&&dx<270+w/2,inView=above<561&&above>-400;
   assert(!(cut&&inView),'R544: '+l.id+' is not cut by the side edge on arrival (dx '+Math.round(dx)+'px, '+Math.round(above)+'px above the spawn)');}
  const l=lights.find(o=>o.x===16.4);assert(l&&l.y===17.6,'R544: the east lamp stands at the cross street');
  assert.equal(m.tiles[Math.floor(l.y)][Math.floor(l.x)],'+','R544: the east lamp stands on the sidewalk');}
 result.push('R544: ミナモに着いた時、右の街灯がメニューのボタンと画面の端の間にはさまれない PASS');
 // R545: at feet y 34.6 the park grandpa stood across the bottom edge of the town's arrival view, so only his head and chest showed.
 // The arrival view ends about 34.26 tiles down (camera from the HUD line 184px), so his whole body (65px) stands at least 8px over it, on grass beside the pond.
 {const m=(await runtime()).g.GAME_DATA.maps.town,gp=m.objects.find(o=>o.id==='grandpa'),bottom=m.spawn[1]*48-184-(960-184-130)*.55+960;
  assert(gp.y*48<=bottom-8,'R545: grandpa\'s feet show over the bottom edge on arrival ('+Math.round(bottom-gp.y*48)+'px)');
  for(const dx of [-.4,0,.4])assert.equal(m.tiles[Math.floor(gp.y)][Math.floor(gp.x+dx)],'.','R545: grandpa stands on grass');}
 result.push('R545: 1しょうの始めに、公園のおじいさんが画面の下の縁で切れない PASS');
 // R506: the こうえん board's full bottom band and the moved ミナモ board left only about 18px (x 11) between them, so walking north into the park from the road met a wall.
 {const r=await runtime();r.tick();r.g.debugWarp('minamo',10.9,27.5);r.tick(16);let open=0;
  for(let x=8.5;x<=11.2;x+=.1){let ok=true;for(let y=27.2;y>=24.8;y-=.1)if(r.g.debugBlocked(x*48,y*48)){ok=false;break;}if(ok)open++;}
  assert(open>=15,'R506: at least 1.5 tiles stay open to walk north between the park and ミナモ boards ('+(open/10).toFixed(1)+')');
  const ps=r.g.GAME_DATA.maps.minamo.objects.find(o=>o.id==='minamo_parksign');assert(r.g.debugBlocked(ps.x*48-ps.w*.23,ps.y*48-4),'R506: the park board left post still blocks');}
 result.push('R506: ミナモの公園の看板とミナモの看板の間を、北へ歩いて通れる PASS');
 // R522: the ミナモ board's right post stood on the sidewalk (x 13) while its left post was on the grass, so the board straddled the edge.
 {const m=(await runtime()).g.GAME_DATA.maps.minamo,s=m.objects.find(o=>o.id==='minamo_sign');
  const file=path.join(root,'assets','props','props_r'+Math.floor(s.frame/4)+'_c'+s.frame%4+'.png'),hd=fs.readFileSync(file),w=hd.readUInt32BE(16),h=hd.readUInt32BE(20),{data}=pngPixels(file),k=Math.min(s.w/w,(s.h||1e9)/h);
  // the post bodies only (above the grass tuft at the foot, which may reach the curb): from 60 to 27 rows above the bottom of the art
  let lo=w,hi=-1;for(let y=h-60;y<h-26;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>128){lo=Math.min(lo,x);hi=Math.max(hi,x);}
  const left=(s.x*48+(lo-w/2)*k)/48,right=(s.x*48+(hi+1-w/2)*k)/48,row=Math.floor(s.y-.01);
  for(const x of [left,right-.001])assert.equal(m.tiles[row][Math.floor(x)],'.','R522: the ミナモ board post at x '+x.toFixed(2)+' stands on the grass');}
 {const r=await runtime();r.tick();r.g.debugWarp('minamo',10.9,27.5);r.tick(16);const sx=r.g.GAME_DATA.maps.minamo.spawn[0];
  for(let y=27.2;y>=24.8;y-=.1)assert(!r.g.debugBlocked(sx*48,y*48),'R522: walking straight north from the ミナモ spawn column (x '+sx+') passes the moved board (blocked at y '+y.toFixed(1)+')');}
 result.push('R522: ミナモの看板の柱が、2本とも芝の上に立つ PASS');
 // R524: the wood between the posts of props 11 is about half the picture (not the 60% R256 assumed), so the 24px 「ミナモ」 ran onto both posts of the 136px board.
 // The board cannot grow there (spawn column on the west, sidewalk on the east), so that board sets its words closer and centres them by their ink.
 {const maps=(await runtime()).g.GAME_DATA.maps;
  assert(/track=o\.signTrack\|\|0;/.test(html)&&/letterSpacing=track\+'px';const m=ctx\.measureText\(text\);tx\+=\(m\.actualBoundingBoxLeft-m\.actualBoundingBoxRight\)\/2\|\|0;/.test(html),'R524: a board sign can set its words closer, centred by their ink');
  assert(/ctx\.letterSpacing='0px'/.test(html),'R524: the spacing is put back after the board words');
  const file=path.join(root,'assets','props','props_r2_c3.png'),hd=fs.readFileSync(file),w=hd.readUInt32BE(16),h=hd.readUInt32BE(20),{data}=pngPixels(file),y=Math.floor(h*.516);
  const dark=x=>{const i=(y*w+x)*4;return data[i+3]>128&&(data[i]+data[i+1]+data[i+2])/3<60;};let l=w>>1,r=w>>1;while(l>0&&!dark(l))l--;while(r<w-1&&!dark(r))r++;const wood=r-l-1;
  assert(wood>90&&wood<140,'R524: the wood between the posts is found ('+wood+' of '+w+')');
  for(const [map,id] of [['town','sign'],['minamo','minamo_sign']]){const o=maps[map].objects.find(x=>x.id===id),k=Math.min(o.w/w,Math.round(o.w*1.05)/h),n=[...o.sign].length,track=o.signTrack||0,need=n*24+(n-1)*track;
   assert(track<=0&&track>=-4,'R524: the '+id+' letters keep their gaps ('+track+')');
   assert(wood*k>=need+2,'R524: the '+id+' word 「'+o.sign+'」 fits on the wood between the posts ('+(wood*k).toFixed(1)+'px wood, '+need+'px words)');}
  assert(!maps.town.objects.find(x=>x.id==='parksign').signTrack&&!maps.minamo.objects.find(x=>x.id==='minamo_parksign').signTrack,'R524: the park boards keep their usual spacing');}
 result.push('R524: ミナモの看板の字が、柱の間の板に収まる PASS');
 // R295: at the town spawn the sandbox kid's feet touched the top edge of the talk button (mobile-09, mobile-25); they keep a gap above it now.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();
  const town=r.g.GAME_DATA.maps.town;r.g.debugWarp('town',town.spawn[0],town.spawn[1]);r.tick(16);r.tick(16);const c=r.g.camera,kid=town.objects.find(o=>o.id==='kid'),clip=town.objects.find(o=>o.id==='hairclip');
  const x1=c.x+540-22,y0=c.y+960-24-80,x0=x1-142,kx=kid.x*48,ky=kid.y*48;
  assert(kx+24>x0&&kx-24<x1,'R295: the kid stands in the talk button column at the spawn (the case this check is for)');
  assert(ky<=y0-12,'R295: the kid keeps 12px above the talk button (feet '+ky+', button top '+y0+')');
  assert(Math.hypot(kid.x-clip.x,kid.y-clip.y)>=1.6,'R295: the kid stays 1.6 tiles from the hairclip');}
 result.push('R295: 砂場の子の足が「はなす」ボタンの上の縁に触れない PASS');
 // R697: the sandbox kid stood on the sandbox's top rim (mobile-25); the feet are on the sand, below the rim (8px and its 2px dark line).
 {const town=(await runtime()).g.GAME_DATA.maps.town,kid=town.objects.find(o=>o.id==='kid'),ky=kid.y*48,tx=Math.floor(kid.x),ty=Math.floor(kid.y);
  assert.equal(town.tiles[ty][tx],':','R697: the kid stands on a sand tile');let top=ty;while(town.tiles[top-1]?.[tx]===':')top--;
  assert(ky>=top*48+10+12,'R697: the kid feet are clear below the sandbox top rim (feet '+ky+', rim bottom '+(top*48+10)+')');}
 result.push('R697: 町の公園の砂場の子が、砂場の枠ではなく砂の上に立つ PASS');
 // R296: the indoor exits showed a bare ↓ plate (mobile-18/19/21/22) while the tower's said 「↓ そとへ」; every exit without stairs now says そとへ, and the plate fits in its room.
 {const r=await runtime();const maps=r.g.GAME_DATA.maps;let n=0;
  for(const [id,m] of Object.entries(maps)){if(m.outside)continue;for(const p of m.portals){if(m.objects.some(o=>o.id==='stairs'&&Math.abs(o.x-p.x)<=1&&Math.abs(o.y-p.y)<=1.5))continue;n++;
   assert(p.sign==='そとへ',id+': the exit plate says そとへ');const l=p.x*48-26,w=[...p.sign].length*24+58;assert(l>=0&&l+w<=m.w*48,id+': the そとへ plate fits in the room ('+l+'..'+(l+w)+')');}}
  assert(n>=8,'R296: the shops, houses, halls and the tower exit are checked ('+n+')');
  r.tick();assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();const st=maps.store;r.g.debugWarp('store',st.spawn[0],st.spawn[1]);r.tick(16);r.canvasCalls.length=0;r.tick(16);
  assert(r.canvasCalls.some(c=>(c[0]==='fillText'||c[0]==='strokeText')&&c[1]===A('そとへ')),'R296: the store exit plate draws 外へ in おとな mode');
  // R343: こども mode keeps the kana そとへ on the same plate, with the ↓ left of the words and the plate inside the room.
  {const k=await runtime();k.tick();k.start();k.tick(1000);assert(k.g.debugStartChapter(1));while(k.g.dialogue)k.dialogue();const p=maps.store.portals[0];k.g.debugWarp('store',maps.store.spawn[0],maps.store.spawn[1]);k.tick(16);k.canvasCalls.length=0;k.tick(16);
   const words=k.canvasCalls.filter(c=>c[0]==='fillText'&&c[1]==='そとへ').at(-1),arrow=k.canvasCalls.filter(c=>c[0]==='fillText'&&c[1]==='↓').at(-1);assert(words&&arrow,'R343: こども mode draws ↓ そとへ');
   assert(!k.canvasCalls.some(c=>c[1]==='外へ'),'R343: こども mode draws no 外へ');const l=p.x*48-26;assert(arrow[2]+14<=words[2]-36&&words[2]+36<=l+[...'そとへ'].length*24+58,'R343: the ↓ and そとへ fit on one plate in こども mode');}}
 result.push('R296: 部屋の出口の札に「そとへ」と書いてある PASS');
 // R344: after R343 each mode draws only its own words on the floor and town signs (おとな 外へ・上へ・下へ・地図・公園, こども the kana), and every word, with its arrow, stays on its own plate or board.
 for(const mode of ['kids','adult']){const r=await runtime();r.tick();r.start(mode);r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();const maps=r.g.GAME_DATA.maps,kana=Object.keys(SIGN_ADULT),kanji=Object.values(SIGN_ADULT),own=mode==='adult'?kanji:kana,other=mode==='adult'?kana:kanji;
  const town=maps.town,park=town.objects.find(o=>o.id==='parksign'),guide=town.objects.find(o=>o.id==='sign');
  for(const [map,x,y,want] of [['store',...maps.store.spawn,['そとへ']],['tower1',5,9,['そとへ','うえへ']],['tower2',5,9,['うえへ','したへ']],['town',park.x,park.y+1.8,['こうえん']],['town',guide.x,guide.y+1.8,['ちず']]]){
   const at=map+' ('+mode+')';r.g.debugWarp(map,x,y);r.tick(16);while(r.g.dialogue)r.dialogue();r.canvasCalls.length=0;r.tick(16);
   const texts=r.canvasCalls.filter(c=>c[0]==='fillText'||c[0]==='strokeText');
   for(const w of want)assert(texts.some(c=>c[1]===(mode==='adult'?A(w):w)),at+': '+(mode==='adult'?A(w):w)+' is drawn');
   assert(!texts.some(c=>other.includes(c[1])),at+': no sign word of the other mode is drawn ('+texts.filter(c=>other.includes(c[1])).map(c=>c[1])+')');
   const plates=r.canvasCalls.filter(c=>c[0]==='exitplate');
   for(const c of texts.filter(c=>own.includes(c[1])||c[1]==='↑'||c[1]==='↓')){const half=c[1].length===1?12:signHalfOf(c[1]);
    if(map==='town'&&c[1]===(mode==='adult'?A(want[0]):want[0])){
     const img=r.canvasCalls.filter(d=>d[0]==='drawImage'&&String(d[1]).endsWith('props_r2_c3.png')&&Math.abs(d[2]+d[4]/2-c[2])<4).at(-1);assert(img,at+': the board under '+c[1]+' is drawn');
     const [,,ix,iy,iw,ih]=img;assert(Math.abs(c[2]-(ix+iw/2))<=2&&half*2+5<=iw*.6,at+': '+c[1]+' sits in the middle, between the posts (R256: word and 5px within 60% of the board)');assert(c[3]-22>=iy+ih*96/248&&c[3]+4<=iy+ih*166/248,at+': '+c[1]+' stays on the panel');continue;}
    if(map==='town')continue;
    assert(plates.some(p=>p[1]<=c[2]-half&&p[1]+p[3]>=c[2]+half&&p[2]<=c[3]-22&&p[2]+p[4]>=c[3]+4),at+': '+c[1]+' at '+c[2]+','+c[3]+' sits wholly on a plate');}
   if(map!=='town'){assert(plates.length>=want.length,at+': each sign has its plate');const mw=maps[map].w*48;
    for(const p of plates)assert(p[1]>=0&&p[1]+p[3]<=mw,at+': the plate '+p[1]+'..'+(p[1]+p[3])+' stays inside the floor');
    for(let i=0;i<plates.length;i++)for(let j=i+1;j<plates.length;j++){const a=plates[i],b=plates[j];assert(a[1]+a[3]<=b[1]||b[1]+b[3]<=a[1]||a[2]+a[4]<=b[2]||b[2]+b[4]<=a[2],at+': two sign plates do not overlap');}}}}
 result.push('R344: おとなとこどもの両方で、店・塔1F・塔2F・町の札の字がその札や板に収まる PASS');
 // R345: おとな mode draws the ネオン number signs 「じゅんい 86」「じゅんい 99」 as 「順位 86」「順位 99」; こども keeps the kana, and いいね・フォロワー stay as they are.
 for(const mode of ['adult','kids']){const r=await runtime();r.tick();if(mode==='kids'){r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();}
  assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();assert.equal(r.g.state.mode,mode,'R345: runs in '+mode+' mode');
  for(const [id,adult] of [['neon_num1','ランク 86位'],['neon_num2','いいね 3204'],['neon_num4','ランク 99位']]){const o=r.g.GAME_DATA.maps.neon.objects.find(x=>x.id===id),want=mode==='adult'?adult:o.sign;
   r.g.debugWarp('neon',o.x,o.y+1.6);r.tick(16);r.canvasCalls.length=0;r.tick(16);const drawn=r.canvasCalls.filter(c=>c[0]==='strokeText'&&/^(ランク|順位|じゅんい|いいね|フォロワー) /.test(c[1])).map(c=>c[1]);
   assert(drawn.includes(want),'R345: '+mode+' draws '+want+' over '+id+' (drawn: '+drawn.join(' / ')+')');assert(!drawn.some(t=>mode==='adult'?/^(じゅんい |ランク [0-9]+い$)/.test(t):/^(順位 |ランク [0-9]+位$)/.test(t)),'R345: '+mode+' does not draw the other mode\'s rank word ('+drawn.join(' / ')+')');
   const txt=r.canvasCalls.filter(c=>c[0]==='strokeText'&&c[1]===want).at(-1),half=[...want].reduce((a,c)=>a+(/[0-9, ]/.test(c)?14:24),0)/2,pl=r.canvasCalls.filter(c=>c[0]==='plate').find(c=>c[1]<=txt[2]-half&&c[1]+c[3]>=txt[2]+half);
   assert(pl,'R345: the dark plate covers '+want+' in '+mode+' mode');}}
 result.push('R345: ネオンのかずの人の札が、おとなでは「ランク 86位」、こどもでは「ランク 86い」になる PASS');
 // R346: on a phone the right-hand number people showed 「いいね 320」 and 「順」 cut by the screen edge; walking along their rows in both modes,
 // every number sign drawn sits whole on screen with its plate, a sign is skipped only while its person stands at the very edge, and each sign is drawn from somewhere on the street.
 for(const mode of ['adult','kids']){const r=await runtime();r.tick();if(mode==='kids'){r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();}
  assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon;
  for(const id of ['neon_num2','neon_num4']){const o=m.objects.find(x=>x.id===id),want=mode==='adult'?o.sign.replace(/^(ランク [0-9]+)い$/,'$1位'):o.sign,half=[...want].reduce((a,c)=>a+(/[0-9, ]/.test(c)?14:24),0)/2;let seen=0,hidden=0;
   for(let hx=8;hx<=28;hx+=0.5){r.g.debugWarp('neon',hx,o.y+1.6);r.tick(16);r.canvasCalls.length=0;r.tick(16);const camX=Math.max(0,Math.min(m.w*48-540,hx*48-270)),calls=r.canvasCalls,at=calls.findLastIndex(c=>c[0]==='strokeText'&&c[1]===want);
    const ox=o.x*48;if(ox+24<camX||ox-24>camX+540)continue;
    if(at<0){hidden++;assert(ox<camX+2||ox>camX+538,'R346: '+mode+' '+want+' is only skipped while '+id+' stands at the screen edge (person x '+ox+', screen '+camX+'..'+(camX+540)+')');continue;}
    seen++;const t=calls[at];assert(t[2]-half>=camX&&t[2]+half<=camX+540,'R346: '+mode+' '+want+' sits whole on screen from x '+hx+' (text '+(t[2]-half)+'..'+(t[2]+half)+', screen '+camX+'..'+(camX+540)+')');
    assert(Math.abs(t[2]-ox)<=half,'R346: '+want+' still sits over '+id);const pl=calls.findLast((c,i)=>i<at&&c[0]==='plate');assert(pl&&pl[1]<=t[2]-half&&pl[1]+pl[3]>=t[2]+half&&pl[1]>=camX&&pl[1]+pl[3]<=camX+540,'R346: the plate of '+want+' covers it and stays on screen from x '+hx);}
   assert(seen>0,'R346: '+mode+' '+want+' is drawn from the street');assert(hidden>0,'R346: '+mode+' walking past '+id+' reaches the edge where its sign is skipped');}}
 result.push('R346: ネオンの右端のかずの人の札が、画面の端で切れて見えない PASS');
 // R306: the field HUD read 「Lv13 HP204 100%」 while the battle panel and the status menu say 「Lv 13」「HP 204」「100％」; the HUD now uses the same spacing and ％.
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();const town=r.g.GAME_DATA.maps.town;r.g.debugWarp('town',town.spawn[0],town.spawn[1]);r.tick(16);r.tick(16);
  const main=r.els.get('st-main').textContent,batt=r.els.get('st-batt').textContent;
  assert(/^Lv \d+　HP \d+$/.test(main),'R306/R464: HUD shows 「Lv n　HP n」 with the full-width space of the status screen ('+main+')');assert(/`Lv \$\{g\.level\}　HP \$\{g\.hero\.hp\}/.test(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5/index.html'),'utf8')),'R464: the status screen splits Lv and HP with the same full-width space');assert(/^\d+％$/.test(batt),'R306: HUD battery uses ％ ('+batt+')');}
 result.push('R306: 町の上の帯の Lv・HP・電池の書き方が戦闘やメニューとそろう PASS');
 // R312: after the tower the town hint pointed to the menu's challenge in hiragana in adult mode too; adult mode reads it in kanji now.
 {const r=await runtime();r.tick();const D=r.g.GAME_DATA,s=r.g.state;s.chapter=4;s.bosses=[...s.bosses,D.chapters[4].boss];s.flags.towerEnded=true;assert.equal(r.g.questStep,'ended');
  s.mode='adult';assert.equal(r.g.quest,'メニューのチャレンジで遊ぼう','R312: adult hint ('+r.g.quest+')');
  s.mode='kids';assert.equal(r.g.quest,'メニューの チャレンジで あそぼう','R312: kids hint ('+r.g.quest+')');
  const ad=D.chapters[4].quests.ended.adult;assert(ad.includes('チャレンジ')&&[...ad].length<=18,'R312: the adult line names the challenge and stays short');}
 result.push('R312: 塔の後の町の案内が、おとなモードでは漢字まじりになる PASS');
 // R313: the tutorial goal and the tutorial battle line quoted the kanji command 「呼び出す」 and then went on in hiragana in adult mode; adult mode reads them in kanji now.
 {const r=await runtime();r.tick();const D=r.g.GAME_DATA;for(const [id,ch] of Object.entries(D.chapters)){const q=ch.quests.tutorial;assert.equal(q.text,'「{yobidasu}」で ナオスライムを よぶ',id+' kids: '+q.text);assert.equal(q.adult,'「{yobidasu}」でナオスライムを呼ぶ',id+' adult: '+q.adult);}
  r.g.state.mode='adult';assert.equal(r.g.questStep,'tutorial');assert.equal(r.g.quest,'「呼び出す」でナオスライムを呼ぶ','R313: adult hint ('+r.g.quest+')');
  r.g.state.mode='kids';assert(r.g.quest.endsWith('」で ナオスライムを よぶ'),'R313: kids hint ('+r.g.quest+')');
  const w=[...'「呼び出す」でナオスライムを呼ぶ'].reduce((s,c)=>s+(c===' '?8:28),0);assert(w<=480,'R313: the adult hint fits the compact HUD ('+w+')');
  for(const mode of ['adult','kids']){const t=await runtime();t.tick();t.start(mode);const log=t.g.battle.log;assert(log.includes(mode==='adult'?'「呼び出す」で\nナオスライムを呼ぼう。':'「よびだす」で\nナオスライムを よぼう。'),'R313: '+mode+' tutorial battle line ('+log+')');}}
 result.push('R313: チュートリアルの案内と戦闘の文が、おとなモードでは漢字まじりになる PASS');
 // R316: the town goal 「まちの ノイズを しずめよう」 stayed in hiragana in adult mode; each chapter's zako goal reads in kanji there now, and kids mode keeps it.
 {const r=await runtime();r.tick();const D=r.g.GAME_DATA,want={1:['まちの','ヒダマリの'],2:['ミナモの','ミナモの'],3:['ネオンの','ネオンの'],4:['とうの','塔の']};
  for(const [id,ch] of Object.entries(D.chapters)){const q=ch.quests.zako,[k,a]=want[id];assert.equal(q.text,k+' ノイズを しずめよう {n}/{goal}',id+' kids: '+q.text);assert.equal(q.adult,a+'ノイズを静めよう {n} / {goal}',id+' adult: '+q.adult);
   const w=[...a+'ノイズを静めよう 3 / 3 ↑'].reduce((s,c)=>s+(c===' '?8:/[0-9\/]/.test(c)?16:28),0);assert(w<=480,'R316: '+id+' adult goal fits the HUD ('+w+')');}
  r.g.state.flags.tutorial=true;r.g.state.mode='adult';assert.equal(r.g.questStep,'zako');assert(r.g.quest.startsWith('ヒダマリのノイズを静めよう 0 / 3'),'R316/R444: adult goal ('+r.g.quest+')');
  r.g.state.mode='kids';assert(r.g.quest.startsWith('まちの ノイズを しずめよう 0/3'),'R316: kids goal ('+r.g.quest+')');}
 result.push('R316: 町の上の「ノイズを しずめよう」の案内が、おとなモードでは「ヒダマリのノイズを静めよう」になる PASS');
 // R444: chapter 1 alone said 「町のノイズを静めよう」 under the place label ヒダマリ, while chapters 2-4 name their place (ミナモ・ネオン・塔).
 // Adult mode names ヒダマリ too. Kids keep 「まちの ノイズを しずめよう」: 「ヒダマリの ノイズを しずめよう 0/3」 is 20 letters, over R117's 19.
 {const r=await runtime();const C=r.g.GAME_DATA.chapters,map={1:'ヒダマリ',2:'ミナモ',3:'ネオン',4:'塔'};
  for(const n of [1,2,3,4]){const a=C[n].quests.zako.adult;assert(a.startsWith(map[n]+'のノイズを静めよう'),'R444: chapter '+n+' adult goal names its place: '+a);assert([...a.replace('{n} / {goal}','0 / 3')].length<=19,'R444: adult goal stays short: '+a);}}
 result.push('R444: 1章のノイズの目標が、おとなモードでは「ヒダマリのノイズを静めよう」と町の名前を言う PASS');
 // R515: the adult noise goal read 「ヒダマリのノイズを静めよう 0/3」 with no gaps around the slash, unlike 「実績 7 / 12」 and 「問題 1 / 3」; adult now spaces it, kids keep 0/3.
 {const r=await runtime();const C=r.g.GAME_DATA.chapters;for(const n of [1,2,3,4]){const q=C[n].quests.zako;assert(q.adult.endsWith(' {n} / {goal}'),'R515: adult goal spaces the slash: '+q.adult);assert(q.text.endsWith(' {n}/{goal}'),'R515: kids goal keeps 0/3: '+q.text);}}
 result.push('R515: おとなモードのノイズの目標の数を「0 / 3」と斜線の前後を空けて、実績やおさらいの書き方にそろえる PASS');
 result.push('R516: こどもモードのおさらいの見出しを「おさらい　1 / 3」と斜線の前後を空けて、ふくろうの「もんだい 1 / 3」にそろえる PASS');
 result.push('R517: 呼び出した仲間の絵は名前の札の下から12px空けて始まり、札に付いて見えない PASS');
 {const w=+(html.match(/#ending-links\{display:grid;grid-auto-flow:column;grid-auto-columns:minmax\(0,1fr\);gap:\d+px;width:(\d+)px/)||[])[1],t=+(html.match(/#ending-card:has\(#ending-links:not\(:empty\)\) #ending-title\{width:(\d+)px/)||[])[1];
  assert(w&&t===w,'R518: the main ending button is as wide as the row of share/anime buttons under it ('+t+' vs '+w+')');assert(w<=540-72-6-44,'R518: the row fits inside the ending card ('+w+')');for(const label of ['アニメを見る','アニメを みる','シェアする'])assert((w-10)/2>=[...label].reduce((s,c)=>s+(c===' '?8:24),0)+(+(html.match(/#ending-links button\{margin-top:0;min-height:54px;padding:4px (\d+)px/)||[])[1])*2+4,'R518: '+label+' fits its half of the row');}
 result.push('R518: 章の札とおしまいの札で、金色の「次へ」「次の章へ」を下の「シェアする」「アニメを見る」の段と同じ幅にする PASS');
 // R317: chapter 1's later goals (交番・コンビニ・でんきや・テレビの王様・バス停) stayed in hiragana in adult mode; they read in kanji there now, and kids mode keeps them.
 {const r=await runtime();r.tick();const q=r.g.GAME_DATA.chapters[1].quests,want={key:['こうばんで カギを もらおう','交番でカギをもらおう'],battery:['コンビニで バッテリーを かおう','コンビニでバッテリーを買おう'],recruit:['でんきやの おくを しらべよう','電気屋の奥を調べよう'],boss:['テレビの おうさまに あいに いこう','テレビの王様に会いに行こう'],cleared:['バスていから ミナモちょうへ いこう','バス停からミナモちょうへ行こう']};
  for(const [k,[kid,adult]] of Object.entries(want)){assert.equal(q[k].text,kid,'R317 kids '+k);assert.equal(q[k].adult,adult,'R317 adult '+k);const w=[...adult+' ↑'].reduce((s,c)=>s+(c===' '?8:28),0);assert(w<=480,'R317: '+k+' adult goal fits the HUD ('+w+')');}
  const f=r.g.state.flags;f.tutorial=true;f.zakoWins=3;r.g.state.mode='adult';assert.equal(r.g.questStep,'key');assert(r.g.quest.startsWith('交番でカギをもらおう'),'R317: adult key goal ('+r.g.quest+')');
  r.g.state.mode='kids';assert(r.g.quest.startsWith('こうばんで カギを もらおう'),'R317: kids key goal ('+r.g.quest+')');}
 result.push('R317: 1章の交番・コンビニ・でんきや・王様・バス停の案内が、おとなモードでは漢字まじりになる PASS');
 // R318: chapters 2 to 4 kept their later goals (図書館・検索の機械・公園の壁・スタジアム・塔) in hiragana in adult mode; they read in kanji there now, and kids mode keeps them.
 {const r=await runtime();r.tick();const C=r.g.GAME_DATA.chapters,want={2:{cleared:['まちに こえが もどった','町に声が戻った'],key:['としょかんの おじいちゃんへ','図書館のおじいちゃんへ'],battery:['としょかんの おじいちゃんへ','図書館のおじいちゃんへ'],recruit:['けんさくの きかいを しらべよう','検索の機械を調べよう'],boss:['こうえんの おおきな かべへ','公園の大きな壁へ']},
   3:{cleared:['まちが すこし おだやかに なった','町が少し穏やかになった'],key:['スタジアムの ヒカクマオウへ','スタジアムのヒカクマオウへ'],boss:['スタジアムの ヒカクマオウへ','スタジアムのヒカクマオウへ']},
   4:{cleared:['とうの なかが しずかに なった','塔の中が静かになった'],boss:['とうの いちばん うえを めざそう','塔の一番上を目指そう'],key:['うえの かいへ すすもう','上の階へ進もう'],recruit:['うえの かいへ すすもう','上の階へ進もう']}};
  for(const [n,qs] of Object.entries(want))for(const [k,[kid,adult]] of Object.entries(qs)){const q=C[n].quests[k];assert.equal(q.text,kid,'R318 kids '+n+' '+k);assert.equal(q.adult,adult,'R318 adult '+n+' '+k);const w=[...adult+' ↑'].reduce((s,c)=>s+(c===' '?8:28),0);assert(w<=480,'R318: '+n+' '+k+' adult goal fits the HUD ('+w+')');}
  for(const ch of Object.values(C))for(const [k,q] of Object.entries(ch.quests))assert(q.adult,'R318: every goal has an adult text ('+k+')');}
 result.push('R318: 2章から4章の図書館・検索・公園・スタジアム・塔の案内が、おとなモードでは漢字まじりになる PASS');
 // R319: the menu title and its talk/save and pause buttons stayed in hiragana in adult mode; they read in kanji there now, and kids mode keeps them.
 {const r=await runtime();r.tick();r.start('adult');r.tick(3000);r.g.debugWin();r.tick(2000);r.dialogue();r.tick(300);const ai=r.g.state.aiName;
  const labels=()=>[...r.els.get('modal-buttons').children].map(b=>b.textContent);
  r.click('menu-btn');assert.equal(r.els.get('modal-title').textContent,'メニュー','R866: adult menu title matches the メニュー button');assert(/id="menu-btn">メニュー</.test(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','v5','index.html'),'utf8')),'R866: menu button');assert(labels().includes(ai+'に話す・セーブ')&&labels().includes('一休み'),'R319: adult menu buttons '+labels().join('/'));
  r.button('一休み');assert(r.g.paused,'R319: 一休み pauses');r.click('resume-btn');
  r.g.state.mode='kids';r.click('menu-btn');assert.equal(r.els.get('modal-title').textContent,'メニュー','R866: kids menu title matches the メニュー button');assert(labels().includes(ai+'に はなす・セーブ')&&labels().includes('ひとやすみ'),'R319: kids menu buttons '+labels().join('/'));}
 result.push('R319: メニューの「話す・セーブ」「一休み」が、おとなモードでは漢字まじりになる。R866: 題は両モードとも「メニュー」 PASS');
 // R321: every menu's back button read 「もどる」 under kanji in adult mode; it reads 「戻る」 there now, and kids mode keeps 「もどる」.
 {const r=await runtime();r.tick();r.start('adult');r.tick(3000);r.g.debugWin();r.tick(2000);r.dialogue();r.tick(300);
  const labels=()=>[...r.els.get('modal-buttons').children].map(b=>b.textContent);
  for(const sub of ['ステータス','きずな','ことばノート','召喚獣','武器','アイテム']){r.click('menu-btn');r.button(sub);assert(labels().includes('戻る')&&!labels().includes('もどる'),'R321: adult '+sub+' back '+labels().join('/'));r.key('Escape');}
  r.click('menu-btn');assert(labels().includes('戻る'),'R321: adult menu back');r.key('Escape');
  r.g.state.mode='kids';for(const sub of ['ステータス','きずな','ことばノート']){r.click('menu-btn');r.button(sub);assert(labels().includes('もどる')&&!labels().includes('戻る'),'R321: kids '+sub+' back '+labels().join('/'));r.key('Escape');}
  const src=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(!/text:'もどる'|textContent='もどる'/.test(src),'R321: no menu back button is fixed to hiragana');}
 result.push('R321: メニューの「もどる」が、おとなモードでは「戻る」になる PASS');
 // R322: the cheats and challenge start button read 「はじめる」 in adult mode; it reads 「始める」 there now, and kids keep 「はじめる」.
 {const r=await runtime();r.tick();r.g.debugStartChapter(1);assert.equal(r.g.state.mode,'adult');r.g.state.bosses.push('bugking');r.g.state.flags.gameMade=true;
  const labels=()=>[...r.els.get('modal-buttons').children].map(b=>b.textContent);
  r.g.debugStartChallenge(1);assert(labels().includes('始める')&&!labels().includes('はじめる'),'R322: adult start '+labels().join('/'));r.key('Escape');
  r.g.state.mode='kids';r.RYW.setMode('kids');r.g.debugStartChallenge(1);assert(labels().includes('はじめる')&&!labels().includes('始める'),'R322: kids start '+labels().join('/'));r.key('Escape');
  const src=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(!/text:'はじめる',action:(begin|\(\)=>\{closeModal\(\);next)/.test(src),'R322: no start button is fixed to hiragana');}
 result.push('R322: デバッグモードとチャレンジの「はじめる」が、おとなモードでは「始める」になる PASS');
 // R323: the test shop's buy and restore buttons read in hiragana in adult mode; they read 「［デバッグモードを開く］」「持っているか確かめる」 there now, and kids keep the hiragana.
 {const r=await runtime({search:'&shop=test'});r.tick();r.g.debugStartChapter(1);assert.equal(r.g.state.mode,'adult');
  const labels=()=>[...r.els.get('modal-buttons').children].map(b=>b.textContent);
  r.g.debugOpenCheats();assert(labels().includes('［デバッグモードを開く］')&&labels().includes('持っているか確かめる')&&!labels().some(t=>/ひらく|たしかめる/.test(t)),'R323: adult shop '+labels().join('/'));r.key('Escape');
  r.g.state.mode='kids';r.RYW.setMode('kids');r.g.debugOpenCheats();assert(labels().includes('［デバッグモードを ひらく］')&&labels().includes('もっているか たしかめる'),'R323: kids shop '+labels().join('/'));r.key('Escape');}
 result.push('R323: デバッグモードの「ひらく」「たしかめる」が、おとなモードでは漢字になる PASS');
 // R308: the boss fight's corner read 「0 コンボ」 while the record reads 「最高コンボ48」; the word now comes first there too.
 {const src=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');assert(/'コンボ ' \+ r\.combo/.test(src)&&!/r\.combo \+ ' コンボ'/.test(src),'R308: the combo count follows the word');}
 // R307: in a boss fight the speech panel sat 8px under the word card (about 6px on a phone) and the two read as one box; the gap is 12px now, like R250.
 {const src=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');const m=src.match(/var WORD_CARD_GAP = (\d+);\s*function wordCardH\(S\) \{[^\n]*\}/);assert(m,'R307: wordCardH uses the named gap');
  const gap=Number(m[1]);assert(gap>=12,'R307: the gap under the word card is 12px or more ('+gap+')');
  const f=new Function('WORD_CARD_GAP',m[0].replace(/^var WORD_CARD_GAP = \d+;/,'')+'\nreturn wordCardH;')(gap);
  assert.equal(f({wordEl:{hidden:false,offsetHeight:90},wordCards:[1]}),90+gap,'R307: card height plus the gap');assert.equal(f({wordEl:{hidden:true,offsetHeight:90},wordCards:[1]}),0,'R307: no card, no offset');
}
 result.push('R307: ボス戦で、ことばのカードとセリフの帯の間が12pxある PASS');
 // R377: in chapter 4 a vending machine beaten back in ヒダマリ raised 「塔のノイズを静めよう 1/3」; only a win on the chapter's own maps counts now.
 {const r=await runtime();r.tick();r.g.debugStartChapter(4);const flags=r.g.state.flags;flags.tutorial=true;r.g.state.battery=100;flags.zakoWins=0;
  r.g.debugWarp('town',19,21.6);r.tick(50);assert.equal(r.g.map,'town');r.g.debugStartBattle('vending','r377-town');r.tick(300);r.g.debugWin();r.tick(2000);while(r.g.dialogue)r.dialogue();
  assert.equal(flags.zakoWins,0,'R377: a win in ヒダマリ does not count in chapter 4');
  r.g.debugWarp('tower2',5,10);r.tick(50);assert.equal(r.g.map,'tower2');r.g.debugStartBattle('crow2','r377-tower');r.tick(300);r.g.debugWin();r.tick(2000);while(r.g.dialogue)r.dialogue();
  assert.equal(flags.zakoWins,1,'R377: a win on a tower floor counts in chapter 4');}
 result.push('R377: 4章でヒダマリの敵に勝っても「塔のノイズを静めよう」の数が増えず、塔の中の勝ちだけが数に入る PASS');
 // R378: on tower 2F and 3F the goal line had no arrow at all; it now points through the light pads (up to the noises or the rooftop gate).
 {const r=await runtime();r.tick();r.g.debugStartChapter(4);const st=r.g.state,flags=st.flags;flags.tutorial=true;st.battery=100;flags.zakoWins=0;st.summons=st.summons.filter(s=>s!=='kotoba');
  r.g.debugWarp('tower2',5,11.5);r.tick(50);assert.equal(r.g.questStep,'zako');assert(/[←→↑↓]$/.test(r.g.quest),'R378: 2F with noises points at them: '+r.g.quest);
  for(const e of r.g.GAME_DATA.maps.tower2.enemies)st.defeated[e.id]=1e12;
  r.g.debugWarp('tower2',5,11.5);r.tick(50);assert(r.g.quest.endsWith('↑'),'R378: 2F cleared points up to the 3F pad: '+r.g.quest);
  r.g.debugWarp('tower2',3,8);r.tick(50);assert(r.g.quest.endsWith('→'),'R378: the up pad is on the right (x 8.4): '+r.g.quest);
  for(const e of r.g.GAME_DATA.maps.tower3.enemies)st.defeated[e.id]=1e12;
  r.g.debugWarp('tower2',3,8);r.tick(50);assert(r.g.quest.endsWith('←')||r.g.quest.endsWith('↑'),'R378: with 2F and 3F quiet, the arrow leads down to 1F: '+r.g.quest);
  st.summons.push('kotoba');r.g.debugWarp('tower3',5,11.5);r.tick(50);assert.equal(r.g.questStep,'boss');assert(r.g.quest.endsWith('↑'),'R378: 3F boss goal points up to the rooftop pad: '+r.g.quest);
  r.g.debugWarp('tower_roof',5,10);r.tick(50);assert(r.g.quest.endsWith('↑'),'R378: on the roof it points at the gate: '+r.g.quest);
  st.bosses.push('jibun');r.g.debugWarp('tower_roof',3.4,5.4);r.tick(50);assert(r.g.quest.endsWith('→'),'R378: after ジブン it points at ゼロの もん (x 7.4): '+r.g.quest);
  r.g.debugStartChapter(1);r.tick(50);r.g.state.flags.tutorial=true;r.g.debugWarp('town',22,12);r.tick(16);assert(r.g.quest.length>0);}
 result.push('R378: 塔の2階と3階でも、目標の矢印がひかりの床を通って敵や屋上の門を指す PASS');
 // R379: back outside in ネオン during 「塔の一番上を目指そう」 the goal line had no arrow (no door enters the roof itself); it now points at くもの もん (x 15, y 4.6).
 {const r=await runtime();r.tick();r.g.debugStartChapter(4);const st=r.g.state;st.flags.tutorial=true;st.flags.neonCleared=true;st.battery=100;if(!st.summons.includes('kotoba'))st.summons.push('kotoba');
  r.g.debugWarp('tower1',5,10);r.tick(50);assert.equal(r.g.questStep,'boss');
  r.g.debugWarp('neon',8,9);r.tick(50);assert.equal(r.g.questStep,'boss');assert(r.g.quest.endsWith('→'),'R379: in ネオン the boss goal points right to くもの もん: '+r.g.quest);
  r.g.debugWarp('neon',15,8);r.tick(50);assert(r.g.quest.endsWith('↑'),'R379: below くもの もん it points up: '+r.g.quest);
  r.g.debugStartChapter(3);r.tick(50);r.g.state.flags.tutorial=true;r.g.debugWarp('neon',8,9);r.tick(50);assert.equal(r.g.questStep,'zako');assert(/[←→↑↓]$/.test(r.g.quest),'R379: 3章 in ネオン still points at a noise: '+r.g.quest);}
 result.push('R379: 4章でネオンに戻っても「塔の一番上を目指そう」の矢印がくものもんを指す PASS');
 // R384: after the 1章 boss, 「バス停からミナモちょうへ行こう」 had no arrow; it now points at the bus stop (town x 12, y 16), also from inside 電気屋. Other chapters' cleared lines stay without one.
 {const r=await runtime();r.tick();r.g.debugStartChapter(1);const st=r.g.state;st.flags.tutorial=true;if(!st.bosses.includes('bugking'))st.bosses.push('bugking');
  r.g.debugWarp('town',22,12);r.tick(50);assert.equal(r.g.questStep,'cleared');assert(r.g.quest.endsWith('←'),'R384: east of the stop it points left: '+r.g.quest);
  r.g.debugWarp('town',12,22);r.tick(50);assert(r.g.quest.endsWith('↑'),'R384: south of the stop it points up: '+r.g.quest);
  r.g.debugWarp('town',12,16.5);r.tick(50);assert(!/[←→↑↓]$/.test(r.g.quest),'R384: at the stop no arrow: '+r.g.quest);
  r.g.debugWarp('electric',5,8);r.tick(50);assert.equal(r.g.questStep,'cleared');assert(/[←→↑↓]$/.test(r.g.quest),'R384: inside 電気屋 it points to the way out: '+r.g.quest);
  r.g.debugStartChapter(2);r.tick(50);const s2=r.g.state;s2.flags.tutorial=true;const ch2=r.g.GAME_DATA.chapters[2];if(!s2.bosses.includes(ch2.boss))s2.bosses.push(ch2.boss);r.tick(16);
  if(r.g.questStep==='cleared')assert(!/[←→↑↓]$/.test(r.g.quest),'R384: 2章 cleared line keeps no arrow: '+r.g.quest);}
 result.push('R384: 1章のボスの後「バス停からミナモちょうへ行こう」の矢印がバス停を指す PASS');
 // R385: in 4章 back in ヒダマリ the goal 「塔のノイズを静めよう」 had no arrow (the tower is a bus and a train away); it now points at the town's bus stop (x 12, y 16), and in ミナモ at the station, not the bus stop.
 {const r=await runtime();r.tick();r.g.debugStartChapter(4);r.g.state.flags.tutorial=true;r.g.state.flags.zakoWins=0;
  r.g.debugWarp('town',22,12);r.tick(50);assert.equal(r.g.questStep,'zako');assert(r.g.quest.endsWith('←'),'R385: east of the stop in ヒダマリ it points left: '+r.g.quest);
  r.g.debugWarp('town',12,22);r.tick(50);assert(r.g.quest.endsWith('↑'),'R385: south of the stop it points up: '+r.g.quest);
  const st=r.g.GAME_DATA.maps.minamo.objects.find(o=>o.event==='trainStop'),bus=r.g.GAME_DATA.maps.minamo.objects.find(o=>o.event==='busStop');assert(st&&bus,'R385: ミナモ has a station and a bus stop');
  r.g.debugWarp('minamo',st.x,st.y+5);r.tick(50);assert(r.g.quest.endsWith('↑'),'R385: in ミナモ below the station it points up to it: '+r.g.quest);
  r.g.debugWarp('minamo',bus.x,bus.y);r.tick(50);assert(/[←→↑↓]$/.test(r.g.quest),'R385: at the ミナモ bus stop it still points on to the station: '+r.g.quest);
  r.g.debugStartChapter(1);r.g.state.flags.tutorial=true;r.g.debugWarp('town',22,12);r.tick(50);assert.equal(r.g.questStep,'zako');}
 result.push('R385: 4章でヒダマリに戻ると「塔のノイズを静めよう」の矢印がバス停を指す PASS');
 // R380: after a tap the browser hides the focus ring, so the tutorial's 「呼び出す」 button carries its own gold ring (class nudge) until the summon is used; no other button has it, and normal battles have none.
 {const r=await runtime();r.tick();r.start();const cmds=r.els.get('commands').children,on=()=>cmds.filter(b=>b.classes.has('nudge')).map(b=>b.dataset.cmd);
  assert.deepEqual(on(),['summon'],'R380: only 呼び出す is ringed in the tutorial: '+on());
  r.cmd('attack');assert.deepEqual(on(),['summon'],'R380: the ring stays after a wrong command');
  r.cmd('summon');r.button('ナオスライム');assert.deepEqual(on(),[],'R380: the ring goes once the summon is used');r.tick(2400);assert.deepEqual(on(),[],'R380: and stays off on the next turn');
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(/#commands button\.nudge:not\(:disabled\)\{outline:3px dashed #f5cf78/.test(html),'R380: the nudge ring is gold, dashed (the focus ring is solid) and off while the button is disabled');}
 // R562: the ring kept blinking behind the summon window and the talk box; while #modal or #dialogue (direct children of #stage) is open, the blink is off and the dashed ring is off (a keyboard focus ring stays).
 {const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),on=s=>['modal','dialogue'].map(id=>`#stage:has(>#${id}:not([hidden])) #commands button.nudge${s}`).join(',');assert(html.includes(on('')+'{animation:none}'),'R562: the nudge blink is off while a window or the talk box covers the battle');assert(html.includes(on(':not(:focus-visible)')+'{outline:none}'),'R562: the dashed ring is off then too, but a keyboard focus ring stays');const body=html.slice(html.indexOf('<main id="stage">'),html.indexOf('</main>'));let depth=0;const top=[];for(const m of body.slice(17).matchAll(/<(\/?)(section|div|button|main)\b([^>]*)>/g)){if(m[1])depth--;else{const id=/\bid="([^"]*)"/.exec(m[3]);if(depth===0&&id)top.push(id[1]);depth++;}}assert(top.includes('modal')&&top.includes('dialogue'),'R562: #modal and #dialogue are direct children of #stage, so the :has(>…) rule matches: '+top);}
 result.push('R380: チュートリアル戦の「呼び出す」に、使うまで金色の枠が付く PASS');
  // R563: a greyed command button keeps a solid plate (no opacity), so the battle background does not show through its words.
  {const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),m=/#commands button:disabled\{([^}]*)\}/.exec(html);assert(m&&/opacity:1\b/.test(m[1])&&/background:#[0-9a-f]{6}(;|$)/.test(m[1]),'R563: greyed command buttons keep an opaque plate: '+(m&&m[1]));}
  // R564: while a summon is on screen the enemy fades out (castHide), so it does not show through behind the summoned friend.
  {const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(/function castHide\(b\)\{if\(!b\|\|!b\.cast\)return 0;/.test(html)&&/hide=castHide\(b\),seen=\(1-\.6\*calm\)\*\(1-hide\)/.test(html)&&/ctx\.globalAlpha=seen;sprite\(def\.art/.test(html),'R564: the enemy fades out during a summon');}
 // R395: the ノーツ hint said 「流れてくる印に合わせよう」 but the boss screen shows no 印 near it; the marks run along the bottom line into the ring at its left end (shooter.js drawRhythm), so the hint says where to look.
 {const words=fs.readFileSync(path.join(root,'data','words.js'),'utf8'),m=words.match(/notes:\{[\s\S]*?one:'([^']*)'[\s\S]*?sora:'([^']*)'/);assert(m,'R395: notes entry');
  assert(/下/.test(m[1])&&/輪/.test(m[1])&&/押/.test(m[1]),'R395: adult hint names the bottom line, the ring and the press: '+m[1]);assert(/しるし/.test(m[2])&&/わ/.test(m[2])&&/おして/.test(m[2]),'R395: kids hint too: '+m[2]);
  assert([...m[2]].length<=30&&[...m[1]].length<=30,'R395: hints stay within 30 letters');
  const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');assert(/var nx = x \+ \(i - r\.phase\) \* 68/.test(sh)&&/ctx\.arc\(x, y, 17 \+ pulse/.test(sh),'R395: the marks still move left into the ring at the line\'s left end');}
 result.push('R395: ボス戦のノーツのひとことが「下の印が左の輪に来たら押そう」と、印の場所を言う PASS');
 // R424: the ノーツ hint never named the button; the only button on the boss screen is 「ビート」 (shooter.js rs-beat), and kids' 「おそう」 also reads as 襲う. Both hints now name ビート and the kids' verb is おして.
 {const words=fs.readFileSync(path.join(root,'data','words.js'),'utf8'),m=words.match(/notes:\{[\s\S]*?one:'([^']*)'[\s\S]*?sora:'([^']*)'/);
  assert(/「ビート」を押/.test(m[1]),'R424: adult hint names the ビート button: '+m[1]);assert(/ビートを おして/.test(m[2])&&!/おそう/.test(m[2]),'R424: kids hint names ビート and does not say おそう: '+m[2]);
  const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');assert(/class="rs-beat"[^>]*>ビート</.test(sh),'R424: the boss screen button is still labelled ビート');}
 result.push('R424: ボス戦のノーツのひとことが、押すボタン「ビート」を言う PASS');
 // R429: at 390px wide the adult ノーツ hint (20 letters) wrapped so the second line was only 「を押そう」; the other adult hints are 19 letters or fewer and stay on one line, so this one is kept within 19 too.
 {const words=fs.readFileSync(path.join(root,'data','words.js'),'utf8'),m=words.match(/notes:\{[\s\S]*?one:'([^']*)'/);
  assert([...m[1]].length<=19,'R429: adult ノーツ hint fits one line on a phone: '+m[1]);assert(/下/.test(m[1])&&/輪/.test(m[1])&&/「ビート」を押そう$/.test(m[1]),'R429: it still names the line, the ring and ビート: '+m[1]);}
 result.push('R429: ボス戦のノーツのひとことが、スマホ幅で1行に収まる PASS');
 // R433: the first boss hint (ビート) said 「ビートに合わせて押してみて」 without naming what to press. It now names the 「ビート」 button, keeps the meaning (曲の刻み) and stays within 19 letters like R429.
 {const words=fs.readFileSync(path.join(root,'data','words.js'),'utf8'),m=words.match(/beat:\{[\s\S]*?one:'([^']*)'[\s\S]*?sora:'([^']*)'/);
  assert([...m[1]].length<=19,'R433: adult ビート hint fits one line on a phone: '+m[1]);assert(/刻み/.test(m[1])&&/「ビート」を押そう$/.test(m[1]),'R433/R470: adult ビート hint says 刻み and names the button: '+m[1]);
  assert(/ビートを おして$/.test(m[2])&&!/おそう/.test(m[2]),'R433/R470: kids ビート hint names the button: '+m[2]);}
 result.push('R433: ボス戦のビートのひとことが、押すボタン「ビート」を言う PASS');
 // R470: the ビート hint said たたこう while the ノーツ hint in the same fight said 押そう for the same button. Both now use the same verb in each mode.
 {const words=fs.readFileSync(path.join(root,'data','words.js'),'utf8'),b=words.match(/beat:\{[\s\S]*?one:'([^']*)'[\s\S]*?sora:'([^']*)'/),n=words.match(/notes:\{[\s\S]*?one:'([^']*)'[\s\S]*?sora:'([^']*)'/);
  const verb=t=>(t.match(/(押そう|おして|たたこう|たたいて)$/)||[])[1];
  assert.equal(verb(b[1]),verb(n[1]),'R470: adult ビート and ノーツ hints use the same verb: '+b[1]+' / '+n[1]);
  assert.equal(verb(b[2]),verb(n[2]),'R470: kids ビート and ノーツ hints use the same verb: '+b[2]+' / '+n[2]);
  assert(!/たた/.test(b[1]+b[2]+n[1]+n[2]),'R470: no たたく for the ビート button');}
 result.push('R470: ボス戦のビートとノーツのひとことが、同じ「押す」で言う PASS');
 // R467: the first-battle card 「HP / 0になると倒れる」 sat under the enemy HP bar and started with a number, so it was unclear what HP is. It now says 残りの体力 first.
 {const words=fs.readFileSync(path.join(root,'data','words.js'),'utf8'),m=words.match(/hp:\{[\s\S]*?one:'([^']*)'[\s\S]*?sora:'([^']*)'/);
  assert(/^残りの体力。/.test(m[1])&&/0になると倒れる$/.test(m[1])&&[...m[1]].length<=19,'R467: adult HP hint says 残りの体力 first and fits one line: '+m[1]);
  assert(/^のこりの たいりょく。/.test(m[2])&&/たおれちゃう$/.test(m[2])&&[...m[2]].length<=30,'R467: kids HP hint says のこりの たいりょく first: '+m[2]);}
 result.push('R467: はじめての戦いの HP のひとことが、残りの体力のことだと分かる PASS');
 // R399: the battle commands 実行/作る/呼び出す gave no clue which one attacks. Until the first 実行, the encounter line says 「実行」で攻撃しよう; after it, the line is the old one.
 for(const mode of ['adult','kids']){const r=await runtime();r.tick();r.start(mode);const adult=mode==='adult',wide=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)<127?.5:1),0);
  r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const fresh=tag=>{r.g.debugStartBattle('popup',tag);r.tick(1500);while(r.g.dialogue)r.dialogue();r.tick(300);return r.els.get('battle-log').textContent;};
  const hint=adult?'「実行」で攻撃しよう。':'「じっこう」で こうげき しよう。';
  let l=fresh('r399a');assert(l.includes(adult?'が現れた！':'が あらわれた！')&&l.endsWith('\n'+hint),mode+' R399 first battle: '+l);
  assert(l.split('\n').length<=3,mode+' 3 rows: '+l);assert(wide(hint)<=16,mode+' the added row fits: '+hint);
  r.g.battle.enemy.hp=r.g.battle.enemy.displayHp=r.g.battle.enemy.maxHp=999;r.cmd('attack');r.tick(3000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  l=fresh('r399b');assert(l.includes(adult?'が現れた！':'が あらわれた！')&&!l.includes(hint),mode+' R399 after the first 実行 the hint is gone: '+l);}
 result.push('R399: 初めて「実行」を使うまで、戦いの出だしに「「実行」で攻撃しよう。」と出る PASS');
 // R431: the smoke card for CHAPTER 02 used chapter 3's closing words (雲の門から…); it now reads chapter 2's chapterClear copy from the data.
 {const m=html.match(/'chapter-card':\(\)=>\{[^\n]*?OG\(\)\?\.mount\('chapter-card'/);assert(m,'R431: chapter-card opener found');
  assert(m[0].includes("'CHAPTER 2 COMPLETE'")&&m[0].includes('GAME_DATA.events.minamoPark')&&!m[0].includes('雲の門')&&!m[0].includes('くもの もん'),'R431: the CHAPTER 2 card takes chapter 2 words: '+m[0]);}
 result.push('R431: 確認用の CHAPTER 2 の札が、2章の終わりの文を出す PASS');
 // R471: the chapter card's eyebrow wrote the number as 「02」 next to 「第3章」; every place now writes it without a leading 0.
 {assert(!/CHAPTER 0\d COMPLETE['`<]/.test(html),'R471: no CHAPTER 0N left in the page');assert(!/CHAPTER \$\{String\(g\.chapter\)\.padStart/.test(html),'R471: the chapter number is not padded');
  assert((html.match(/`CHAPTER \$\{g\.chapter\} COMPLETE`/g)||[]).length===2,'R471: both chapter cards write CHAPTER N COMPLETE');}
 result.push('R471: 章の終わりの札が「CHAPTER 2 COMPLETE」と0を付けずに章の番号を出す PASS');
 // R494: the tower2-floor smoke scene left chapter 4 behind, so later shots showed a Lv1 hero in ヒダマリ with the tower goal. It shoots the tower at Lv13 and the next scene puts chapter, level and HP back.
 {const r=await runtime();r.tick();r.start('adult');r.tick(32);const ch=r.g.chapter,lv=r.g.level,hp=r.g.hp.maxHp;
  const sc=n=>r.g.smokeScenes.find(s=>s.name===n);sc('tower2-floor').run();r.tick(32);
  assert.equal(r.g.map,'tower2','R494: the scene warps to tower2');assert.equal(r.g.chapter,4,'R494: tower shot is chapter 4');assert.equal(r.g.level,13,'R494: tower shot is Lv13');
  Promise.resolve(sc('summon-cast').run()).catch(()=>{});assert.equal(r.g.chapter,ch,'R494: chapter is back after the tower shot');assert.equal(r.g.level,lv,'R494: level is back');assert.equal(r.g.hp.maxHp,hp,'R494: max HP is back');}
 result.push('R494: 確かめ用の塔の場面が4章をあとの場面に持ち越さず、塔は Lv13 で写る PASS');
 // R1431: the summon-cast shot waited a fixed 850ms, so on desktop it was taken before the heal and HP 30 carried into the next shots; it now waits for the heal line and the HP roll.
 {const m=html.match(/\{name:'summon-cast',async run\(\)\{([\s\S]*?)\}\}/);assert(m,'R1431: summon-cast scene found');assert(!/await sleep\(850\)/.test(m[1]),'R1431: no fixed 850ms wait');assert(/呼んだ\|よんだ/.test(m[1])&&/g\.hero\.rolling/.test(m[1]),'R1431: waits for the heal line and the HP roll');}
 result.push('R1431: 呼び出しの撮影が回復の台詞を待ってから写す PASS');
 // R499: the light text of the see-through 話す/調べる and メニュー buttons needs its dark outline; the outline used to switch with no fade
 // while the colour faded .3s, so for that moment the label was pale and unoutlined. Into idle/behind the outline comes at once; back out メニュー waits for the fade (調べる/話す fades it with the colour, R513).
 {const rule=sel=>(html.match(new RegExp(sel.replace(/[.#]/g,m=>'\\'+m)+'\\{transition:([^}]*)\\}'))||[])[1]||'';
  for(const [base,lit] of [['#talk-btn','#talk-btn.idle,#talk-btn.behind'],['#menu-btn','#menu-btn.behind']]){
   if(base==='#menu-btn')assert(/text-shadow 0s \.3s/.test(rule(base)),base+' keeps its outline until the colour fade ends');
   assert(/text-shadow 0s(?! \.)/.test(rule(lit)),lit+' gets its outline at once');}}
 result.push('R499: 薄い地のボタンの字は、色が変わる間も縁取りが残る PASS');
 // R513: back out of idle/behind the 調べる/話す text turns dark; a dark outline kept to the end of the fade made it a dark blur, so the outline fades with the colour
 // (the base rule holds the same shadows with a clear colour, so the fade only changes how dark they are).
 {const m=html.match(/#talk-btn\{transition:([^;}]*);text-shadow:([^}]*)\}/);assert(m,'R513: #talk-btn has its own transition and clear outline');
  assert(/text-shadow \.3s(?=,|$)/.test(m[1])&&!/text-shadow 0s/.test(m[1]),'R513: the talk outline fades over .3s with the colour, with no wait');
  const sh=m[2].split(/,(?![^(]*\))/);assert(sh.length>=4&&sh.every(s=>/#173e3c00\s*$/.test(s.trim())),'R513: the base outline is the same dark outline made fully clear');}
 result.push('R513: 「調べる」「話す」が金色に戻る時、黒い縁取りは字の色と一緒に消える PASS');
 // R500: the boss-fight labels ライフ and 武器 sit in the same left column; they share one colour (gold) so they read as the same kind of label.
 {const sh=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8');const lc=(sh.match(/outlinedText\(ctx, life, 22, [^,]+, '(#[0-9a-f]{6})'\)/)||[])[1];const wc=(sh.match(/outlinedText\(ctx, wl, 22, [^,]+, '(#[0-9a-f]{6})'\)/)||[])[1];
  assert(lc&&wc,'R500: both label colours are found');assert.equal(lc,wc,'R500: ライフ and 武器 labels use the same colour');}
 result.push('R500: ボス戦の「ライフ」と「武器」の見出しが同じ金色 PASS');
 // R501: from the ch1 start the hero walked left a few px under the mother's foot box and slid through her; now the hero stops beside her and can still talk to her.
 {const r=await runtime();r.tick();r.g.debugStartChapter(1);r.tick(16);const m=r.g.GAME_DATA.maps.town,mo=m.objects.find(o=>o.id==='mother'),mx=mo.x*48,my=mo.y*48;
  const y0=r.g.position.y;assert(Math.abs(y0-my)<30,'R501: the ch1 start row is the mother row ('+y0+' vs '+my+')');
  r.key('ArrowLeft');r.tick(2500);r.key('ArrowLeft',true);r.tick(16);const p=r.g.position;
  assert(p.x>mx,'R501: the hero did not pass the mother ('+p.x+' vs '+mx+')');assert(p.x-mx>=34,'R501: the hero stops beside the mother, not on her ('+(p.x-mx)+')');
  assert(r.g.debugPersonBlocked(p.x-4,p.y),'R501: one more step left is refused');
  r.g.interact();r.tick(16);assert(r.g.dialogue,'R501: the hero can still talk to the mother from beside her');
  // A hero dropped on top of a person is never stuck: a step away is allowed.
  for(const k of ['ArrowRight','ArrowDown']){const q=await runtime();q.tick();q.g.debugStartChapter(1);q.g.debugWarp('town',mo.x+.1,mo.y+.2);q.tick(16);const a=q.g.position;assert(q.g.debugPersonBlocked(a.x-2,a.y-2),'R501: the warp put the hero inside the mother box');q.key(k);q.tick(300);q.key(k,true);const b=q.g.position;assert(b.x!==a.x||b.y!==a.y,'R501: a hero warped onto a person can walk away with '+k);}
  // Dogs and cats stay walk-past, as in ch1 (R193).
  const dogs=Object.values(r.g.GAME_DATA.maps).flatMap(mm=>mm.objects.filter(o=>/(^|_)(dog|cat)$/.test(o.id||'')));assert(dogs.length>=2,'R501: the dog list is found');}
 result.push('R501: 主人公が人の絵を通り抜けず、横で止まって話せる PASS');
 // R679: on the kick scooter (60 wide) the deck ran into the person at 36px (desktop-34), so riding outdoors stops 44px away; walking indoors keeps 36px.
 {const r=await runtime();r.tick();r.g.debugStartChapter(1);r.tick(16);const mo=r.g.GAME_DATA.maps.town.objects.find(o=>o.id==='mother'),mx=mo.x*48;
  assert(r.g.GAME_DATA.maps.town.outside,'R679: the town is outside, so the hero rides');
  r.key('ArrowLeft');r.tick(2500);r.key('ArrowLeft',true);r.tick(16);const p=r.g.position;
  assert(p.x-mx>=42,'R679: riding, the hero stops at least 42px from the mother ('+(p.x-mx)+')');assert(p.x-mx<=50,'R679: the hero still comes close ('+(p.x-mx)+')');
  r.g.interact();r.tick(16);assert(r.g.dialogue,'R679: the hero can still talk to the mother from the wider stop');
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(html.includes('const HERO_PERSON_GAP={x:36,ride:44,up:14,down:24};'),'R679: walking keeps 36px, riding 44px');}
 result.push('R679: キックボードの主人公は人から44px手前で止まり、絵が重ならない PASS');
 // R508: the last row of a long list sat 5px over the dashed line; the line is now drawn on the panel, 12px under the last whole row, and ▼ 続き and the buttons move down with it.
 {const fit=(html.match(/function fitModalCopy\(\)\{[^\n]*/)||[''])[0];
  assert(/const MODAL_GAP=12;function fitModalCopy/.test(html),'R508: a 12px gap under the last row');
  assert(/\.modal>\.panel\.more::after\{[^}]*top:var\(--cut,0\);border-top:3px dashed/.test(html),'R508: the dashed line belongs to the panel');
  assert(!/#modal-copy\.more\{border-bottom/.test(html),'R508: the list itself has no dashed border (its letters showed through the gaps)');
  assert(fit.includes("cp.style.height=cp.style.minHeight=n*lh+'px'"),'R508: the list shows whole rows only, with no border inside its height');
  assert(fit.includes('const cut=(cp.offsetTop||0)+(cp.offsetHeight||0)+MODAL_GAP')&&fit.includes("mm.style.top=(cut+6)+'px'"),'R508: ▼ 続き sits under the line');
  assert(fit.includes("cp.style.marginBottom=46+MODAL_GAP+'px'"),'R508: the buttons stay under ▼ 続き');}
 result.push('R508: 長い一覧の最後の行と点線の間をあけ、点線に字が透けないようにした PASS');
 // R542: the tower pad's 「↑ 上へ」「↓ 下へ」 plate (hit box top = sign y - 30, drawn plate top = sign y - 27) touched the cloud's lower edge; it keeps at least 6px below the pad's foot.
 {const m=html.match(/o\.kind==='tower'\?o\.foot\+(\d+):/);assert(m,'tower sign y found');assert(Number(m[1])-30>=8,'R542 the tower plate sits below the cloud, not on its edge');}
 result.push('R542: 塔の雲の床の「上へ」「下へ」の札を雲の下の縁から離した PASS');
 // R566: the bands above and below the stage on a tall phone are one flat average colour, not the edge rows stretched into vertical streaks.
 {const bd=(html.match(/function drawBackdrop\(\)\{[^\n]*/)||[''])[0],band=(html.match(/function backdropBand\([^\n]*/)||[''])[0];
  assert(bd.includes('backdropBand(0,0,top)')&&bd.includes('backdropBand(H-6,bot,bh-bot)'),'R566: both bands use the flat band');
  assert(!/bctx\.drawImage\(canvas,0,H-6,W,6,0,bot,bw,bh-bot\)/.test(bd),'R566: the bottom rows are no longer stretched down the band');
  assert(/getImageData\(0,y,bw,1\)/.test(band)&&/fillRect\(0,y,bw,h\)/.test(band),'R566: the band is filled with the average of the edge row');}
 result.push('R566: 縦長のスマホで画面の上下の帯を、端の行の平均の1色でうめた PASS');
 // R818: the band takes the most common colour of the edge row, not the average, so a purple floor with a grey road does not give a grey band.
 {const band=(html.match(/function backdropBand\([^\n]*/)||[''])[0];
  assert(/>>4/.test(band)&&/c\.n>best\.n/.test(band)&&/best\.r\/best\.n/.test(band),'R818: the band colour is the biggest colour group of the edge row');
  assert(!/r\/n\)\}/.test(band),'R818: the band is no longer the plain average');}
 result.push('R818: 画面の上下の帯の色を、端の行で一番多い色にした PASS');
 // R841: in a battle the band takes the battle's base colour, so the wave lines in the last rows do not turn it grey now and then.
 {const band=(html.match(/function backdropBand\([^\n]*/)||[''])[0],bc=(html.match(/function battleBandColor\(\)\{[^\n]*/)||[''])[0];
  assert(/bc=battleBandColor\(\);if\(bc\)\{bctx\.fillStyle=bc;bctx\.fillRect\(0,y,bw,h\);return;\}/.test(band),'R841: a battle band is filled with the battle colour first');
  assert(/g\.screen!=='battle'/.test(bc)&&/g\.battle\.cast\)return ''/.test(bc)&&/GAME_DATA\.enemies\[g\.battle\.type\]/.test(bc)&&/color\[0\]/.test(bc),'R841: the battle colour is the enemy base colour, only on the battle screen');
  assert(/rect\(0,0,W,H,def\.color\[0\]\)/.test(html),'R841: the battle screen is filled with the same base colour');}
 result.push('R841: 戦いの間、画面の下の帯が波の灰色に変わらず、戦いの地の色のままになる PASS');
 // R819: the tower floor's light line is a dim blue, not the bright #3c7bbf grid.
 {const m=html.match(/const TOWER_SEAM_LIGHT='#([0-9a-f]{6})'/);assert(m,'R819: tower seam colour found');
  const v=parseInt(m[1],16),lum=((v>>16)*299+((v>>8)&255)*587+(v&255)*114)/1000;assert(lum<70,'R819: the tower seam is dim, not a bright grid: '+lum);
  const gr=(html.match(/m\.tiles\?\.\[y\]\?\.\[x\]==='g'\)\{[^}]*\}/)||[''])[0];assert(gr&&gr.includes('TOWER_SEAM_LIGHT')&&!gr.includes('#3c7bbf'),'R819: the tower floor tile draws its line in the dim seam colour: '+gr);}
 result.push('R819: 塔の床の方眼の明るい線を、暗い青にした PASS');
 // R580: while a window is open, the backdrop (bands and side blur) gets the same dark cover as the stage, so the bands do not stay bright khaki.
 {const bd=(html.match(/function drawBackdrop\(\)\{[^\n]*/)||[''])[0],dim=(html.match(/const MODAL_DIM='(#[0-9a-f]{8})'/)||[])[1],css=(html.match(/\.modal\{[^}]*background:(#[0-9a-f]{8})/)||[])[1];
  assert(dim&&dim===css,'R580: the backdrop cover is the same colour as the window cover '+dim+' '+css);
  const i=bd.indexOf("if(!$('modal').hidden){bctx.fillStyle=MODAL_DIM;bctx.fillRect(0,0,bw,backdrop.height);}");
  assert(i>bd.lastIndexOf('backdropBand(H-6,bot,bh-bot)')&&i>bd.lastIndexOf('bctx.drawImage(canvas,0,0,bw,backdrop.height)'),'R580: the cover goes on after the bands and the side blur are drawn');}
 result.push('R580: 窓を開いている間、画面の上下の帯にも窓と同じ暗い色をかぶせた PASS');
 // R781: while a line is on screen, the band below the stage gets the same colour as the bottom of #stage::after, so no floor-coloured strip shows under the talk window.
 {const bd=(html.match(/function drawBackdrop\(\)\{[^\n]*/)||[''])[0],shade=(html.match(/const TALK_SHADE='(#[0-9a-f]{8})'/)||[])[1],css=(html.match(/#stage:has\(>#dialogue:not\(\[hidden\]\)\)::after\{[^}]*linear-gradient\([^,]+,(#[0-9a-f]{8}) 30%\)/)||[])[1];
  assert(shade&&shade===css,'R781: the band shade is the same colour as the bottom of the talk shade '+shade+' '+css);
  const i=bd.indexOf("bctx.fillStyle=TALK_SHADE;bctx.fillRect(0,bot,bw,bh-bot);}");
  assert(/if\(!\$\('dialogue'\)\.hidden\)\{const sy=bot-\(bot-top\)\*300\/H,gr=[^;]*;gr\.addColorStop\(0,'#10292d00'\);gr\.addColorStop\(\.3,TALK_SHADE\)/.test(bd),'R781: the stage copy in the backdrop gets the same 300px gradient as #stage::after');
  assert(i>bd.indexOf('backdropBand(H-6,bot,bh-bot)')&&bd.indexOf('backdropBand(H-6,bot,bh-bot)')>0,'R781: the talk shade goes on the band below the stage, after the band is drawn');
  assert(!/backdropBand\(0,0,top\);if\(!\$\('dialogue'\)/.test(bd),'R781: the band above the stage is left as it was');}
 result.push('R781: 会話の窓が出ている間、画面の下の帯にも会話のぼかしと同じ暗い色をかぶせた PASS');
 // R617: on a wide or square screen the side margins blur much more, so the tower's bright signs do not show as sharp tan boxes beside the stage.
 {const bd=(html.match(/function drawBackdrop\(\)\{[^\n]*/)||[''])[0],base=(html.match(/#backdrop\{[^}]*\}/)||[''])[0],wide=(html.match(/#backdrop\.wide\{([^}]*)\}/)||['',''])[1];
  const px=r=>+((r.match(/blur\((\d+)px\)/)||[0,0])[1]);
  assert(wide&&px(wide)>=px(base)*3&&px(base)>0,'R617: the wide-screen backdrop blur is at least 3 times the tall one: '+px(wide)+' vs '+px(base));
  assert(/brightness\(\.([0-4])\d*\)/.test(wide),'R617: the wide-screen margin is no brighter than .49');
  const e=bd.indexOf("bctx.drawImage(canvas,0,0,bw,backdrop.height);backdrop.classList.add('wide')"),t=bd.indexOf("backdrop.classList.remove('wide')");
  assert(e>0&&t>0&&t<bd.indexOf('}else{'),'R617: only the side-margin branch adds .wide, the tall-phone band branch removes it');}
 result.push('R617: 横長や正方形の画面の左右のぼかしを強め、塔の札が四角く浮かないようにした PASS');
 // R738: the tall-phone bands above and below the stage keep their own colour, so no darker seam shows under the title ground (mobile-15).
 {const base=(html.match(/#backdrop\{[^}]*\}/)||[''])[0];
  assert(base&&!/brightness/.test(base),'R738: the tall backdrop does not darken the bands: '+base);}
 // R805: the tall backdrop is not blurred (the blur faded to dark at the screen's sides), and the flat bands reach under the stage's edge so no stage copy shows below it.
 {const bd=(html.match(/function drawBackdrop\(\)\{[^\n]*/)||[''])[0],tall=(html.match(/#backdrop\.tall\{([^}]*)\}/)||['',''])[1];
  assert(/filter:none/.test(tall),'R805: the tall backdrop has no blur: '+tall);
  assert(bd.includes("backdrop.classList.remove('wide');backdrop.classList.add('tall')")&&bd.includes("backdrop.classList.add('wide');backdrop.classList.remove('tall')"),'R805: tall and wide classes switch together');
  assert(/top=Math\.min\(bh,Math\.max\(0,Math\.ceil\([^;]*\)\+1\)\)/.test(bd)&&/bot=Math\.max\(top,Math\.min\(bh,Math\.floor\([^;]*\)-1\)\)/.test(bd),'R805: the bands start one pixel inside the stage');}
 result.push('R738: 縦長の画面の上下の帯を暗くせず、地面との境目が出ないようにした PASS');
 // R1468: on an outdoor map the band below the stage continues the ground tiles of the stage's last row (roads do not stop at the stage's edge), through the 1.1 zoom, with the not-fixed town's tint.
 {const gb=(html.match(/function groundBand\([^\n]*/)||[''])[0],band=(html.match(/function backdropBand\([^\n]*/)||[''])[0],bd=(html.match(/function drawBackdrop\(\)\{[^\n]*/)||[''])[0];
  assert(gb&&/if\(groundBand\(sy,y,h\)\)return;/.test(band)&&band.indexOf('groundBand')>band.indexOf('battleBandColor()'),'R1468: the bottom band tries the ground first, after the battle colour');
  assert(/g\.screen!=='field'\|\|sy<=0\)return false/.test(gb)&&/!m\.outside/.test(gb),'R1468: only the band below the stage on an outdoor field');
  assert(/m\.tiles\[ty\]/.test(gb)&&!/getImageData|drawImage/.test(gb),'R1468: the band reads the map tiles, not the drawn pixels (R566)');
  assert(/\/1\.1\)/.test(gb)&&/#10204a55/.test(gb),'R1468: the columns go through the 1.1 zoom and get the noise tint');
  const road=(html.match(/const GROUND_BAND=\{[^}]*\}/)||[''])[0];assert(/'=':'#5e7275'/.test(road)&&/'\+':'#c5c8a6'/.test(road),'R1468: road and walk colours match ground()');
  assert(/BACKDROP_TALL_W=(\d+)/.test(html)&&+html.match(/BACKDROP_TALL_W=(\d+)/)[1]>=162&&/bw0=tall\?BACKDROP_TALL_W:54/.test(bd),'R1468: the tall backdrop is wide enough for sharp road edges');}
 result.push('R1468: 縦長のスマホで、外の地図の道と歩道が画面の下の帯に続くようにした PASS');
 // R1470: in a room the band below the stage continues the front wall (its colour and the upright lines every 96px), so the lines do not stop part way down the dark strip.
 {const rb=(html.match(/function roomBand\([^\n]*/)||[''])[0],band=(html.match(/function backdropBand\([^\n]*/)||[''])[0],rs=(html.match(/function roomSurround\([^\n]*\n[^\n]*/)||[''])[0];
  assert(rb&&/if\(groundBand\(sy,y,h\)\)return;if\(roomBand\(sy,y,h\)\)return;/.test(band),'R1470: the bottom band tries the room front wall after the ground');
  assert(/g\.screen!=='field'\|\|sy<=0\|\|!roomFill\)return false/.test(rb)&&/m\.outside/.test(rb),'R1470: only the band below the stage in a room');
  assert(/c\.front/.test(rb)&&/c\.frontLine/.test(rb)&&/Math\.floor\(x0\/96\)\*96/.test(rb)&&/x\+=96/.test(rb),'R1470: the band uses the front wall colour and the same 96px lines');
  assert(/Math\.floor\(x0\/96\)\*96;x<x0\+W;x\+=96\)rect\(x,mh\+8,2,below-8,c\.frontLine\)/.test(rs),'R1470: the stage front wall lines are still every 96px, 2px wide');
  assert(/\/1\.1\)/.test(rb)&&!/getImageData|drawImage/.test(rb),'R1470: the lines go through the 1.1 zoom and do not read pixels');}
 result.push('R1470: 縦長のスマホで、部屋の床の下の壁の縦の線が、画面の下の帯まで続くようにした PASS');
 // R567: the greyed 「続きから」 on the title keeps a solid plate (no 45% opacity), so the ground does not show through its faint words.
 {const m=/#title-actions button:disabled\{([^}]*)\}/.exec(html);assert(m&&/opacity:1\b/.test(m[1])&&/background:#[0-9a-f]{6}(;|$)/.test(m[1]),'R567: greyed title buttons keep an opaque plate: '+(m&&m[1]));
  assert(html.indexOf(m[0])>html.indexOf('button:disabled{opacity:.45'),'R567: the title rule comes after the generic see-through rule');}
 result.push('R567: タイトルの押せない「続きから」を透けない濃い地にした PASS');
 // R568: after a win a solid copy of the enemy's shape in the ground colour goes under the 40% enemy, so the wavy lines do not run across its body.
 {const src=html.match(/const calmBackings=\{\};function calmBacking\([^\n]*/);assert(src,'R568: calmBacking is found');
  const log=[],x={globalCompositeOperation:'source-over',fillStyle:'',drawImage(){log.push(['draw',x.globalCompositeOperation]);},fillRect(...a){log.push(['fill',x.globalCompositeOperation,x.fillStyle,...a]);}};
  const doc={createElement:()=>({getContext:()=>x})},frames={'enemies:3':{img:'IMG',w:40,h:60}};
  const cb=new Function('document','frameFor',src[0]+'\nreturn calmBacking;')(doc,(k,i)=>frames[k+':'+i]);
  const a=cb('enemies',3,'#2a4b5c');assert(a&&a.w===40&&a.h===60,'R568: the backing keeps the frame size, so sprite places it on the enemy');
  assert.deepEqual(log,[['draw','source-over'],['fill','source-in','#2a4b5c',0,0,40,60]],'R568: the shape is filled solid with the ground colour: '+JSON.stringify(log));
  assert(x.globalCompositeOperation==='source-over','R568: blend mode is put back');
  assert(cb('enemies',3,'#2a4b5c')===a&&log.length===2,'R568: the backing is made once and reused');assert(cb('enemies',9,'#000')===null,'R568: no frame, no backing');
  const d=html.match(/function drawBattle\(\)\{[^\n]*/)[0];
  assert(/back=calm>0&&hide<1\?calmBacking\(eArt,eFrame,def\.color\[0\],def\.flip\):null;if\(back\)\{ctx\.globalAlpha=1-hide;sprite\(eArt,eFrame,270,eY,eW,ep\.h,'',false,back\);ctx\.globalAlpha=1;\}(?:if\(calm>0\)ctx\.filter=`[^`]*`;)?(?:\/\*[^*]*\*\/)?const fl=def\.floor\|\|\[0,120,20\];ellipse\(270,ep\.bot-5-fl\[0\]\*es,/.test(d),'R568: the backing goes down solid (only a summon hides it) under the shadow and the enemy, and only after the win');
  assert(/eArt=def\.art\|\|'enemies'/.test(d)&&/ctx\.globalAlpha=seen;sprite\(def\.art\|\|'enemies',eFrame,270,eY,eW,ep\.h,enemyName\(def\),def\.flip\);/.test(d),'R568: the enemy is drawn at the same spot and size as its backing');
  assert(/function sprite\(kind,index,x,y,w,h,name,flip,alt\)\{const f=alt\|\|\(flip\?mirrorFrame\(kind,index\):frameFor\(kind,index\)\);/.test(html),'R568: sprite can place another image on a frame');}
 result.push('R568: 勝った後に薄くなる敵の体に、後ろの波の線が透けない PASS');
 // R570: the chapter card and THE END card leave out the title's tree row and lamp, which only peeked out as slices at the card's edges.
 {const r=await runtime();r.tick();const props=()=>{r.canvasCalls.length=0;r.tick(16);return r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).includes('/props/')).length;};
  assert(props()>=8,'R570: the title still draws its trees and lamp');
  r.start();r.tick(1000);r.g.debugWarp('town',8,27);r.g.debugEvent([{ending:[['','みんな、ありがとう。']],title:'おしまい'}]);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'ending');
  assert.equal(props(),0,'R570: no tree or lamp slices beside the ending card');
  r.click('ending-title');assert.equal(r.g.screen,'title');assert(props()>=8,'R570: back on the title the trees come back');}
 result.push('R570: 章の終わりの札の両はしから、後ろの木と街灯の切れはしがのぞかない PASS');
 // R571: the faint houses behind the chapter card and THE END card move in so no slice peeks past the card (x 36 to 504); the title keeps them where they were.
 {const r=await runtime();r.tick();const xs=()=>{r.canvasCalls.length=0;r.tick(16);return r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).includes('/buildings/')).map(c=>c.length>9?[c[6],c[6]+c[8]]:[c[2],c[2]+c[4]]);};
  /* R801: the title now draws only the left house (the store's roof showed as a gray scrap between the trees), so exactly one house there */const t=xs();assert(t.length===1&&t.some(([a])=>a<36),'R571: the title still draws the left house at its old place: '+JSON.stringify(t));
  r.start();r.tick(1000);r.g.debugWarp('town',8,27);r.g.debugEvent([{ending:[['','みんな、ありがとう。']],title:'おしまい'}]);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'ending');
  const e=xs();assert(e.length>=2,'R571: the ending still draws the houses');for(const [a,b] of e)assert(a>=36&&b<=504,'R571: a house peeks past the card edge: '+JSON.stringify(e));}
 result.push('R571: 章の終わりの札の両はしから、後ろの薄い家の切れはしがのぞかない PASS');
 // R581: the end cards (chapter card / THE END, both g.screen 'ending') and the epilogue draw faint paving joints on the sidewalk behind them; the title keeps its plain sidewalk under the buttons.
 {const r=await runtime();r.tick();const pave=()=>{r.canvasCalls.length=0;r.tick(16);return r.canvasCalls.filter(c=>c[0]==='paving');};
  assert.equal(pave().length,0,'R581: the title draws no paving joints under its buttons');
  r.start();r.tick(1000);r.g.debugWarp('town',8,27);r.g.debugEvent([{ending:[['','みんな、ありがとう。']],title:'おしまい'}]);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'ending');
  const e=pave();const rows=e.filter(c=>c[3]===540&&c[4]===2),cols=e.filter(c=>c[3]===2);
  assert(rows.length>=4&&cols.length>=20,'R581: the ending card has paving rows and joints behind it: '+rows.length+' / '+cols.length);
  for(const c of e)assert(c[3]>0&&c[4]>0&&c[1]>=0&&c[1]+c[3]<=540&&c[2]>=598&&c[2]+c[4]<=952,'R581: a paving line leaves the sidewalk: '+JSON.stringify(c));
  r.click('ending-title');assert.equal(r.g.screen,'title');assert.equal(pave().length,0,'R581: back on the title the joints are gone');}
 result.push('R581: THE END などの札の後ろの歩道に、うすい敷石の目地を描き、画面の下の端には線を引かない PASS');
 // R815: behind the chapter card and THE END only a green band and the paving grid showed (mobile-17, mobile-19). The card screens stand the houses in full above the card (top 220).
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWarp('town',8,27);r.g.debugEvent([{ending:[['','みんな、ありがとう。']],title:'おしまい'}]);while(r.g.dialogue)r.dialogue();assert.equal(r.g.screen,'ending');
  r.canvasCalls.length=0;r.tick(16);const hs=r.canvasCalls.filter(c=>c[0]==='drawImage'&&String(c[1]).includes('/buildings/')).map(c=>c.length>9?[c[6],c[7],c[8],c[9]]:[c[2],c[3],c[4],c[5]]);
  assert(hs.length>=2,'R815: the card screen draws both houses: '+JSON.stringify(hs));for(const [x,y,w,h] of hs)assert(y>=0&&y+h<=220&&x>=36&&x+w<=504,'R815: a house is hidden by or peeks past the card (top 220, x 36 to 504): '+JSON.stringify([x,y,w,h]));}
 result.push('R815: 章の札と THE END の後ろで、札の上に家が見え、緑の帯と格子だけにならない PASS');
 // R750: the outside battle houses were plain dark boxes; with the halo hiding the middle ones, the two left read as leftover squares behind the hero and Sora (desktop-48). Each house now has small lit windows and a firmer body.
 {const fn=(html.match(/function battlePlace\(foot\)\{[^\n]*/)||[''])[0];const c=html.match(/const BATTLE_WINDOW='(#[0-9a-f]{6})',BATTLE_WINDOW_ALPHA=([.\d]+),BATTLE_HOUSE_ALPHA=([.\d]+);/);
  assert(fn&&c,'R750: battlePlace and its window colour are found');const out=fn.slice(fn.indexOf('if(m.outside){'),fn.indexOf('}else{'));
  assert(/globalAlpha=BATTLE_HOUSE_ALPHA/.test(out)&&Number(c[3])>=.3&&Number(c[3])<=.45,'R750: the outside houses use a firmer body alpha: '+c[3]);
  assert(/fillStyle=BATTLE_WINDOW/.test(out)&&/globalAlpha=BATTLE_WINDOW_ALPHA/.test(out)&&Number(c[2])>0&&Number(c[2])<.4,'R750: the outside houses draw faint lit windows');
  const inside=fn.slice(fn.indexOf('}else{'));assert(!/BATTLE_WINDOW|BATTLE_HOUSE_ALPHA/.test(inside),'R750: the indoor backdrop keeps its own lines');}
 {const src=(html.match(/function battleWindowKept\(x,y\)\{[^\n]*\}/)||[''])[0],num=n=>Number((html.match(new RegExp(n+'=(\\d+)'))||[])[1]);const sx=num('SORA_BATTLE_X'),sy=num('SORA_BATTLE_Y'),hy=num('HERO_BATTLE_Y');assert(src&&sx&&sy&&hy,'R750: battleWindowKept and the Sora/hero places are found');
  const k=new Function('SORA_BATTLE_X','SORA_BATTLE_Y','HERO_BATTLE_Y',src+';return battleWindowKept;')(sx,sy,hy);
  assert(!k(sx-20,sy-40)&&!k(sx-6,sy-7),'R750: no window inside Sora\'s light');assert(!k(90,hy-140)&&!k(40,hy-130),'R750: no window behind the hero\'s cap');assert(k(200,300)&&k(10,200),'R750: windows away from Sora and the hero still show');}
 result.push('R750: 外の戦いの家並みに小さな明かりの窓を描き、消し残りの四角に見えないようにした PASS');
 // R582: the word card keeps more side room than before (17px, not 14px), so its line does not start right at the frame; 17px is the most that still keeps a six-letter AI name and コンテキストウィンドウ on one line.
 {const css=(html.match(/\.word-card\{[^}]*\}/)||[''])[0],m=css.match(/padding:(\d+)px (\d+)px/);assert(m,'R582: the word card states its padding: '+css);
  assert(Number(m[2])>=17,'R582: the word card keeps at least 17px at its sides: '+css);}
 result.push('R582: ことばカードの字が、左右の枠から前より離れている PASS');
 // R1310: the boss fight's notice band (「BUG KING は焦りだした」) sat only 6px under the line panel and read as one heading with it; keep at least 12px.
 {const src=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8'),m=src.match(/y \+= drawPanelText\(ctx, who, w\.burst\.text[^\n]*\) \+ (\d+);/);assert(m,'R1310: the line panel adds a gap under it');assert(+m[1]>=12,'R1310: gap under the boss line panel is '+m[1]+'px (needs 12 or more)');}
 result.push('R1310: ボス戦の知らせの帯が、上の台詞の枠から12px以上離れている PASS');
 // R583: the boss word card (shooter.js .rs-word) kept 14px at its sides while the battle card got 17px in R582; it now keeps the same 17px (measured: no card in either mode, with a two- or six-letter AI name, changes its height).
 {const src=fs.readFileSync(path.join(root,'js','shooter.js'),'utf8'),css=(src.match(/\.ryw-shooter \.rs-word\{[^}]*\}/)||[''])[0],m=css.match(/padding:(\d+)px (\d+)px/);assert(m,'R583: the boss word card states its padding: '+css);
  assert(Number(m[2])>=17,'R583: the boss word card keeps at least 17px at its sides: '+css);}
 result.push('R583: ボス戦のことばカードの字も、左右の枠から前より離れている PASS');
 // R585: a window whose top or bottom edge crosses a battle figure (the hero y 340..486, Sora's light and name) hides that figure while it is open, so no cut-off head shows above the quiz 「正解！」 card.
 {const src=(html.match(/function modalEdges\(\)\{[^\n]*/)||[''])[0];assert(src.includes('function modalCuts(e,top,bot)'),'R585: modalEdges and modalCuts are found');
  const mk=(hidden,pt,pb)=>{const modal={hidden,firstElementChild:{getBoundingClientRect:()=>({top:pt,bottom:pb,height:pb-pt})}};const f=new Function('$','stage','H',src+'\nreturn [modalEdges,modalCuts];')(()=>modal,{getBoundingClientRect:()=>({top:0,height:480})},960);return(t,b)=>f[1](f[0](),t,b);};
  assert(mk(false,195,295)(340,486),'R585: a window starting at y 390 cuts the hero (340..486)');
  assert(!mk(true,195,295)(340,486),'R585: with no window open the hero is drawn');
  assert(!mk(false,100,400)(340,486),'R585: a window that covers the hero wholly does not count as a cut');
  assert(!mk(false,250,400)(340,486),'R585: a window wholly below the hero leaves it drawn');
  const d=html.match(/function drawBattle\(\)\{[^\n]*/)[0];
  assert(d.includes("const edges=modalEdges();if(!modalCuts(edges,HERO_BATTLE_Y-140,HERO_BATTLE_Y+10)){ellipse(96,HERO_BATTLE_Y,46,10,HERO_SHADOW);sprite('ryosei'"),'R585: the hero and its shadow are skipped when cut');
  assert(d.includes("if(!modalCuts(edges,SORA_BATTLE_Y-44,SORA_BATTLE_Y+82))if(!b.cast)drawSora("),'R585: Sora is skipped when cut');}
 result.push('R585: 戦いの画面で、窓の縁が横切る主人公とソラは、窓が開いている間描かない PASS');
 // R596: the partner name plate (top SORA_BATTLE_Y+tag-25) sat over the lower half of Sora's glow (to SORA_BATTLE_Y+44), so the plate cut the light.
 {const y=Number((html.match(/const SORA_BATTLE_X=\d+,SORA_BATTLE_Y=(\d+);/)||[])[1]),m=html.match(/function soraTag\(n\)\{[^]*?y=SORA_BATTLE_Y\+(\d+);rect\(x-tw\/2-\d+,y-(\d+),tw\+\d+,(\d+),SORA_TAG_PLATE\)/);
  assert(m,'R596: the partner name plate is found');const base=y+Number(m[1]),top=base-Number(m[2]),bot=top+Number(m[3]);
  assert(y+44+4<=top,'R596: Sora glow (ends '+(y+44)+') ends 4px or more above the name plate (starts '+top+')');
  assert(base+6+24<=488,'R596: the name still keeps the R512 gap above the HP card');
  const d=html.match(/function drawBattle\(\)\{[^\n]*/)[0],c=d.match(/modalCuts\(edges,SORA_BATTLE_Y-(\d+),SORA_BATTLE_Y\+(\d+)\)\)if\(!b\.cast\)drawSora/);
  assert(c&&y-Number(c[1])<=y-44&&y+Number(c[2])>=bot,'R596: the window-cut check covers the glow and the whole name plate');}
 result.push('R596: 戦闘のソラの光と名前の札が重ならない PASS');
 // R605: drawField hands ground() the tiles the camera can see; inside that view it draws exactly what the whole-map draw draws, and nothing outside it (one tile of margin).
 {const src=(html.match(/function ground\(m\)\{.*/)||[''])[0],helpers=['roadWide','roadUp','roadTall'].map(f=>(html.match(new RegExp('function '+f+'\\(T,x,y\\)\\{.*'))||[''])[0]).join('\n')+'\nfunction questRowDash(){return false;}';const rects=[];
  const ground=new Function('rect','rim','roomColors','TILE','hudTop','HUD_BOTTOM','gameTime',roomWindowSrc()+helpers+'\nreturn '+src.replace(/;?$/,''))((x,y,w,h,c)=>rects.push([x,y,w,h,c].join()),()=>{},()=>({wall:'w',paper:'p',paperLine:'l',rail:'r',skirt:'s'}),48,190,130,0);
  assert(/roomSurround\(m\);ground\(m,\{x0:Math\.floor\(camera\.x\/TILE\)-1,x1:Math\.ceil\(\(camera\.x\+W\)\/TILE\)\+1,y0:Math\.floor\(camera\.y\/TILE\)-1,y1:Math\.ceil\(\(camera\.y\+H\)\/TILE\)\+1\}\)/.test(html),'R605: drawField passes the camera view to ground()');
  const rt=await runtime();
  for(const name of ['town','minamo','neon','room']){const m=rt.g.GAME_DATA.maps[name];assert(m,'R605: map '+name+' exists');const v={x0:2,x1:13,y0:-2,y1:21};
   rects.length=0;ground(m);const all=rects.slice();rects.length=0;ground(m,v);const part=rects.slice();
   const inView=r=>{const [x,y]=r.split(',').map(Number),tx=Math.floor(x/48),ty=Math.floor(y/48);return tx>=v.x0&&tx<v.x1&&ty>=v.y0&&ty<v.y1;};
   assert(part.length<all.length,name+': the view draws fewer rectangles ('+part.length+' / '+all.length+')');
   const missing=all.filter(r=>inView(r)&&!part.includes(r));assert.deepEqual(missing.slice(0,3),[],name+': every rectangle of the whole-map draw inside the view is drawn');
   const extra=part.filter(r=>!all.includes(r));assert.deepEqual(extra,[],name+': the view draws nothing the whole-map draw does not');}}
 result.push('R605: 町の地面は、画面に映るマスだけを描く（映る所の絵は前と同じ） PASS');
 // R638: on every tower floor the *_up pad says うえへ and stands on the cell that warps one floor up; the *_down pad says したへ and stands on the cell that warps one floor down.
 {const maps=(await runtime()).g.GAME_DATA.maps,order=['tower1','tower2','tower3','tower_roof'];
  for(const [i,name] of order.entries()){const m=maps[name];if(!m)continue;
   for(const o of m.objects.filter(o=>/_(up|down)$/.test(o.id))){const up=o.id.endsWith('_up'),cell=(m.cells||[]).find(c=>c.warp&&Math.abs(c.x-o.x)<.01&&Math.abs(c.y-o.y)<.01);
    assert.equal(o.sign,up?'うえへ':'したへ',name+' '+o.id+' says '+(up?'うえへ':'したへ'));
    assert(cell,name+' '+o.id+' stands on a warp cell');assert.equal(cell.warp,order[i+(up?1:-1)],name+' '+o.id+' leads '+(up?'up':'down'));}}}
 result.push('R638: 塔の「うえへ」「したへ」の床の名前と行き先が合っている PASS');
 // R651: numberperson frames 0 and 1 are ミオ's and the painter boy's looks, so the ネオン number people use only the adult frames (2 and 3), and no two of the same look stand close.
 {const r=await runtime();r.tick();const o=r.g.GAME_DATA.maps.neon.objects,nums=o.filter(x=>x.kind==='numberperson');assert.equal(nums.length,4);
  for(const n of nums)assert([2,3].includes(n.frame),n.id+' uses an adult frame, not ミオ/the painter: '+n.frame);
  assert(o.some(x=>x.id==='neon_mio'&&x.kind==='npc2'),'ミオ is still in ネオン');
  for(const a of nums)for(const b of nums)if(a!==b&&a.frame===b.frame)assert(Math.hypot(a.x-b.x,a.y-b.y)>=8,a.id+' and '+b.id+' share a look and stand '+Math.hypot(a.x-b.x,a.y-b.y).toFixed(1)+' tiles apart');}
 result.push('R651: ネオンの「かずの ひと」はミオや絵をかく子と同じ絵を使わず、同じ絵の人は離れて立つ PASS');
 // R656: the デバッグ summon says 表示バグも直った only when a 表示バグ was there before the cast (the first crow fight has none).
 {const line=html.split('\n').find(l=>l.includes("'デバッグ！HPが戻った。")&&l.includes('later('))||'',pre=html.split('\n').find(l=>l.includes('const hadStatus=!!g.status;'))||'';
  assert(/const hadStatus=!!g\.status;const rescue=/.test(pre),'R656: hadStatus is read before the rescue clears g.status');
  assert(/msg=hadStatus\?menuLabel\('デバッグ！HPが戻った。\\n表示バグも直った！'/.test(line),'R656: 表示バグも直った only with hadStatus');
  assert(/:menuLabel\('デバッグ！HPが戻った。','デバッグ！ HPが もどった。'\)/.test(line),'R656: without a 表示バグ only the HP line is said');}
 result.push('R656: デバッグで「表示バグも直った」と言うのは、表示バグがあった時だけ PASS');
 // R657: the slanted sofa (interior 12) looked like it floated over its small round shadow; its shadow now lies along its base (left leg to front corner).
 {const m=html.match(/interior:\{12:\[(\d+),(\d+),(\d+),([0-9.]+),(-?\d+)\][,}]/);assert(m,'R657: the sofa has its own shadow');const [rx,rise,ry,tilt,off]=m.slice(1).map(Number);
  assert(/ctx\.ellipse\(o\.x\*TILE\+\(fsh\[4\]\|\|0\)\*k,o\.foot-fsh\[1\]\*k,/.test(html),'R657: the 5th number moves the shadow sideways');
  const file=path.join(root,'assets','interior','interior_r3_c0.png'),png=fs.readFileSync(file),width=png.readUInt32BE(16),height=png.readUInt32BE(20),{data}=pngPixels(file);
  const low=[];for(let x=0;x<width;x++){let b=-1;for(let y=0;y<height;y++)if(data[(y*width+x)*4+3]>128)b=y;low.push(b);}
  let left=0;for(let x=0;x<30;x++)if(low[x]>low[left])left=x;let front=100;for(let x=100;x<200;x++)if(low[x]>low[front])front=x;
  const cx=width/2+off,cy=height-rise;
  for(const [x,y] of [[left,low[left]],[front,low[front]]]){const dx=x-cx,dy=y-cy,u=dx*Math.cos(tilt)+dy*Math.sin(tilt),v=-dx*Math.sin(tilt)+dy*Math.cos(tilt);assert((u/rx)**2+(v/ry)**2<=1.05,`R657: the sofa shadow reaches the foot at ${x},${y}`);}
  const all=Object.values((await runtime()).g.GAME_DATA.maps).flatMap(mp=>mp.objects).filter(o=>o.kind==='interior'&&o.frame===12);assert(all.length>=3,'R657: the sofas are found');
  for(const o of all)assert(o.w>=100,o.id+' is w 100 or more, so it uses the sofa shadow');}
 result.push('R657: ソファの影が、足元に沿って床に落ちる PASS');
 // R707: the slanted shop counter (interior 6) looked like it floated over its small round shadow below the front (mobile-27); its shadow now lies along its base.
 {const m=html.match(/interior:\{[^}]*\b6:\[(\d+),(\d+),(\d+),([0-9.]+),(-?\d+)\][,}]/);assert(m,'R707: the counter has its own shadow');const [rx,rise,ry,tilt,off]=m.slice(1).map(Number);
  const file=path.join(root,'assets','interior','interior_r1_c2.png'),png=fs.readFileSync(file),width=png.readUInt32BE(16),height=png.readUInt32BE(20),{data}=pngPixels(file);
  const low=[];for(let x=0;x<width;x++){let b=-1;for(let y=0;y<height;y++)if(data[(y*width+x)*4+3]>128)b=y;low.push(b);}
  let left=0;for(let x=0;x<30;x++)if(low[x]>low[left])left=x;let front=100;for(let x=100;x<200;x++)if(low[x]>low[front])front=x;
  const cx=width/2+off,cy=height-rise,inside=(x,y)=>{const dx=x-cx,dy=y-cy,u=dx*Math.cos(tilt)+dy*Math.sin(tilt),v=-dx*Math.sin(tilt)+dy*Math.cos(tilt);return (u/rx)**2+(v/ry)**2;};
  for(const [x,y] of [[left,low[left]],[front,low[front]]])assert(inside(x,y)<=1.05,`R707: the counter shadow reaches the base at ${x},${y}`);
  // The old round shadow (radius 18 at the cell bottom, middle of the cell) lay more than 8 sheet px under the counter's base there.
  const mid=Math.round(cx);assert(Math.abs(cy-low[mid])<=3&&low[Math.round(width/2)]<height-2-8,'R707: the shadow middle sits on the base line, not below it: '+cy+' vs '+low[mid]);
  const all=Object.values((await runtime()).g.GAME_DATA.maps).flatMap(mp=>mp.objects).filter(o=>o.kind==='interior'&&o.frame===6);assert(all.length>=2,'R707: the counters are found');
  for(const o of all)assert(o.w>=100,o.id+' is w 100 or more, so it uses the counter shadow');}
 result.push('R707: コンビニのレジ台の影が、台の下に沿って床に落ちる PASS');
 // R749: the ネオン station and net cafe pictures end about 60 rows above their frame bottom, so the plain foot shadow lay about 40px under them (desktop-32).
 // For every ネオン building, the middle of its shadow is within 6px of the lowest row of its picture that has 40 or more solid pixels,
 // and a building with its own shadow keeps it no narrower than that bottom row and no wider than the widest row 20 rows above it (plus 16px), so its sides do not float.
 {const own={};for(const m of html.matchAll(/neon:\{([^}]*)\}/g))for(const e of m[1].matchAll(/(\d+):\[(\d+),(\d+),(\d+)/g))own[e[1]]={rx:Number(e[2]),rise:Number(e[3])};
  assert(own[3]&&own[4],'R749: the neon station and cafe have their own shadows');
  const objs=Object.values((await runtime()).g.GAME_DATA.maps).flatMap(mp=>mp.objects).filter(o=>o.kind==='neon');assert(objs.length>=8,'R749: the neon buildings are found');
  for(const o of objs){const file=path.join(root,'assets','neon',`neon_r${Math.floor(o.frame/3)}_c${o.frame%3}.png`),{data}=pngPixels(file),png=fs.readFileSync(file),fw=png.readUInt32BE(16),fh=png.readUInt32BE(20);
   const row=y=>{let n=0,lo=-1,hi=-1;for(let x=0;x<fw;x++)if(data[(y*fw+x)*4+3]>40){n++;if(lo<0)lo=x;hi=x;}return {n,half:(hi-lo+1)/2};};
   let bottom=-1;for(let y=fh-1;y>=0&&bottom<0;y--)if(row(y).n>=40)bottom=y;
   const s=Math.min(o.w/fw,o.h/fh),gap=(fh-1-bottom)*s,mine=o.w>=100&&own[o.frame],k=o.w/236,up=mine?mine.rise*k:2;
   assert(Math.abs(up-gap)<=6,`R749: ${o.id} shadow middle ${up.toFixed(1)}px above the foot, picture bottom ${gap.toFixed(1)}px`);
   if(mine){let wide=0;for(let y=bottom-20;y<=bottom;y++)wide=Math.max(wide,row(y).half);const rx=mine.rx*k;
    assert(rx>=row(bottom).half*s&&rx<=wide*s+16,`R749: ${o.id} shadow half width ${rx.toFixed(1)}px, steps ${(row(bottom).half*s).toFixed(1)}px, base ${(wide*s).toFixed(1)}px`);}}}
 result.push('R749: ネオンの駅とネットカフェの影が、建物の下の端に付く PASS');
 // R658: ミナモ had three plain copies of the hero's house (buildings 0); each now has its own roof colour, and no two share the same look as the home.
 {const maps=(await runtime()).g.GAME_DATA.maps,houses=Object.values(maps).flatMap(mp=>mp.objects).filter(o=>o.kind==='buildings'&&o.frame===0);
  const home=maps.town.objects.find(o=>o.id==='home');assert(home&&home.roof==null,'R658: the home keeps its own blue roof');
  const looks=houses.map(o=>(o.roof??'none')+'/'+!!o.flip);assert(new Set(looks).size===looks.length,'R658: every buildings 0 house looks different: '+looks);
  for(const id of ['minamo_house1','minamo_house2','minamo_friend'])assert(Number.isFinite(maps.minamo.objects.find(o=>o.id===id)?.roof),'R658: '+id+' has a roof colour');
  assert(/\|\|o\.roof!=null&&roofFrame\(o\.kind,o\.frame,o\.roof,o\.flip\)\|\|undefined/.test(html),'R658: the field draws the roof copy');
  assert(/function roofFrame\(kind,frame,hue,flip\)\{[^\n]*h<205\|\|h>260/.test(html),'R658: only the dark blue roof tiles change');}
 result.push('R658: ミナモの家3軒が、自分の家と違う屋根の色で描かれる PASS');
 // R659: the net cafe clerk used the same picture as ミナモ's mother (npc2 8); each person in a room or town has their own face.
 {const maps=(await runtime()).g.GAME_DATA.maps,find=id=>Object.values(maps).flatMap(mp=>mp.objects).find(o=>o.id===id);
  const clerk=find('nc_clerk'),mom=find('minamo_mom');assert(clerk&&mom,'R659: both people are found');
  assert(clerk.kind+'/'+clerk.frame!==mom.kind+'/'+mom.frame,'R659: the clerk and the mother do not share a picture');
  assert(clerk.kind==='npc2'&&clerk.frame===3,'R659: the clerk wears the staff uniform (npc2 3)');
  const named=['mother','sister','grandpa','clerk','worker','student','police','dog','cat','grandma','delivery','kid','hacker','shrine','musician','repair'];
  assert(!(clerk.kind==='npc'&&named.includes(named[clerk.frame])),'R659: the clerk is not one of the named npc people');
  const seen={};for(const o of Object.values(maps).flatMap(mp=>mp.objects).filter(o=>o.kind==='npc2'&&o.frame!==0)){const k=o.frame;assert(!seen[k],'R659: npc2 '+k+' is used by both '+seen[k]+' and '+o.id);seen[k]=o.id;}}
 result.push('R659: ネットカフェの店員が、ミナモのお母さんと違う絵で描かれる PASS');
 // R660: ミナモの おじいちゃん used the very same picture as the ヒダマリ grandpa (npc 2); he now wears a recoloured jacket and faces the other way.
 {const maps=(await runtime()).g.GAME_DATA.maps,all=Object.values(maps).flatMap(mp=>mp.objects),find=id=>all.find(o=>o.id===id);
  const town=find('grandpa'),lib=find('minamo_grandpa');assert(town&&lib,'R660: both grandfathers are found');
  const look=o=>[o.kind,o.frame,o.coat??'',o.roof??'',!!o.flip].join('/');
  assert(look(town)!==look(lib),'R660: the two grandfathers do not share a look');
  assert(lib.coat!=null&&!town.coat,'R660: the ミナモ grandfather wears a recoloured jacket');
  assert(/o\.coat!=null&&coatFrame\(o\.kind,o\.frame,o\.coat,o\.flip\)/.test(html),'R660: the map draws the coat copy');
  assert(/function coatFrame\(kind,frame,hue,flip\)/.test(html)&&/coatFrames\[key\]=out/.test(html),'R660: the coat copy is made once and kept');}
 result.push('R660: ミナモの おじいちゃんが、ヒダマリの おじいさんと違う上着で描かれる PASS');
 // R661: the park boards were 224px in both modes, the biggest thing in each park; in adult mode they say 「公園」 and shrink to 200px.
 for(const mode of ['kids','adult']){const r=await runtime();r.tick();r.start(mode);r.tick(500);const maps=r.g.GAME_DATA.maps;
  for(const [map,id] of [['town','parksign'],['minamo','minamo_parksign']]){const o=maps[map].objects.find(x=>x.id===id),text=mode==='adult'?'公園':'こうえん';
   assert(o.w===(mode==='adult'?200:224)&&o.h===Math.round(o.w*1.05),'R661: '+id+' in '+mode+' mode is '+o.w+'px');
   assert(o.w*111/236>=[...text].length*24+6,'R661: the 24px words '+text+' still fit between the posts');
   r.g.debugWarp(map,o.x,o.y+1.8);r.tick(16);r.canvasCalls.length=0;r.tick(16);assert(r.canvasCalls.some(c=>c[0]==='strokeText'&&c[1]===text),'R661: the board words are drawn in '+mode+' mode');}}
 {const r=await runtime();r.tick();r.g.debugStartChapter(1);r.tick(4000);for(let k=0;k<80&&r.g.dialogue;k++)r.dialogue();assert(r.g.GAME_DATA.maps.town.objects.find(x=>x.id==='parksign').w===200,'R661: adult chapter start has the 200px board');r.click('menu-btn');r.button('設定');r.button('こどもモードにする');r.tick(200);assert(r.g.GAME_DATA.maps.town.objects.find(x=>x.id==='parksign').w===224,'R661: going back to kids mode brings the 224px board back');}
 result.push('R661: おとなモードの「公園」の看板が、200pxに小さくなる PASS');
 // R664: the friend's house had the own room's blue round rug; it now uses the delivered friend_rug art (rug, low table, beanbag).
 {const r=await runtime();r.tick();assert.equal(r.g.assets.friend_rug,4,'R664: the friend_rug sheet loads 4 frames');
  const objs=r.g.GAME_DATA.maps.minamo_friend.objects,rug=objs.find(o=>o.id==='mf_rug'),more=objs.filter(o=>o.kind==='friend_rug'&&o.id!=='mf_rug');
  assert(rug&&rug.kind==='friend_rug'&&rug.frame===0&&rug.floor&&rug.collider===false,'R664: the friend rug is the striped rug, lying flat on the floor');
  assert(more.length>=1,'R664: at least one new piece of furniture stands in the friend house');
  assert(!objs.some(o=>o.kind==='friend_rug'&&o.frame===3),'R664: the shelf cell (a toy that looks like a known robot) is not used');
  const [sx,sy]=r.g.GAME_DATA.maps.minamo_friend.spawn;for(const o of more)assert(Math.hypot(o.x-sx,o.y-sy)>=2,'R664: '+o.id+' stays off the door spawn');
  r.g.debugWarp('minamo_friend',sx,sy);r.tick(16);assert.equal(r.g.map,'minamo_friend','R664: the friend house opens');
  assert(talk(r,'minamo_friend',4.6,7.7).length>0,'R664: the boy can still be reached and talked to');while(r.g.dialogue)r.dialogue();}
 result.push('R664: 友達の家に、届いた絵のしましまのラグ・低い机・ビーズクッションが置かれる PASS');
 // R667: the library had the own room's blue round rug, so it looked like the bedroom. It now has a front desk and a magazine rack.
 {const r=await runtime();r.tick();r.start();r.tick(1000);r.g.debugWin();r.tick(2100);while(r.g.dialogue)r.dialogue();
  const lib=r.g.GAME_DATA.maps.minamo_library,objs=lib.objects,room=r.g.GAME_DATA.maps.room.objects;
  assert(!objs.some(o=>o.kind==='interior'&&o.frame===11),'R667: the library does not lay the own room blue round rug');
  assert(room.some(o=>o.kind==='interior'&&o.frame===11),'R667: the own room keeps its blue rug');
  const mag=objs.find(o=>o.id==='ml_picbooks');assert(mag&&mag.kind==='library_desk'&&mag.frame===1,'R667/R671: the library has a book rack (the picture book shelf, not the store magazine rack)');
  // R669: the store's register counter (interior 6) made the library look like the convenience store.
  assert(!objs.some(o=>o.kind==='interior'&&o.frame===6),'R669: the library has no store register counter');
  const [sx,sy]=lib.spawn;for(const o of [mag])assert(Math.hypot(o.x-sx,o.y-sy)>=2.5,'R667: '+o.id+' stays off the door spawn');
  for(const o of [mag]){assert(o.x*48-o.w/2>=0&&o.x*48+o.w/2<=lib.w*48,'R667: '+o.id+' stays inside the room walls');assert(o.y*48<=(lib.h-1)*48,'R667: '+o.id+' stands above the door row');}
  r.g.debugWarp('minamo_library',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'minamo_library');
  assert(talk(r,'minamo_library',3.4,8.5).length>0,'R667: the grandpa can still be reached');while(r.g.dialogue)r.dialogue();
  assert(talk(r,'minamo_library',5.7,5.3).length>0,'R667: the search machine can still be reached');while(r.g.dialogue)r.dialogue();r.tick(400);}
 result.push('R667: 図書館に自分の部屋の青い丸ラグを置かず、雑誌の棚を置き、コンビニのレジ机は置かない（R669） PASS');
 // R668: the library search machine was the home computer desk; it now uses the delivered library_set art, with a reading rug, table and return cart.
 {const r=await runtime();r.tick();assert.equal(r.g.assets.library_set,4,'R668: the library_set sheet loads 4 frames');
  const lib=r.g.GAME_DATA.maps.minamo_library,objs=lib.objects,by=id=>objs.find(o=>o.id===id);
  const s=by('ml_search');assert(s&&s.kind==='library_set'&&s.frame===0&&s.event==='owlQuiz'&&s.label,'R668: the search machine is the library terminal and still wakes the owl');
  assert(!objs.some(o=>o.kind==='interior'&&o.frame===1),'R668: the library has no home computer desk');
  const rug=by('ml_read_rug'),table=by('ml_read_table'),cart=by('ml_cart');
  assert(rug&&rug.kind==='library_set'&&rug.frame===1&&rug.floor&&rug.collider===false,'R668: the reading rug lies flat');
  assert(table&&table.frame===2&&cart&&cart.frame===3,'R668: the reading table and the return cart are placed');
  const [sx,sy]=lib.spawn;for(const o of [s,rug,table,cart]){assert(o.x*48-o.w/2>=0&&o.x*48+o.w/2<=lib.w*48,'R668: '+o.id+' stays inside the room walls');assert(Math.hypot(o.x-sx,o.y-sy)>=2.5,'R668: '+o.id+' stays off the door spawn');}
  for(const o of [table,cart])assert(o.x*48-o.w/2>=6*48,'R668: '+o.id+' stays right of the door-to-terminal path');
  r.g.debugWarp('minamo_library',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'minamo_library');
  r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/library_set/library_set_r0_c0.png')),'R668: the terminal picture is drawn');
  assert(talk(r,'minamo_library',5.7,5.3).length>0,'R668: the search machine can still be reached');while(r.g.dialogue)r.dialogue();r.tick(400);
  assert(talk(r,'minamo_library',3.4,8.5).length>0,'R668: the grandpa can still be reached');while(r.g.dialogue)r.dialogue();r.tick(400);}
 result.push('R668: 図書館の検索の機械を図書館用の絵にし、読書のラグ・机・返却のワゴンを置く PASS');
 // R696: the return cart sat half on the reading rug's right edge (mobile-30). It stands off the rug, clear of the desk and the table, inside the room,
 // off the spawn and the door, and the desk, the search machine and the grandpa can still be reached.
 {const r=await runtime();r.tick();const lib=r.g.GAME_DATA.maps.minamo_library,by=id=>lib.objects.find(o=>o.id===id);
  const box=o=>[o.x*48-o.w/2,o.x*48+o.w/2,o.y*48-(o.h||o.w),o.y*48],hit=(a,b)=>a[0]<b[1]&&b[0]<a[1]&&a[2]<b[3]&&b[2]<a[3];
  const c=by('ml_cart'),cart=box(c),desk=by('ml_desk');for(const o of lib.objects)if(o!==c&&o.id!=='ml_clock')assert(!hit(cart,box(o)),'R696: the return cart does not overlap '+o.id+' '+JSON.stringify(cart));
  assert(cart[0]>=0&&cart[1]<=lib.w*48-12&&cart[3]<=(lib.h-1)*48,'R696: the return cart stays inside the room, off the right wall, above the door row');
  assert(Math.hypot(c.x-desk.x,c.y-desk.y)<=3,'R696: the return cart stands by the front desk');assert(Math.hypot(c.x-lib.spawn[0],c.y-lib.spawn[1])>=2.5,'R696: the return cart stays off the door spawn');
  const p=lib.portals[0];assert(cart[0]>=p.x*48+60,'R696: the return cart keeps clear of the そとへ plate');
  r.g.debugWarp('minamo_library',...lib.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();
  assert(talk(r,'minamo_library',5.7,5.3).length>0,'R696: the search machine can still be reached');while(r.g.dialogue)r.dialogue();r.tick(400);
  assert(talk(r,'minamo_library',3.4,8.5).length>0,'R696: the grandpa can still be reached');while(r.g.dialogue)r.dialogue();r.tick(400);
  r.g.debugWarp('minamo_library',...lib.spawn);r.tick(32);r.key('ArrowDown');for(let i=0;i<160&&r.g.map==='minamo_library';i++){r.tick(16);while(r.g.dialogue)r.dialogue();}r.key('ArrowDown',true);
  assert.equal(r.g.map,'minamo','R696: walking south from the spawn still leads outside');}
 result.push('R696: 図書館の返却のワゴンが読書のラグの端に乗らず、受付の机のそばに立つ PASS');
 // R702: the room's bin and the library's return cart reached 5 to 6px into the right wall (mobile-26, mobile-30). The side walls are 20px wide,
 // so every standing object of every indoor map keeps its picture between them.
 {const r=await runtime();r.tick();for(const [id,m] of Object.entries(r.g.GAME_DATA.maps)){if(m.outside)continue;
  for(const o of m.objects){if(o.floor||o.hidden)continue;const l=o.x*48-o.w/2,rr=o.x*48+o.w/2;
   assert(l>=20&&rr<=m.w*48-20,'R702: '+id+' '+o.id+' stays off the 20px side walls ('+Math.round(l)+'..'+Math.round(rr)+' of '+m.w*48+')');}}}
 result.push('R702: 建物の中の物が、左右の壁（20px）にはみ出さない PASS');
 // R703: the stadium plant stood tucked under the throne's lower right corner. It stands clear of the throne, the guide, the door path and the boss-talk spot.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.neon_stadium,by=id=>m.objects.find(o=>o.id===id),p=by('nst_plant'),boss=by('neon_boss'),guide=by('nst_guide');
  const box=o=>[o.x*48-o.w/2,o.x*48+o.w/2,o.y*48-o.h,o.y*48],gap=(a,b)=>Math.max(b[0]-a[1],a[0]-b[1],b[2]-a[3],a[2]-b[3]);
  assert(p&&p.kind==='interior'&&p.frame===13,'R703: the stadium still has its plant');
  assert(gap(box(p),box(boss))>=24,'R703: the plant stands 24px or more off the throne ('+Math.round(gap(box(p),box(boss)))+')');
  assert(box(p)[2]>=2*48+10,'R703: the plant stands below the back wall');
  assert(gap(box(p),box(guide))>=24,'R703: the plant stands off the challenge guide');
  assert(Math.abs(p.x-m.portals[0].x)*48>=p.w/2+48&&Math.hypot(p.x-m.spawn[0],p.y-m.spawn[1])>=2.5,'R703: the plant stays off the door path and the spawn');
  assert(Math.hypot(p.x-boss.x,p.y-(boss.y+1.3))>=2,'R703: the plant stays off the spot where the hero talks to the boss');
  r.start();r.tick(1000);assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();
  r.g.debugWarp('neon_stadium',boss.x,boss.y+1.3);r.tick(16);assert.equal(r.g.map,'neon_stadium');assert(!r.g.debugBlocked(boss.x*48,(boss.y+1.3)*48),'R703: the spot below the throne is free to stand on');}
 result.push('R703: スタジアムの鉢植えが玉座の下の角にくっつかず、左上の空いた所に立つ PASS');
 // R698: the library clock hung at the foot of the wall, right on top of the search machine (mobile-30). It hangs higher, with a gap above the machine.
 {const r=await runtime();r.tick();const lib=r.g.GAME_DATA.maps.minamo_library,ck=lib.objects.find(o=>o.id==='ml_clock'),sm=lib.objects.find(o=>o.id==='ml_search');
  assert(ck&&sm&&Math.abs(ck.x-sm.x)<1,'R698: the clock still hangs over the search machine');
  assert(ck.y*48-ck.h>=0,'R698: the clock top stays inside the back wall: '+(ck.y*48-ck.h));
  assert(ck.y*48<=sm.y*48-sm.h-12,'R698: the clock keeps 12px or more clear above the search machine top: '+[ck.y*48,sm.y*48-sm.h]);}
 result.push('R698: 図書館の時計が検索の機械の上にくっつかず、壁の高い所にかかる PASS');
 // R699: the friend's feet stood on the striped rug's top fringe (mobile-31). He stands on the bare floor north of it and can still be talked to.
 {const r=await runtime();r.tick();const objs=r.g.GAME_DATA.maps.minamo_friend.objects,boy=objs.find(o=>o.id==='minamo_boy'),rug=objs.find(o=>o.id==='mf_rug');
  assert(boy&&rug&&Math.abs(boy.x-rug.x)<1.5,'R699: the boy still stands by the rug');
  // +30: the rug art has about 30px of clear space above the fringe when drawn at 150x166.
  assert(boy.y*48<=rug.y*48-rug.h+30,'R699: the boy feet stay above the rug fringe: '+[boy.y*48,rug.y*48-rug.h]);
  assert(talk(r,'minamo_friend',4.6,7.6).length>0,'R699: the boy can be talked to from the rug');while(r.g.dialogue)r.dialogue();}
 result.push('R699: 友達の家の友達が、ラグの房の上でなく床の上に立つ PASS');
 // R670: the library's own front desk art (library_desk frame 0) replaces the store counter removed in R669.
 {const r=await runtime();r.tick();assert.equal(r.g.assets.library_desk,4,'R670: the library_desk sheet loads 4 frames');
  const lib=r.g.GAME_DATA.maps.minamo_library,objs=lib.objects,desk=objs.find(o=>o.id==='ml_desk');
  assert(desk&&desk.kind==='library_desk'&&desk.frame===0&&!desk.floor,'R670: the library has its own front desk');
  assert(!objs.some(o=>o.kind==='library_desk'&&o.frame!==0&&o.frame!==1),'R670: only the front desk and picture book shelf cells are used');
  assert(!objs.some(o=>o.kind==='interior'&&o.frame===6),'R670: the store register counter stays out');
  const [sx,sy]=lib.spawn;assert(Math.hypot(desk.x-sx,desk.y-sy)>=2.5,'R670: the desk stays off the door spawn');
  assert(desk.x*48-desk.w/2>=6*48,'R670: the desk stays right of the door-to-terminal path');
  assert(desk.x*48-desk.w/2>=0&&desk.x*48+desk.w/2<=lib.w*48&&desk.y*48<=(lib.h-1)*48,'R670: the desk stays inside the room, above the door row');
  for(const o of objs.filter(o=>o!==desk&&!o.floor&&o.collider!==false))assert(Math.abs(o.x-desk.x)*48>=(o.w+desk.w)/2||Math.abs(o.y-desk.y)*48>=40,'R670: the desk does not sit on '+o.id);
  r.g.debugWarp('minamo_library',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'minamo_library');
  r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/library_desk/library_desk_r0_c0.png')),'R670: the desk picture is drawn');
  assert(talk(r,'minamo_library',5.7,5.3).length>0,'R670: the search machine can still be reached');while(r.g.dialogue)r.dialogue();r.tick(400);
  assert(talk(r,'minamo_library',3.4,8.5).length>0,'R670: the grandpa can still be reached');while(r.g.dialogue)r.dialogue();r.tick(400);}
 result.push('R670: 図書館に、届いた図書館用の受付の机を、入口と検索の機械の道をふさがずに置く PASS');
 // R671: the library's magazine rack was the convenience store's (interior 7); it is now the library's picture book shelf.
 {const r=await runtime();r.tick();const lib=r.g.GAME_DATA.maps.minamo_library,objs=lib.objects,store=r.g.GAME_DATA.maps.store.objects;
  assert(!objs.some(o=>o.kind==='interior'&&o.frame===7),'R671: the library has no convenience store magazine rack');
  assert(store.some(o=>o.kind==='interior'&&o.frame===7),'R671: the convenience store keeps its magazine rack');
  const pb=objs.find(o=>o.id==='ml_picbooks');assert(pb&&pb.kind==='library_desk'&&pb.frame===1&&!pb.floor,'R671: the picture book shelf stands in the library');
  const [sx,sy]=lib.spawn;assert(Math.hypot(pb.x-sx,pb.y-sy)>=2.5,'R671: the shelf stays off the door spawn');
  assert(pb.x*48-pb.w/2>=0&&pb.x*48+pb.w/2<=lib.w*48&&pb.y*48<=(lib.h-1)*48,'R671: the shelf stays inside the room, above the door row');
  for(const o of objs.filter(o=>o!==pb&&!o.floor&&o.collider!==false))assert(Math.abs(o.x-pb.x)*48>=(o.w+pb.w)/2||Math.abs(o.y-pb.y)*48>=40,'R671: the shelf does not sit on '+o.id);
  r.g.debugWarp('minamo_library',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'minamo_library');
  r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/library_desk/library_desk_r0_c1.png')),'R671: the picture book shelf is drawn');
  assert(talk(r,'minamo_library',3.4,8.5).length>0,'R671: the grandpa can still be reached');while(r.g.dialogue)r.dialogue();r.tick(400);}
 result.push('R671: 図書館のコンビニと同じ雑誌の棚を、届いた図書館用の絵本の棚にした PASS');
 // R672: the electric shop back room had a second, smaller TV pile (junk2, interior 9) beside the boss pile.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.electric,objs=m.objects;
  const piles=objs.filter(o=>o.kind==='interior'&&o.frame===9);assert.equal(piles.length,1,'R672: only one TV pile stands in the back room');assert.equal(piles[0].id,'boss','R672: the one TV pile is the boss');
  assert(!objs.some(o=>o.id==='junk2'),'R672: the small copy of the TV pile is gone');
  assert(objs.some(o=>o.id==='server')&&objs.some(o=>o.id==='repair')&&objs.some(o=>o.id==='junk1'),'R672: the server, the repair man and the bin stay');
  const [sx,sy]=m.spawn;r.g.debugWarp('electric',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'electric');}
 result.push('R672: 電気屋の奥の小さいテレビの山を外し、テレビの山はボスの1つだけにした PASS');
 // R673: the delivered repair workbench (repair_bench frame 0) fills the empty right side of the electric shop back room.
 {const r=await runtime();r.tick();assert.equal(r.g.assets.repair_bench,4,'R673: the repair_bench sheet loads 4 frames');
  const m=r.g.GAME_DATA.maps.electric,objs=m.objects,b=objs.find(o=>o.id==='bench');
  assert(b&&b.kind==='repair_bench'&&b.frame===0&&!b.floor&&!b.action&&!b.event,'R673: the back room has the repair workbench, a plain piece of furniture');
  assert(!objs.some(o=>o.kind==='repair_bench'&&o.frame!==0&&o.id!=='boxes'&&o.id!=='cart'),'R673: only the workbench cell is used (R710 adds the boxes cell, frame 2, and R714 the cart cell, frame 3, each checked on its own)');assert(objs.filter(o=>o.kind==='repair_bench').length===3,'R673/R710/R714: the back room has the bench, the boxes and the cart only from this sheet');
  const [sx,sy]=m.spawn;assert(Math.hypot(b.x-sx,b.y-sy)>=2.5,'R673: the bench stays off the door spawn');
  assert(b.x*48-b.w/2>=7.5*48,'R673: the bench stays right of the door-to-boss-and-server path');
  const sv=objs.find(o=>o.id==='server');assert(b.y-sv.y>=2.5,'R673: the bench stands well below the server, leaving the walk to the server and boss open');
  assert(b.x*48-b.w/2>=0&&b.x*48+b.w/2<=m.w*48&&b.y*48<=(m.h-1)*48,'R673: the bench stays inside the room, above the door row');
  for(const o of objs.filter(o=>o!==b&&!o.floor&&o.collider!==false))assert(Math.abs(o.x-b.x)*48>=(o.w+b.w)/2||Math.abs(o.y-b.y)*48>=40,'R673: the bench does not sit on '+o.id);
  r.g.debugWarp('electric',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'electric');
  r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/repair_bench/repair_bench_r0_c0.png')),'R673: the workbench picture is drawn');}
 result.push('R673: 電気屋の奥の右の空いた所に、届いた修理の机を道をふさがずに置く PASS');
 // R689: the server rack's box reached 37px into the TV pile's box, so the rack's top-left sat on the pile's right screens (mobile-28).
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.electric,o=m.objects.find(x=>x.id==='boss'),sv=m.objects.find(x=>x.id==='server');
  const side=(sv.x*48-sv.w/2)-(o.x*48+o.w/2),under=(sv.y*48-sv.h)-o.y*48;assert(side>=8||under>=8,'R689: the server box is '+side.toFixed(0)+'px right of the TV pile box (8 or more) or '+under.toFixed(0)+'px under it');
  assert(sv.x*48+sv.w/2<=m.w*48-24,'R689: the server stays inside the room with the wall edge clear');
  const b=m.objects.find(x=>x.id==='bench');assert(b.y*48-b.h-sv.y*48>=8,'R689: the workbench top stays under the server feet');
  r.g.state.items.battery=1;assert(talk(r,'electric',sv.x,sv.y+0.9).includes('つないだ'),'R689: the server itself answers from below it');}
 result.push('R689: 電気屋の奥のサーバーがテレビの山に重ならない PASS');
 // R674: on the tower floors the goal strip's dark green ground melted into the navy surround, so only its words seemed to float. There it gets the tower's navy ground and a blue edge.
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();
  r.g.debugWarp('tower1',5,8);r.tick(32);while(r.g.dialogue)r.dialogue();r.tick(32);assert.equal(r.g.map,'tower1');
  assert(r.els.get('quest').textContent.length>0,'R674: a goal is shown on the tower floor');assert(r.els.get('quest').classes.has('tower'),'R674: the goal strip has the tower look on a tower floor');
  r.g.debugWarp('electric',5,8);r.tick(32);while(r.g.dialogue)r.dialogue();r.tick(32);assert(!r.els.get('quest').classes.has('tower'),'R674: a house room keeps the plain goal strip');
  r.g.debugWarp('town',22,9.3);r.tick(32);while(r.g.dialogue)r.dialogue();r.tick(32);assert(!r.els.get('quest').classes.has('tower'),'R674: outside keeps the plain goal strip');
  assert(/\.quest\.tower\{[^}]*box-shadow:0 0 0 2px #5fb8ff/.test(html),'R674: the tower goal strip has a blue edge');}
 result.push('R674: 塔の階では目標の帯に紺の地と青い縁を付け、暗い床の上でも帯が見える PASS');
 // R680: the convenience store's lower right floor was empty (mobile-27), so a second snack shelf and a bin stand there, off the door path.
 {const r=await runtime();r.tick();const st=r.g.GAME_DATA.maps.store,objs=st.objects,[sx,sy]=st.spawn,door=st.portals[0];
  const sh=objs.find(o=>o.id==='snacks2'),bin=objs.find(o=>o.id==='bin');
  assert(sh&&sh.kind==='interior'&&sh.frame===4&&sh.label&&sh.dialogue,'R680: the second snack shelf stands in the store and can be checked');
  assert(bin&&bin.kind==='props'&&bin.frame===14,'R680: a bin stands by the door');
  for(const o of [sh,bin]){
   assert(o.x*48-o.w/2>=0&&o.x*48+o.w/2<=st.w*48&&o.y*48<=(st.h-1)*48,'R680: '+o.id+' stays inside the room');
   assert(Math.abs(o.x-sx)*48>=o.w/2+24,'R680: '+o.id+' stays off the column from the spawn to the door');
   assert(Math.abs(o.x-door.x)*48>=o.w/2+24,'R680: '+o.id+' stays off the door');
   for(const q of objs.filter(q=>q!==o&&!q.floor&&q.collider!==false))assert(Math.abs(q.x-o.x)*48>=(q.w+o.w)/2||Math.abs(q.y-o.y)*48>=40,'R680: '+o.id+' does not sit on '+q.id);}
  r.start();r.tick(1000);assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();
  r.g.debugWarp('store',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'store');
  r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/props/props_r3_c2.png')),'R680: the bin is drawn');
  r.g.debugWarp('store',sh.x,sh.y+0.9);r.g.debugFace(3);r.tick(16);r.click('talk-btn');assert(r.g.dialogue&&r.g.dialogue.lines.some(l=>l[1].includes('3ぷん')),'R680: the hero can check the second shelf');while(r.g.dialogue)r.dialogue();}
 result.push('R680: コンビニの右下の空いた床に、お菓子の棚とごみ箱を出口への道をふさがずに置く PASS');
 // R711: the store's lower left floor under the magazine rack was empty (mobile-27); a potted plant stands there, inside the left wall,
 // below the rack, clear of the door column, and the walk from the spawn down to the door stays open.
 {const r=await runtime();r.tick();const st=r.g.GAME_DATA.maps.store,objs=st.objects,[sx,sy]=st.spawn,door=st.portals[0],pl=objs.find(o=>o.id==='storeplant'),mg=objs.find(o=>o.id==='magazine');
  assert(pl&&pl.kind==='interior'&&pl.frame===13,'R711: a potted plant stands in the store');
  assert(pl.x*48-pl.w/2>=20,'R711: the plant stays inside the 20px left wall (R702)');assert(pl.y<=st.h-1,'R711: the plant stays above the bottom wall');
  assert(pl.y*48-pl.h>mg.y*48,'R711: the plant top stands below the magazine rack foot');
  assert(Math.abs(pl.x-sx)*48>=pl.w/2+24&&Math.abs(pl.x-door.x)*48>=pl.w/2+24,'R711: the plant stays off the spawn-to-door column');
  for(const q of objs.filter(q=>q!==pl&&!q.floor&&q.collider!==false))assert(Math.abs(q.x-pl.x)*48>=(q.w+pl.w)/2||Math.abs(q.y-pl.y)*48>=40,'R711: the plant does not sit on '+q.id);
  r.start();r.tick(1000);assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();r.g.debugWarp('store',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();
  for(let y=sy;y<=door.y-0.5;y+=0.25)assert(!r.g.debugBlocked(sx*48,y*48),'R711: the walk from the spawn to the door is open at y '+y);}
 result.push('R711: コンビニの左下の空いた床に鉢植えを置き、壁と雑誌の棚にかからず、出口への道はふさがらない PASS');
 // R722: the store's lower right corner under the second snack shelf was empty floor (mobile-27); a stack of stock boxes (repair_bench 2) stands there,
 // inside the right wall and above the bottom wall, below the snack shelf, right of the bin, off the spawn-to-door column, and the walk to the door stays open.
 {const r=await runtime();r.tick();const st=r.g.GAME_DATA.maps.store,objs=st.objects,[sx,sy]=st.spawn,door=st.portals[0],gs=objs.find(o=>o.id==='storeboxes'),sn=objs.find(o=>o.id==='snacks2'),bin=objs.find(o=>o.id==='bin'),pl=objs.find(o=>o.id==='storeplant');
  assert(gs&&gs.kind==='repair_bench'&&gs.frame===2&&!gs.action&&!gs.event&&!gs.dialogue,'R722: the stock boxes stand in the store as plain furniture');
  assert(gs.x*48+gs.w/2<=st.w*48-20,'R722: the boxes stay inside the 20px right wall');assert(gs.y<=st.h-1,'R722: the boxes stay above the bottom wall');
  assert(gs.y*48-gs.h>=sn.y*48+16,'R722: the boxes top stands 16px or more below the snack shelf foot');
  assert(gs.x*48-gs.w/2>=bin.x*48+bin.w/2+8,'R722: the boxes stand right of the bin, 8px or more clear');
  assert(Math.abs(gs.y-pl.y)<=0.3,'R722: the boxes and the plant share the bottom row');
  assert(Math.abs(gs.x-sx)*48>=gs.w/2+24&&Math.abs(gs.x-door.x)*48>=gs.w/2+24,'R722: the boxes stay off the spawn-to-door column');
  for(const q of objs.filter(q=>q!==gs&&!q.floor&&q.collider!==false))assert(Math.abs(q.x-gs.x)*48>=(q.w+gs.w)/2||Math.abs(q.y-gs.y)*48>=40,'R722: the boxes do not sit on '+q.id);
  r.start();r.tick(1000);assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();r.g.debugWarp('store',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();
  for(let y=sy;y<=door.y-0.5;y+=0.25)assert(!r.g.debugBlocked(sx*48,y*48),'R722: the walk from the spawn to the door is open at y '+y);}
 result.push('R722: コンビニの右下の空いた床に在庫の段ボールを置き、壁とおかしの棚とごみ箱にかからず、出口への道はふさがらない PASS');
 // R723: ミナモ's south grass under the sakura and between the oak and the south lamp was bare on arrival (mobile-29); two low walk-through flower beds fill it,
 // inside the map, clear of the friend's house, the trees, the lamp and the mom, and the walk east from the friend's door stays open.
 {const r=await runtime();r.tick();const m=r.g.GAME_DATA.maps.minamo,objs=m.objects,f0=objs.find(o=>o.id==='minamo_flowers_s0'),f1=objs.find(o=>o.id==='minamo_flowers_s1');
  const by=id=>objs.find(o=>o.id===id);
  for(const f of [f0,f1]){assert(f&&f.kind==='props'&&f.frame===10&&f.collider===false&&!f.action&&!f.event&&!f.dialogue,'R723: the south flower bed is plain walk-through scenery');
   assert(f.y<=m.h-0.3&&f.y>=35,'R723: the flower bed stands on the bottom row inside the map');
   assert(f.x-f.w/96>=5.3&&f.x+f.w/96<=16.5,'R723: the flower bed is inside the arrival view');}
  const house=by('minamo_friend');assert(f0.x-f0.w/96>=house.x+house.w/96+0.3,'R723: the left bed stands clear of the friend house');
  const mom=by('minamo_mom');for(const f of [f0,f1])assert(Math.abs(f.x-mom.x)*48>=(f.w+mom.w)/2+8,'R723: the bed stands clear of the mom');
  const sakura=by('minamo_tree7');assert(f0.y-sakura.y>=1.5,'R723: the left bed stands below the sakura trunk, clear of it');
  const oak=by('minamo_tree8');assert(f1.x-f1.w/96>=oak.x+0.9,'R723: the right bed stands right of the oak trunk');
  const lamp=by('minamo_light2');assert(f1.x+f1.w/96<=lamp.x+0.2,'R723: the right bed stays left of the south lamp');
  for(const f of [f0,f1])assert(f.x*48+f.w/2<=13*48-2,'R806: the flower bed ends on the grass, before the sidewalk column (x 13)');
  r.start();r.tick(1000);assert(r.g.debugStartChapter(2));while(r.g.dialogue)r.dialogue();r.g.debugWarp('minamo',3,35);r.tick(32);while(r.g.dialogue)r.dialogue();
  for(let x=3;x<=14;x+=0.25)assert(!r.g.debugBlocked(x*48,35*48),'R723: the walk east from the friend door along the lowest open row (y 35) is open at x '+x);}
 result.push('R723: ミナモ町に着いた時、南の空いた草地に花壇を2つ置き、家・木・街灯・お母さんにかからず、友達の家から東への道はふさがらない PASS');
 result.push('R806: ミナモ町の南の右の花壇は、歩道にはみ出さず草の上で終わる PASS');
 // R807: the four lamps by the ネオンシティ crossing stood with their feet on the purple city tiles under the sidewalk rows (desktop-32/37/38).
 {const r=await runtime();const m=r.g.GAME_DATA.maps.neon;
  const lamps=m.objects.filter(o=>o.id.startsWith('neon_light')&&o.x>10&&o.x<20);assert.equal(lamps.length,4,'R807: four lamps by the crossing');
  for(const l of lamps){assert.equal(m.tiles[Math.floor(l.y)][Math.floor(l.x)],'+','R807: '+l.id+' stands on a sidewalk tile ('+l.x+','+l.y+')');assert(l.y-Math.floor(l.y)<=0.9,'R807: '+l.id+' foot keeps inside the sidewalk row');}}
 result.push('R807: ネオンシティの交差点の街灯4本は、足が歩道の上に立つ PASS');
 // R808: the win shot in the smoke run waited 1.5s (+0.35s inside shot()) while win() leaves the battle 1.9s after the win, so the phone shot showed the field with one letter 「B」 (mobile-52).
 {const sm=fs.readFileSync(path.join(__dirname,'smoke_v5.cjs'),'utf8'),wait=Number((sm.match(/call\('debugWin'\); await sleep\((\d+)\)/)||[])[1]),inShot=Number((sm.match(/const shot = async \(name, note\) => \{\s*await sleep\((\d+)\)/)||[])[1]);
  const back=Number((html.match(/function win\(\)\{[\s\S]*?later\(\(\)=>\{g\.battle=null;screen\('field'\);[\s\S]*?\},(\d+)\);\}/)||[])[1]);
  assert(wait>0&&inShot>0&&back>0,'R808: found the smoke win wait ('+wait+'), the shot wait ('+inShot+') and the return to the field ('+back+')');
  assert(wait+inShot+500<=back,'R808: the win shot comes at least 0.5s before the battle screen closes ('+(wait+inShot)+'ms vs '+back+'ms)');
  assert(/the win shot came after the battle screen closed/.test(sm),'R808: the smoke run fails if the win shot misses the battle screen');}
 result.push('R808: 戦いに勝った時のスクショを、戦いの画面が閉じる前に撮る PASS');
 // R732: the store was 13 rows while the other rooms are 14, so its floor ended higher and a dark band sat under it (mobile-27).
 {const r=await runtime();const M=r.g.GAME_DATA.maps,st=M.store,door=st.portals[0],town=M.town.objects.find(o=>o.enter==='store');
  for(const id of ['room','electric','minamo_library','minamo_friend'])assert.equal(st.h,M[id].h,'R732: the store is as tall as '+id);
  assert(Math.abs(door.y-(st.h-0.8))<1e-9,'R732: the door sits on the bottom row like my room');assert.equal(st.spawn[1],st.h-3,'R732: the spawn stands above the door');
  assert.deepEqual(town.arrival,st.spawn,'R732: entering from the town arrives at the spawn');
  for(const id of ['bin','storeplant','storeboxes'])assert(st.objects.find(o=>o.id===id).y>=st.h-1.6,'R732: '+id+' stays in the bottom row');
  r.tick();r.start();r.tick(1000);assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();r.g.debugWarp('store',...st.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();
  for(let y=st.spawn[1];y<=door.y-0.5;y+=0.25)assert(!r.g.debugBlocked(st.spawn[0]*48,y*48),'R732: the walk from the spawn to the door is open at y '+y);}
 result.push('R732: コンビニを、ほかの部屋と同じ14行の高さにした PASS');
 // R733: the four tower floors were 13 rows while the other rooms are 14, so the floor ended higher on screen and a dark band sat under it.
 {const r=await runtime();const M=r.g.GAME_DATA.maps,ids=['tower1','tower2','tower3','tower_roof'],low={tower1:['tw1_crt','tw1_floppy'],tower2:['tw2_rack','tw2_pipe'],tower3:['tw3_column','tw3_cable'],tower_roof:['twr_cloud2','twr_fan']};
  for(const id of ids){const m=M[id];assert.equal(m.h,M.room.h,'R733: '+id+' is as tall as my room');assert.equal(m.tiles.length,m.h,'R733: '+id+' has a grid row for every row');
   assert.equal(m.spawn[1],m.h-3,'R733: '+id+' spawn stands three rows above the bottom like the store');
   for(const c of m.cells.filter(c=>c.warp))assert.deepEqual(c.at,M[c.warp].spawn,'R733: the pad on '+id+' lands on the spawn of '+c.warp);
   for(const o of low[id].map(x=>m.objects.find(q=>q.id===x)))assert(o.y>=m.h-1.6&&o.y<=m.h-0.3,'R733: '+o.id+' stays in the bottom row');}
  const p=M.tower1.portals[0];assert(Math.abs(p.y-(M.tower1.h-0.8))<1e-9,'R733: the そとへ plate sits on the bottom row like the store door');
  assert.deepEqual(M.neon.objects.find(o=>o.enter==='tower1').arrival,M.tower1.spawn,'R733: the cloud gate arrives at the tower spawn');
  r.tick();r.start();r.tick(1000);assert(r.g.debugStartChapter(4));while(r.g.dialogue)r.dialogue();
  for(const id of ids){const m=M[id];r.g.debugWarp(id,...m.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();const ht=r.g.hudTop;
   assert.equal(-r.g.camera.y,ht+12,'R733: '+id+' starts 12px under the HUD line like my room');assert(ht+12+m.h*48<=960-80,'R733: '+id+' last row stays above the lowest 80px');}
  r.g.debugWarp('tower1',...M.tower1.spawn);r.tick(16);for(let y=M.tower1.spawn[1];y<=p.y-0.5;y+=0.25)assert(!r.g.debugBlocked(5*48,y*48),'R733: the walk from the spawn to the plate is open at y '+y);}
 result.push('R733: 塔の4つの階を、ほかの部屋と同じ14行の高さにした PASS');
 // R734: the net cafe was 13 rows while the other rooms and the tower are 14, so its floor ended higher and a dark band sat under it.
 {const r=await runtime();const M=r.g.GAME_DATA.maps,m=M.neon_cafe,door=m.portals[0];
  for(const id of ['room','store','tower1'])assert.equal(m.h,M[id].h,'R734: the cafe is as tall as '+id);
  assert(Math.abs(door.y-(m.h-0.8))<1e-9,'R734: the そとへ plate sits on the bottom row like the store door');assert.equal(m.spawn[1],m.h-3,'R734: the spawn stands three rows above the bottom like the store');
  assert.deepEqual(M.neon.objects.find(o=>o.enter==='neon_cafe').arrival,m.spawn,'R734: entering from the city arrives at the spawn');
  r.tick();r.start();r.tick(1000);assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();r.g.debugWarp('neon_cafe',...m.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();
  const ht=r.g.hudTop;assert.equal(-r.g.camera.y,ht+12,'R734: the cafe starts 12px under the HUD line like my room');assert(ht+12+m.h*48<=960-80,'R734: the last row stays above the lowest 80px');
  for(let y=m.spawn[1];y<=door.y-0.5;y+=0.25)assert(!r.g.debugBlocked(m.spawn[0]*48,y*48),'R734: the walk from the spawn to the door is open at y '+y);}
 result.push('R734: ネットカフェを、ほかの部屋と同じ14行の高さにした PASS');
 // R735: the capsule hotel was 13 rows while the other rooms, the net cafe and the tower are 14, so its floor ended higher and a dark band sat under it.
 {const r=await runtime();const M=r.g.GAME_DATA.maps,m=M.neon_capsule,door=m.portals[0];
  for(const id of ['room','store','neon_cafe','tower1'])assert.equal(m.h,M[id].h,'R735: the capsule hotel is as tall as '+id);
  assert(Math.abs(door.y-(m.h-0.8))<1e-9,'R735: the そとへ plate sits on the bottom row like the cafe door');assert.equal(m.spawn[1],m.h-3,'R735: the spawn stands three rows above the bottom like the cafe');
  assert.deepEqual(M.neon.objects.find(o=>o.enter==='neon_capsule').arrival,m.spawn,'R735: entering from the city arrives at the spawn');
  r.tick();r.start();r.tick(1000);assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();r.g.debugWarp('neon_capsule',...m.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();
  const ht=r.g.hudTop;assert.equal(-r.g.camera.y,ht+12,'R735: the hotel starts 12px under the HUD line like my room');assert(ht+12+m.h*48<=960-80,'R735: the last row stays above the lowest 80px');
  for(let y=m.spawn[1];y<=door.y-0.5;y+=0.25)assert(!r.g.debugBlocked(m.spawn[0]*48,y*48),'R735: the walk from the spawn to the door is open at y '+y);}
 result.push('R735: カプセルホテルを、ほかの部屋と同じ14行の高さにした PASS');
 // R736: the stadium was 13 rows while the other rooms, the net cafe, the capsule hotel and the tower are 14, so its floor ended higher and a dark band sat under it.
 {const r=await runtime();const M=r.g.GAME_DATA.maps,m=M.neon_stadium,door=m.portals[0];
  for(const id of ['room','store','neon_cafe','neon_capsule','tower1'])assert.equal(m.h,M[id].h,'R736: the stadium is as tall as '+id);
  assert(Math.abs(door.y-(m.h-0.8))<1e-9,'R736: the そとへ plate sits on the bottom row like the cafe door');assert.equal(m.spawn[1],m.h-3,'R736: the spawn stands three rows above the bottom like the cafe');
  assert.deepEqual(M.neon.objects.find(o=>o.enter==='neon_stadium').arrival,m.spawn,'R736: entering from the city arrives at the spawn');
  r.tick();r.start();r.tick(1000);assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();r.g.debugWarp('neon_stadium',...m.spawn);r.tick(32);while(r.g.dialogue)r.dialogue();
  const ht=r.g.hudTop;assert.equal(-r.g.camera.y,ht+12,'R736: the stadium starts 12px under the HUD line like my room');assert(ht+12+m.h*48<=960-80,'R736: the last row stays above the lowest 80px');
  for(let y=m.spawn[1];y<=door.y-0.5;y+=0.25)assert(!r.g.debugBlocked(m.spawn[0]*48,y*48),'R736: the walk from the spawn to the door is open at y '+y);}
 result.push('R736: スタジアムを、ほかの部屋と同じ14行の高さにした PASS');
 // R712: the friend's lower floor under the rug was empty (mobile-31); a bookshelf stands in the lower left corner and a bin in the lower right one,
 // inside the walls, below the table and the plant, off the rug and the spawn-to-door column, and the walk to the door stays open.
 // R729: the friend house was 13 rows while my room, the library and the electric back room are 14, so its floor ended higher on screen (mobile-31).
 {const r=await runtime();const M=r.g.GAME_DATA.maps,mf=M.minamo_friend,door=mf.portals[0],town=M.minamo.objects.find(o=>o.enter==='minamo_friend');
  for(const id of ['room','electric','minamo_library'])assert.equal(mf.h,M[id].h,'R729: the friend house is as tall as '+id);
  assert(Math.abs(door.y-(mf.h-0.8))<1e-9,'R729: the door sits on the bottom row like the library and the electric back room');assert.equal(mf.spawn[1],mf.h-3,'R729: the spawn stands above the door');
  assert.deepEqual(town.arrival,mf.spawn,'R729: entering from the town arrives at the spawn');
  for(const id of ['mf_shelf','mf_bin'])assert(mf.objects.find(o=>o.id===id).y>=mf.h-1,'R729: '+id+' stays in the bottom corner');
  result.push('R729: the friend house is 14 rows like the other rooms, with its door, spawn, shelf and bin one row lower PASS');}
 {const r=await runtime();r.tick();const mf=r.g.GAME_DATA.maps.minamo_friend,objs=mf.objects,[sx,sy]=mf.spawn,door=mf.portals[0];
  const sh=objs.find(o=>o.id==='mf_shelf'),bin=objs.find(o=>o.id==='mf_bin'),rug=objs.find(o=>o.id==='mf_rug');
  assert(sh&&sh.kind==='interior'&&sh.frame===2,'R712: a bookshelf stands in the friend house');assert(bin&&bin.kind==='props'&&bin.frame===14,'R712: a bin stands in the friend house');
  for(const o of [sh,bin]){assert(o.x*48-o.w/2>=20&&o.x*48+o.w/2<=mf.w*48-20,'R712: '+o.id+' stays inside the side walls');assert(o.y<=mf.h-0.3,'R712: '+o.id+' stays above the bottom wall');
   assert(Math.abs(o.x-sx)*48>=o.w/2+24&&Math.abs(o.x-door.x)*48>=o.w/2+24,'R712: '+o.id+' stays off the spawn-to-door column');
   assert(Math.abs(o.x-rug.x)*48>=(o.w+rug.w)/2,'R712: '+o.id+' stays off the rug');
   for(const q of objs.filter(q=>q!==o&&!q.floor&&q.collider!==false))assert(Math.abs(q.x-o.x)*48>=(q.w+o.w)/2||Math.abs(q.y-o.y)*48>=o.h,'R712: '+o.id+' does not sit on '+q.id);}
  r.start();r.tick(1000);assert(r.g.debugStartChapter(2));while(r.g.dialogue)r.dialogue();r.g.debugWarp('minamo_friend',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();
  for(let y=sy;y<=door.y-0.5;y+=0.25)assert(!r.g.debugBlocked(sx*48,y*48),'R712: the walk from the spawn to the door is open at y '+y);}
 result.push('R712: 友達の家のラグの下の空いた床に本棚とごみ箱を置き、壁とラグにかからず、出口への道はふさがらない PASS');
 // R681: my room's lower floor was empty (mobile-26), so a second plant stands in the lower left corner and a bin in the lower right one, off the stairs, the exit plate and the cushion.
 {const r=await runtime();r.tick();const rm=r.g.GAME_DATA.maps.room,objs=rm.objects,door=rm.portals[0];
  const sh=objs.find(o=>o.id==='plant2'),bin=objs.find(o=>o.id==='roombin'),stairs=objs.find(o=>o.id==='stairs'),cushion=objs.find(o=>o.id==='cushion');
  assert(sh&&sh.kind==='interior'&&sh.frame===13,'R681: a second plant stands in the lower left corner of my room');
  assert(bin&&bin.kind==='props'&&bin.frame===14,'R681: a bin stands in the lower right corner');
  const [plx,ply]=door.plate,pl=plx*48-26,pr=pl+[...door.sign].length*24+58;
  for(const o of [sh,bin]){const l=o.x*48-o.w/2,rr=o.x*48+o.w/2,top=o.y*48-o.h,foot=o.y*48;
   assert(l>=0&&rr<=rm.w*48&&foot<=(rm.h-1)*48,'R681: '+o.id+' stays inside the room');
   assert(Math.abs(o.x-door.x)*48>=o.w/2+24,'R681: '+o.id+' stays off the column down to the door');
   assert(rr<=stairs.x*48-stairs.w/2||l>=stairs.x*48+stairs.w/2,'R681: '+o.id+' stays clear of the stairs');
   assert(rr<=pl||l>=pr||foot<=ply*48-17||top>=ply*48+17,'R681: '+o.id+' does not cover the exit plate');
   for(const q of objs.filter(q=>q!==o&&!q.floor&&q.collider!==false))assert(Math.abs(q.x-o.x)*48>=(q.w+o.w)/2||Math.abs(q.y-o.y)*48>=40,'R681: '+o.id+' does not sit on '+q.id);}
  assert(Math.abs(bin.x-cushion.x)*48>=bin.w/2+12,'R681: the bin leaves the cushion reachable from below');
  r.start();r.tick(1000);assert(r.g.debugStartChapter(1));while(r.g.dialogue)r.dialogue();
  r.g.debugWarp('room',5,10);r.tick(32);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'room');
  r.imageLog.length=0;r.tick(16);assert(r.imageLog.some(u=>String(u).includes('assets/interior/interior_r3_c1.png')&&r.imageLog.filter(u=>String(u).includes('assets/interior/interior_r3_c1.png')).length>=2),'R681: both plants are drawn');assert(r.imageLog.some(u=>String(u).includes('assets/props/props_r3_c2.png')),'R681: the bin is drawn');
  r.g.debugWarp('room',cushion.x-1,cushion.y);r.g.debugFace(2);r.tick(16);r.click('talk-btn');assert(r.g.dialogue&&r.g.dialogue.lines.some(l=>l[1].includes('ふかふか')),'R681: the cushion can still be checked from its left');while(r.g.dialogue)r.dialogue();}
 result.push('R681: 自分の部屋の下の空いた床に、鉢植えとごみ箱を階段と出口の札をふさがずに置く PASS');
 // R683: arriving in ミナモ by bus, the friend's house stood half cut by the left edge of the screen. Every building is now either fully in the arrival view or fully out of it.
 {const g=(await runtime()).g,m=g.GAME_DATA.maps.minamo,[sx,sy]=m.spawn,left=sx*48-270,right=sx*48+270,top=Math.min(sy*48-480,m.h*48-960);
  for(const o of m.objects.filter(o=>o.kind==='buildings'&&o.y*48>top&&o.y*48-o.h<top+960)){const l=o.x*48-o.w/2,r=o.x*48+o.w/2;assert(r<=left||l>=right||(l>=left&&r<=right),'R683: '+o.id+' is not cut by the edge of the arrival view '+JSON.stringify([l,r,left,right]));}
  const house=m.objects.find(o=>o.id==='minamo_friend'),out=g.GAME_DATA.maps.minamo_friend.portals.find(p=>p.to==='minamo');assert(house.x*48+house.w/2<=left,'R683: the friend house is out of the arrival view');
  assert(Math.abs(out.at[0]-house.x)<.01&&out.at[1]>house.y,'R683: leaving the friend house puts you just below its door');
  const tree=m.objects.find(o=>o.id==='minamo_tree7');assert(tree.x*48-tree.w/2>=left&&tree.x*48+tree.w/2<=right,'R683: the cherry tree in the house\'s old place is fully on screen');
  assert(tree.x*48-tree.w/2>=house.x*48+house.w/2,'R683: the cherry tree does not overlap the house');
  assert.equal(m.tiles[Math.floor(tree.y)][Math.floor(tree.x)],'.','R683: the cherry tree stands on the grass');}
 result.push('R683: ミナモに着いた時、ともだちの いえが画面の左端で半分切れない PASS');
 // R730: the capsule hotel's lower half was empty floor under the three capsules (map-neon_capsule); a sofa, a drink machine and a bin stand there,
 // inside the walls, off the column from the spawn to the door, not on each other, and the walk from the spawn to the door stays open.
 {const r=await runtime();r.tick();const cm=r.g.GAME_DATA.maps.neon_capsule,objs=cm.objects,door=cm.portals[0],[sx,sy]=cm.spawn,f=id=>objs.find(o=>o.id===id);
  const sofa=f('ncap_sofa'),vm=f('ncap_vending'),bin=f('ncap_bin');
  assert(sofa&&sofa.kind==='interior'&&sofa.frame===12,'R730: a sofa stands in the capsule hotel');assert(vm&&vm.kind==='props'&&vm.frame===3,'R730: a drink machine stands in the capsule hotel');assert(bin&&bin.kind==='props'&&bin.frame===14,'R730: a bin stands in the capsule hotel');
  for(const o of [sofa,vm,bin]){const l=o.x*48-o.w/2,rr=o.x*48+o.w/2;
   assert(l>=20+8&&rr<=cm.w*48-20-8,'R730: '+o.id+' stands at least 8px off the side walls');assert(o.y<=cm.h-1,'R730: '+o.id+' stays above the bottom wall');
   assert(o.y*48-o.h>=3*48,'R730: '+o.id+' stands below the back wall');assert(o.y>=6,'R730: '+o.id+' fills the lower half');
   assert(Math.abs(o.x-door.x)*48>=o.w/2+24,'R730: '+o.id+' stays off the column down to the door');
   // The drawn pictures must not overlap at all (not only the feet), and the 34px name plate over the machine stays clear of the sofa's feet.
   for(const q of objs.filter(q=>q!==o&&!q.floor)){const ql=q.x*48-q.w/2,qr=q.x*48+q.w/2,qt=q.y*48-q.h,qb=q.y*48;assert(rr<=ql||l>=qr||o.y*48<=qt||o.y*48-o.h>=qb,'R730: '+o.id+' is not drawn over '+q.id);}}
  assert(vm.y*48-vm.h-34>=sofa.y*48,'R730: the name plate over the drink machine stays below the sofa');
  for(const k of ['capsuleVending'])for(const l of r.g.GAME_DATA.dialogue[k])for(const row of l[1].split('\n'))assert([...row].length<=12,'R730: '+k+' rows fit the dialogue box: '+row);
  r.start();r.tick(1000);assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();r.g.debugWarp('neon_capsule',sx,sy);r.tick(32);while(r.g.dialogue)r.dialogue();assert.equal(r.g.map,'neon_capsule');
  for(let y=sy;y<=door.y-0.3;y+=0.25)assert(!r.g.debugBlocked(sx*48,y*48),'R730: the walk from the spawn down to the door is open at y '+y);
  r.g.debugWarp('neon_capsule',vm.x+1.2,vm.y-0.3);r.g.debugFace(1);r.tick(16);r.click('talk-btn');
  assert(r.g.dialogue&&r.g.dialogue.lines.some(l=>l[1].includes('ランキング')),'R730: the drink machine can be checked facing left from its right side');while(r.g.dialogue)r.dialogue();
  assert(r.g.GAME_DATA.dialogue.capsuleVending.every(l=>l[1].split('\n').length<=3),'R730: each line of the drink machine fits in three rows');
  r.g.debugWarp('neon_capsule',sx,door.y-0.6);r.key('ArrowDown');for(let i=0;i<120&&r.g.map==='neon_capsule';i++)r.tick(16);r.key('ArrowDown',true);r.tick(16);assert.equal(r.g.map,'neon','R730: walking down from above the door leaves for the city');}
 result.push('R730: カプセルホテルの下の空いた床に、ソファと自販機とごみ箱を出口への道をふさがずに置く PASS');
 // R895: a stairs exit's plate set beside the stairs (plate) draws ← when it is right of the exit and → when left (drawField).
 // Each such plate stands just beside its stairs picture, on the side its arrow points from, level with the stairs, and not over them.
 {const r=await runtime();r.tick();let n=0;
  assert(html.includes("label(p.plate?(px>p.x?'←':'→'):'↓'"),'R895: the plate beside the stairs draws its arrow toward the exit');
  for(const [id,m] of Object.entries(r.g.GAME_DATA.maps))for(const p of (m.portals||[]).filter(p=>p.plate&&p.sign)){n++;
   const st=m.objects.find(o=>o.id==='stairs'&&Math.abs(o.x-p.x)<=1&&Math.abs(o.y-p.y)<=1.5);assert(st,'R895: the plate on '+id+' belongs to a stairs exit');
   const [px,py]=p.plate,l=px*48-26,rr=l+Math.max(...[p.sign,{'そとへ':'外へ','うえへ':'上へ','したへ':'下へ'}[p.sign]||p.sign].map(t=>[...t].length*24+58))/* both mode words (R343) */,sl=st.x*48-st.w/2,sr=st.x*48+st.w/2,cy=py*48;
   if(px>p.x){assert(l>=sr&&l-sr<=48,'R895: the ← plate on '+id+' starts just right of the stairs (gap '+(l-sr)+'px)');}
   else{assert(rr<=sl&&sl-rr<=48,'R895: the → plate on '+id+' ends just left of the stairs (gap '+(sl-rr)+'px)');}
   assert(cy>=st.y*48-st.h&&cy<=st.y*48,'R895: the plate on '+id+' is level with its stairs');assert(Math.abs(cy-p.y*48)<=48,'R895: the plate on '+id+' sits within one tile of the exit height');}
  assert(n>=1,'R895: the own room has a plate beside its stairs');}
 result.push('R895: 自分の部屋の「← 外へ」の札は階段の右横にあり、矢印が階段を指す PASS');
 // R1148: the glitch crow's picture looks right (toward ソラ and the window), so in battle it is drawn mirrored to face RYOSEI on the left.
 {const ch1=fs.readFileSync(path.join(root,'data','ch1.js'),'utf8');
  assert(/crow:\{name:'グリッチカラス',frame:1,flip:true/.test(ch1),'R1148: the crow is marked flip:true');
  assert(html.includes("sprite(def.art||'enemies',eFrame,270,eY,eW,ep.h,enemyName(def),def.flip)"),'R1148: the battle enemy sprite takes def.flip');
  assert(html.includes('calmBacking(eArt,eFrame,def.color[0],def.flip)'),'R1148: the calm backing is mirrored with the enemy');
  result.push('R1148: グリッチカラスは戦いで左右を返して描かれ、左の RYOSEI の方を向く PASS');}
 // R1202: near a 45-degree diagonal the quest arrow keeps its last direction instead of flipping between ↑ and → each step; away from the diagonal it still turns.
 {const s=(html.match(/let lastArrow='';\nfunction arrowTo\(x,y\)\{.*/)||[''])[0];assert(s,'R1202: arrowTo() keeps lastArrow');
  const g={x:0,y:0},arrowTo=new Function('g','TILE',s+'\nreturn arrowTo;')(g,48);
  assert.equal(arrowTo(5,-4.8),'→','R1202: a little more right than up points right');
  assert.equal(arrowTo(4.8,-5),'→','R1202: just past the diagonal it keeps →');
  assert.equal(arrowTo(5,-5.2),'→','R1202: still near the diagonal it keeps →');
  assert.equal(arrowTo(3,-6),'↑','R1202: clearly more up than right turns to ↑');
  assert.equal(arrowTo(5,-4.9),'↑','R1202: back near the diagonal it keeps ↑ though a little more right');
  assert.equal(arrowTo(-5,4.9),'←','R1202: a kept arrow that points the wrong way is dropped');
  assert.equal(arrowTo(0.5,0.5),'','R1202: next to the goal there is no arrow');
  assert.equal(arrowTo(4.9,-5),'↑','R1202: after no arrow the plain rule is used');
  result.push('R1202: 目標の矢印は斜め45度の近くで向きを保ち、↑と→が歩くたびに入れ替わらない PASS');}
 // R1218: the whale summon's flash label follows the mode like the other learning words (SPEC_V7_MANABU.md 9).
 {assert(html.includes("label(menuLabel('HP保存','HP ほぞん'),270,summonNameY()+45"),'R1218: the whale label uses menuLabel');
  assert(!html.includes("label('HP ほぞん'"),'R1218: no kids-only whale label is left');
  result.push('R1218: サーバークジラの「HP保存」の札は、おとなモードでは漢字で出る PASS');}
 // R1372: the chapter line and the hint under it on the title are one see-through plate; edge-to-edge plates left a 1px light seam when the stage is scaled.
 {assert(html.includes('#title-actions.with-hint>#title-caption{position:relative;z-index:1;background:none}'),'R1372: with a hint, the chapter line has no plate of its own and sits on top');
  assert(html.includes('#title-actions.with-hint>#title-hint{margin-top:calc(-16px - 1.65em);padding-top:calc(6px + 1.65em);border-radius:10px}'),'R1372: the hint plate reaches up behind the chapter line and its words stay where they were');
  assert(/\.title-actions\.with-hint\{[^}]*gap:12px/.test(html)&&/\.caption\{[^}]*line-height:1\.65;[^}]*padding:2px 10px/.test(html),'R1372: the reach (12px gap + 1.65em + 4px) matches the caption size');
  result.push('R1372: タイトルの章の行と案内は1枚の板で、縮小してもすき間の線が出ない PASS');}
 // R1467: 戦いに勝った後、窓の右下に点滅する▼が出て、次の文で消える。
 {const r=await runtime();r.tick();r.start();r.tick(1000);assert.equal(r.g.screen,'battle');const el=r.els.get('battle-log');assert(!el.classes.has('won'),'R1467: no ▼ before the win');
  r.g.debugWin();r.tick(16);assert(el.classes.has('won'),'R1467: the win line shows the ▼');
  assert(/\.battle-log\.won::after\{content:"▼";position:absolute;right:18px;bottom:10px;[^}]*animation:wonblink/.test(html),'R1467: the ▼ sits in the lower right of the log and blinks');
  r.tick(2100);result.push('R1467: 戦いに勝った後、コマンドが暗い間も窓の右下に▼が点滅し、先へ進むのが分かる PASS');}
 // R1461: ネオンのミオ（neon_mio）は1章のミオと同じ人なので、きずな mio の守護霊がそばに出る。
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon,mio=m.objects.find(x=>x.id==='neon_mio');
  assert.equal(mio.bondId,'mio','R1461: neon_mio is linked to the mio bond');
  if(!r.g.summons.length)r.g.state.summons=['nao'];r.g.debugWarp('neon',mio.x,mio.y+1.1);r.tick(32);
  const sp=r.g.spirits.find(s=>s.id==='neon_mio');assert(sp,'R1461: ミオ in ネオン has a spirit drawn: '+JSON.stringify(r.g.spirits));
  assert.equal(sp.frame,12,'R1461: it is the mio spirit (frame 12)');
  result.push('R1461: ネオンシティのミオにも、1章のミオと同じ守護霊が出る PASS');}
 // R1462: ネオンの「かずの ひと」にも守護霊が出る。頭の上は数の札なので、守護霊は横に出る。
 {const r=await runtime();r.tick();assert(r.g.debugStartChapter(3));while(r.g.dialogue)r.dialogue();const m=r.g.GAME_DATA.maps.neon;
  if(!r.g.summons.length)r.g.state.summons=['nao'];
  for(const id of ['neon_num1','neon_num2','neon_num3','neon_num4']){const o=m.objects.find(x=>x.id===id);r.g.debugWarp('neon',o.x,o.y+1.1);r.tick(32);
   const sp=r.g.spirits.find(s=>s.id===id);assert(sp,'R1462: '+id+' has a spirit drawn: '+JSON.stringify(r.g.spirits));
   assert.notEqual(sp.side,0,'R1462: '+id+' spirit is not over the head (the number sign is there)');assert.equal(sp.stage,'gray','R1462: '+id+' spirit is gray');}
  {const o=m.objects.find(x=>x.id==='neon_num2');r.g.debugWarp('neon',o.x+1.5,o.y+1.4);r.tick(32);const a=r.g.spirits.find(s=>s.id==='neon_num4'),b=r.g.spirits.find(s=>s.id==='neon_painter');
   if(a&&b)assert(Math.abs(a.x-b.x)>=68||Math.abs(a.y-b.y)>=68,'R1462: the ランク 99位 spirit and the painter spirit halos do not run into one: '+JSON.stringify([a,b]));}
  result.push('R1462: ネオンシティの「かずの ひと」4人にも、灰色の守護霊が横に出て、近くの人の守護霊と重ならない PASS');}
 await require('./test_outgame.cjs')({runtime,result,assert,html,root});
 fs.mkdirSync(path.join(root,'verification'),{recursive:true});fs.writeFileSync(path.join(root,'verification','node-results.txt'),result.join('\n')+'\n');
 console.log(result.join('\n'));
})().catch(error=>{console.error(error);process.exitCode=1});
