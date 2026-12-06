const $=id=>document.getElementById(id);
const canvas=$('frame'),g=canvas.getContext('2d',{alpha:false});
// Each palette is built the same way: a dark, low-chroma background that steps back, so the
// snow reads as snow and the tree is the only saturated mass in the frame. Only 雪白冬青 is
// light — it uses a frost blue instead of cream so the flakes still show.
const themes={
    '姜饼棕':{sky:'#14262C',tree:'#2F7A50',light:'#F2C14E',ribbon:'#C8102E'},
    '雪白冬青':{sky:'#8FB2C9',tree:'#2C6E49',light:'#B88A1E',ribbon:'#C8102E'},
    '勃艮第红金':{sky:'#190E16',tree:'#C24A60',light:'#FFD08A',ribbon:'#1E4A3A'},
    '雪夜银蓝':{sky:'#0F1730',tree:'#7C8FB8',light:'#EAF0FF',ribbon:'#2B3668'},
    '烛光香槟':{sky:'#1E1714',tree:'#D9B48A',light:'#FFF0C4',ribbon:'#8E2B3C'}
};
let theme={...themes['姜饼棕']},scene=null,media=[],elapsed=0,playing=false,busy=false;
let start=0,loading=false;


const mediaAt=14, mediaSeconds=4;
const total=()=>20+media.length*mediaSeconds;
function fadeIn(t,start,duration){
    const u=Math.min(1,Math.max(0,(t-start)/duration));return u*u*(3-2*u);
}
const status=text=>{$('status').textContent=text};
function selectTheme(next){
    theme={...next};scene=buildScene(theme);
    for(const [key,value] of Object.entries(theme))$(key).value=value;
    for(const b of $('presets').children)b.setAttribute('aria-pressed',String(Object.keys(theme).every(k=>theme[k].toLowerCase()===themes[b.textContent][k].toLowerCase())));
    draw(elapsed);
}
for(const [name,preset] of Object.entries(themes)){
    const b=document.createElement('button');b.textContent=name;b.onclick=()=>selectTheme(preset);$('presets').append(b);
}
for(const [id,title] of Object.entries({sky:'背景',tree:'枝叶',light:'铃铛与金边',ribbon:'丝带'})){
    const l=document.createElement('label'),input=document.createElement('input');
    input.type='color';input.id=id;input.oninput=()=>selectTheme({...theme,[id]:input.value});
    l.append(input,title);$('colors').append(l);
}
function lettering(accent=false){
    const [r,g,b]=rgb(theme.sky);return .21*r+.72*g+.07*b>145?(accent?'#715b25':'#263e32'):(accent?theme.light:'#fff1db');
}
function fit(text,y,size,max=470,color=lettering(),family='Georgia,SimSun,serif'){
    g.font=size+'px '+family;
    if(g.measureText(text).width>max)g.font=(size*max/g.measureText(text).width)+'px '+family;
    g.fillStyle=color;g.fillText(text,W/2,y);
}
function wrap(text,width){
    const lines=[];
    for(const paragraph of text.split(/\r?\n/)){
        let line='';for(const ch of paragraph){if(line&&g.measureText(line+ch).width>width){lines.push(line);line=''}line+=ch}
        lines.push(line);
    }return lines;
}
function paintLetter(){
    const wish=$('wish').value.trim(),signature=$('sender').value.trim();
    let size=21,lines;
    do{g.font=size+'px SimSun,serif';lines=wrap(wish,448);if(lines.length*(size+7)<=116||size<=13)break;size--}while(true);
    // Keep intentional line breaks unless they would push the signature off the card.
    if(lines.length*(size+7)>116)lines=wrap(wish.replace(/\s+/g,' '),448);
    const top=817-(lines.length-1)*(size+7)/2;
    lines.forEach((line,i)=>fit(line,top+i*(size+7),size));
    if(signature)fit('—  '+signature,Math.max(875,top+(lines.length-1)*(size+7)+37),16,425,lettering(true));
}
function mediaFrame(m){
    const el=m.el,vw=el.videoWidth||el.naturalWidth,vh=el.videoHeight||el.naturalHeight;
    if(!vw||!vh)return;
    const scale=Math.min(350/vw,340/vh),w=vw*scale,h=vh*scale,x=(W-w)/2,y=435-h/2;
    g.fillStyle='#f5ead3';g.shadowColor='#050609';g.shadowBlur=20;g.fillRect(x-5,y-5,w+10,h+16);g.shadowBlur=0;
    g.drawImage(el,x,y,w,h);
}
function draw(t){
    g.setTransform(2,0,0,2,0,0);g.textAlign='center';paintTree(g,scene,theme,t);
    const name=$('recipient').value.trim();
    const textOpacity=fadeIn(t,spiralSeconds,2.4);
    g.save();g.globalAlpha=textOpacity;
    fit('Merry Christmas',140,52,455,lettering(),'Georgia,serif');

    fit(name?'致  '+name:'圣 诞 快 乐',192,24,440,lettering(true));
    g.restore();
    const slot=Math.floor((t-mediaAt)/mediaSeconds),item=media[slot];
    const slotTime=t-mediaAt-slot*mediaSeconds;
    for(const m of media){
        if(m.kind!=='video')continue;
        if(m!==item){if(!m.el.paused)m.el.pause();continue}
        const local=slotTime%m.el.duration;
        if(Number.isFinite(local)&&!m.el.seeking&&Math.abs(m.el.currentTime-local)>(playing?.32:.04))m.el.currentTime=local;
        if(playing&&m.el.paused)m.el.play().catch(()=>{});else if(!playing&&!m.el.paused)m.el.pause();
    }
    if(item){g.save();g.globalAlpha=Math.min(1,slotTime*3,(mediaSeconds-slotTime)*3);mediaFrame(item);g.restore()}

    g.save();g.globalAlpha=textOpacity;paintLetter();g.restore();
    $('seek').max=total();$('seek').value=t;$('time').value=Math.floor(t)+' / '+total()+'s';
}
function stop(){
    playing=false;$('play').textContent=elapsed>=total()?'重播':'继续';for(const m of media)if(m.kind==='video')m.el.pause();
}
function begin(t){
    elapsed=t;start=performance.now()-t*1000;playing=true;$('play').textContent='暂停';draw(t);
}
function tick(now){
    if(playing){
        elapsed=Math.min(total(),(now-start)/1000);draw(elapsed);
        if(elapsed>=total()){stop();if(recorder?.state==='recording')recorder.stop()}
    }
    requestAnimationFrame(tick);
}
let recorder=null;
$('play').onclick=()=>{if(playing)stop();else begin($('play').textContent==='播放'||elapsed>=total()?0:elapsed)};
$('seek').oninput=()=>{stop();elapsed=+$('seek').value;$('play').textContent='继续';draw(elapsed)};
for(const id of ['recipient','sender','wish'])$(id).oninput=()=>{stop();elapsed=total()-1;draw(elapsed)};
function updateList(){
    $('items').replaceChildren();
    media.forEach((m,i)=>{
        const li=document.createElement('li'),b=document.createElement('button');
        li.append((i+1)+'. '+m.name);b.textContent='移除';
        b.onclick=()=>{stop();m.el.pause?.();m.el.removeAttribute('src');m.el.load?.();URL.revokeObjectURL(m.url);media.splice(i,1);updateList();elapsed=total()-1;draw(elapsed)};
        li.append(b);$('items').append(li);
    });
}
function readAsset(file){
    const kind=file.type.startsWith('video/')?'video':'image',url=URL.createObjectURL(file);
    const el=kind==='video'?document.createElement('video'):new Image();
    return new Promise((resolve,reject)=>{
        const event=kind==='video'?'loadeddata':'load';
        const timer=setTimeout(()=>finish(false),15000);
        function finish(ok){
            clearTimeout(timer);el.removeEventListener(event,success);el.removeEventListener('error',fail);
            if(ok){resolve({kind,url,name:file.name,el});return}
            el.removeAttribute('src');URL.revokeObjectURL(url);reject(new Error(file.name));
        }
        const success=()=>finish(kind!=='video'||(Number.isFinite(el.duration)&&el.duration>0)),fail=()=>finish(false);
        el.addEventListener(event,success);el.addEventListener('error',fail);
        if(kind==='video'){el.muted=true;el.loop=true;el.playsInline=true;el.preload='auto';el.onseeked=()=>{if(!playing)draw(elapsed)}}
        el.src=url;
    });
}
$('files').onchange=async e=>{
    const files=[...e.target.files];e.target.value='';if(!files.length)return;
    stop();loading=true;lock(true);status('正在读取素材…');const failed=[],first=media.length;
    try{for(const f of files){try{media.push(await readAsset(f))}catch{failed.push(f.name)}}}
    finally{loading=false;lock(false);updateList();elapsed=media.length>first?mediaAt+first*mediaSeconds+1:total()-1;draw(elapsed);
        status(failed.length?'无法读取：'+failed.join('、'):'已加入 '+(media.length-first)+' 份素材，可播放预览。')}
};
function lock(on){for(const id of ['editor','movie','photo','play','seek'])$(id).disabled=on}
function save(blob,ext){
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
    a.download='冬夜来信-'+($('recipient').value.trim()||'圣诞快乐').replace(/[\\/:*?"<>|]/g,'')+'.'+ext;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
$('photo').onclick=()=>canvas.toBlob(b=>{if(b){save(b,'png');status('已生成 1080 × 1920 PNG。')}},'image/png');
$('movie').onclick=()=>{
    if(busy||loading)return;
    if(!canvas.captureStream||!window.MediaRecorder){status('此浏览器无法导出视频，请用 Edge 或 Chrome 打开。');return}
    stop();busy=true;lock(true);let stream,chunks=[];
    function cleanup(){stream?.getTracks().forEach(t=>t.stop());stop();busy=false;recorder=null;lock(false)}
    try{
        const type=['video/mp4;codecs=avc1.42E028','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
        if(!type)throw Error('没有可用的视频编码器');
        elapsed=0;draw(0);stream=canvas.captureStream(30);
        recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:10000000});
        recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
        recorder.onerror=()=>{if(recorder)recorder.onstop=null;cleanup();status('编码失败，请使用 Edge 或 Chrome 重试。')};
        recorder.onstop=()=>{const blob=new Blob(chunks,{type});cleanup();if(!blob.size){status('视频为空，请重试。');return}save(blob,type.includes('mp4')?'mp4':'webm');status('已生成高清视频。')};
        recorder.start();begin(0);status('正在导出，请保持此窗口可见，约 '+total()+' 秒。');
    }catch(err){cleanup();status('视频导出失败：'+err.message)}
};
selectTheme(theme);requestAnimationFrame(tick);



