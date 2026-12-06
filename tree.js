// The tree, its ornaments and the snowfall share a 540 × 960 scene.
const W=540,H=960;
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
function tint(a,b,t){return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')'}
function layer(paint){
    const c=document.createElement('canvas');c.width=2*W;c.height=2*H;
    const g=c.getContext('2d');g.scale(2,2);paint(g);return c;
}
// Light sources add to what is behind them and fall off the way real glare does:
// a hot core, a short shoulder, then a long faint tail. Sprites are built at 2× so the
// 1080-wide export stays crisp.
const falloff=[[0,1],[.1,.72],[.24,.36],[.45,.14],[.7,.04],[1,0]];
function glowSprite(color,r){
    const R=Math.ceil(r*2),c=document.createElement('canvas');c.width=c.height=2*R;
    const x=c.getContext('2d'),[cr,cg,cb]=rgb(color),grad=x.createRadialGradient(R,R,0,R,R,R);
    for(const [o,a] of falloff)grad.addColorStop(o,'rgba('+cr+','+cg+','+cb+','+a+')');
    x.fillStyle=grad;x.fillRect(0,0,2*R,2*R);return c;
}
function glow(g,sprite,x,y,r,alpha,add=true){
    g.save();g.globalCompositeOperation=add?'lighter':'source-over';g.globalAlpha*=alpha;
    g.drawImage(sprite,x-r,y-r,2*r,2*r);g.restore();
}
// Four soft rays around a bright core, for the few lights that catch the eye.
function sparkleSprite(size){
    const c=document.createElement('canvas');c.width=c.height=2*size;
    const x=c.getContext('2d');x.translate(size,size);
    const core=x.createRadialGradient(0,0,0,0,0,size*.36);
    core.addColorStop(0,'rgba(255,253,244,1)');core.addColorStop(.4,'rgba(255,244,208,.5)');core.addColorStop(1,'rgba(255,236,180,0)');
    x.fillStyle=core;x.fillRect(-size,-size,2*size,2*size);
    for(const rot of [0,Math.PI/2]){
        x.save();x.rotate(rot);
        const ray=x.createLinearGradient(-size,0,size,0);
        ray.addColorStop(0,'rgba(255,244,208,0)');ray.addColorStop(.5,'rgba(255,252,240,.95)');ray.addColorStop(1,'rgba(255,244,208,0)');
        x.fillStyle=ray;x.beginPath();x.ellipse(0,0,size,size*.05,0,0,Math.PI*2);x.fill();
        x.restore();
    }
    return c;
}
// Powder snow: fine, dense and soft-edged. `soft` is the share of the radius that stays solid.
function flakeSprite(r,soft){
    const R=Math.ceil(r*2),c=document.createElement('canvas');c.width=c.height=2*R;
    const x=c.getContext('2d'),grad=x.createRadialGradient(R,R,0,R,R,R);
    grad.addColorStop(0,'rgba(255,252,246,1)');grad.addColorStop(1-soft,'rgba(255,252,246,.9)');grad.addColorStop(1,'rgba(255,252,246,0)');
    x.fillStyle=grad;x.fillRect(0,0,2*R,2*R);return c;
}
function mote(g,x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
// Sample tiny highlights on the curved brass surface. No opaque icon behind them.
function bell(g,rand,metal){
    for(let i=0;i<630;i++){
        const u=rand(),a=rand()*Math.PI;
        const radius=2+4*Math.sqrt(u)+4*u**4;
        const x=radius*Math.cos(a),y=-9+16*u+Math.sin(a)*1.9*u;
        const sheen=Math.max(0,Math.cos(a-2.08))**10;
        const light=.45+.34*Math.sin(a)+.21*sheen;
        mote(g,x,y,.24+.33*rand(),tint([54,39,29],metal,light));
    }
    for(let i=0;i<78;i++){
        const a=2*Math.PI*i/78;
        mote(g,10*Math.cos(a),7.4+1.9*Math.sin(a),.36,tint(metal,[255,246,207],.23+.24*Math.cos(a-2)));
    }
    mote(g,0,10,1.55,tint(metal,[106,68,38],.37));
}
function bow(g,rand,theme){
    const velvet=rgb(theme.ribbon);
    g.lineJoin='round';
    for(const side of [-1,1]){
        g.save();g.scale(side,1);
        const loop=new Path2D();
        loop.moveTo(0,-1);loop.bezierCurveTo(6,-7,17,-14,17,-8);
        loop.bezierCurveTo(18,0,12,4,1,2);loop.closePath();
        const tail=new Path2D(),end=side<0?19:15;
        tail.moveTo(0,0);tail.bezierCurveTo(4,3,2,end-8,11,end);
        tail.lineTo(7,end-1);tail.lineTo(6,end+1);tail.bezierCurveTo(-1,12,2,5,-2,2);tail.closePath();
        for(const shape of [tail,loop]){
            g.strokeStyle=theme.light;g.lineWidth=4;g.stroke(shape);
            g.fillStyle=theme.ribbon;g.fill(shape);
            g.save();g.clip(shape);
            for(let i=0;i<280;i++){
                const x=rand()*22-3,y=rand()*37-14;
                mote(g,x,y,.36,tint(velvet,y<-3?[255,225,174]:[78,13,29],rand()*.34));
            }
            g.restore();
        }
        g.restore();
    }
    mote(g,0,0,3,theme.light);
}
// Use a cookie cutter only as a sampling mask. The visible biscuit is entirely made of crumbs.
function cookieBear(g,theme){
    const rand=seeded(1218), mask=document.createElement('canvas');
    mask.width=80;mask.height=100;
    const m=mask.getContext('2d');
    m.translate(40,15);m.beginPath();
    m.moveTo(0,1);
    m.bezierCurveTo(4,1,7,2,9,3);m.bezierCurveTo(14,-6,24,-3,23,5);
    m.bezierCurveTo(23,9,21,11,18,12);m.bezierCurveTo(20,18,17,23,12,26);
    m.bezierCurveTo(17,27,23,23,26,27);m.bezierCurveTo(31,34,22,42,15,39);
    m.bezierCurveTo(14,44,15,49,19,54);m.bezierCurveTo(24,62,14,68,7,63);
    m.quadraticCurveTo(2,59,0,56);m.quadraticCurveTo(-2,59,-7,63);
    m.bezierCurveTo(-14,68,-24,62,-19,54);m.bezierCurveTo(-15,49,-14,44,-15,39);
    m.bezierCurveTo(-22,42,-31,34,-26,27);m.bezierCurveTo(-23,23,-17,27,-12,26);
    m.bezierCurveTo(-17,23,-20,18,-18,12);m.bezierCurveTo(-21,11,-23,9,-23,5);
    m.bezierCurveTo(-24,-3,-14,-6,-9,3);m.bezierCurveTo(-7,2,-4,1,0,1);m.closePath();m.fill();
    m.globalCompositeOperation='destination-out';m.beginPath();m.arc(0,5,1.9,0,Math.PI*2);m.fill();
    const pixels=m.getImageData(0,0,80,100).data;
    const inside=(x,y)=>pixels[(Math.floor(y)*80+Math.floor(x))*4+3]>180;
    g.save();g.rotate(.07);
    g.strokeStyle=theme.light;g.lineWidth=1.25;g.beginPath();g.moveTo(-2.5,0);
    g.quadraticCurveTo(-3,8,0,15);g.quadraticCurveTo(4,6,1,0);g.stroke();
    g.translate(0,11);g.scale(.79,.79);
    for(let y=9;y<82;y+=.53){
        for(let x=10;x<70;x+=.53){
            const px=x+rand()*.48,py=y+rand()*.48;
            if(!inside(px,py))continue;
            const rim=!inside(px+1.5,py+2)||!inside(px-1.5,py-1.5);
            const shade=rand();
            const color=rim?tint([128,69,34],[201,136,69],shade):tint([186,119,60],[246,199,130],shade);
            mote(g,px-40,py-15,.28+.17*rand(),color);
        }
    }
    for(const side of [-1,1]){
        mote(g,side*6.6,14,1.6,'#53321e');
        mote(g,side*6.6-.35,13.6,.38,'#fff0ce');
        for(let i=0;i<23;i++){
            const a=3.55+i*.095;mote(g,side*16+4*Math.cos(a),5+4*Math.sin(a),.68,'#f6dfb2');
        }
        for(let i=0;i<15;i++){
            const u=i/14;mote(g,side*u*4.5,19.8+2*Math.sin(u*Math.PI),.55,'#69402b');
        }
    }
    mote(g,0,18.5,1.8,'#55311d');
    for(const y of [39,46])mote(g,0,y,1.4,'#fff0cc');
    g.translate(0,27);g.scale(.58,.58);bow(g,rand,theme);g.restore();
}
function meadow(g,rand){
    const grass=['#7b8061','#939573','#a9a17b','#767c59','#aea786'];
    g.save();
    const earth=g.createRadialGradient(270,712,1,270,712,157);
    earth.addColorStop(0,'#88805e3a');earth.addColorStop(1,'#88805e00');
    g.translate(0,712);g.scale(1,.13);g.translate(0,-712);
    g.fillStyle=earth;g.fillRect(100,550,340,325);g.restore();
    for(let tuft=0;tuft<83;tuft++){
        const x=270+(rand()+rand()-1)*218,y=710+rand()*17+3*Math.sin(x*.05);
        const length=3+rand()**2*15;
        for(let j=0;j<4+rand()*3;j++){
            const lean=(rand()-.48)*length,h=length*(.4+rand()*.6);
            g.fillStyle=grass[Math.floor(rand()*grass.length)];g.globalAlpha=.42+rand()*.48;
            g.beginPath();g.moveTo(x+j*.6,y);g.quadraticCurveTo(x+j*.6+lean*.22,y-h*.7,x+lean+j*.6,y-h);
            g.quadraticCurveTo(x+j*.6+lean*.33,y-h*.52,x+j*.6+.85,y);g.fill();
        }
    }
    g.globalAlpha=1;
}
const spiralSeconds=6.5;
const starFadeSeconds=.85;
function spiralPoint(h){
    const a=h*Math.PI*12+.8;
    const tip=Math.min(1,h/.055);
    return {x:270+Math.cos(a)*(7+h*145)*tip,
        y:260+434*h+(3+Math.sin(a)*(3+h*19))*tip};
}
function buildScene(theme){
    const rand=seeded(1225),fir=rgb(theme.tree),metal=rgb(theme.light),lights=[];
    // Glare only works by adding light, which washes out on a pale sky. There the same
    // sprites are painted normally, so the gold keeps its colour instead of turning olive.
    const [sr,sg,sb]=rgb(theme.sky),dark=.21*sr+.72*sg+.07*sb<=145;
    const sky=layer(g=>{
        g.fillStyle=theme.sky;g.fillRect(0,0,W,H);
        meadow(g,seeded(734));

    });
    const tree=layer(g=>{
        const branches=[];
        for(let i=0;i<40;i++){
            const h=(i+1)/40,n=7+Math.floor(h*13);
            for(let j=0;j<n;j++){
                const a=j/n*Math.PI*2+i*2.4+rand()*.17,len=(11+139*h**.84)*(.84+.16*rand());
                branches.push({h,level:i,depth:Math.sin(a),dx:Math.cos(a)*len,dy:(Math.sin(a)*.21+.14)*len});
            }
        }
        const accents=[[8,-.40],[14,.56],[20,-.63],[25,.39],[28,.94,true],[31,-.71],[35,.66]];
        for(const [level,side,bear] of accents){
            const width=11+139*((level+1)/40)**.84;
            const candidates=branches.filter(b=>b.level===level&&b.depth>0);
            const branch=candidates.reduce((p,b)=>Math.abs(b.dx/width-side)<Math.abs(p.dx/width-side)?b:p);
            branch.ornament=bear?'cookie':'bell';
        }
        branches.sort((a,b)=>a.level-b.level||a.depth-b.depth);
        const detailing=seeded(2412);
        for(const b of branches){
            const y=256+b.h*431,front=(b.depth+1)/2;
            for(let p=0;p<22;p++){
                const u=p/22,x=270+b.dx*u,cy=y+b.dy*u+Math.sin(u*Math.PI)*8,reach=(1-u*.72)*(4+14*b.h);
                for(const side of [-1,1]){
                    const ex=x+b.dx*.12+side*reach*.72,ey=cy-reach*(.45+rand()*.65);
                    g.strokeStyle=tint(fir,front>.46?[248,241,225]:[6,17,18],front>.46?rand()*.24:rand()*.53);
                    g.lineWidth=.8+rand();g.lineCap='round';g.beginPath();g.moveTo(x,cy);g.lineTo(ex,ey);g.stroke();
                }
            }
        }
        for(const b of branches){
            const y=256+b.h*431;
            if(b.ornament){
                const u=.84,x=270+b.dx*u,anchor=y+b.dy*u+Math.sin(u*Math.PI)*8;
                g.save();g.translate(x,anchor);g.scale(.72+.62*b.h,.72+.62*b.h);
                if(b.ornament==='cookie'){
                    cookieBear(g,theme);g.restore();continue;
                }
                g.rotate(b.dx*.0018);
                for(let j=0;j<20;j++)mote(g,0,j*.72,.54,theme.light);
                g.save();g.translate(0,22);bell(g,detailing,metal);g.restore();
                g.scale(.72,.72);bow(g,detailing,theme);
                g.restore();
            }
        }
        for(let i=0;i<1580;i++){
            const h=rand(),a=rand()*Math.PI*2,r=(6+139*h**.87)*Math.sqrt(rand());
            g.globalAlpha=.13+.7*rand();
            mote(g,270+r*Math.cos(a),263+431*h+Math.sin(a)*r*.16,.35+rand()*.85,i%4?theme.light:'#fff4d9');
        }
        for(let i=0;i<300;i++){
            const h=i/300,a=h*Math.PI*12+.8;
            if(Math.sin(a)>=-.25)lights.push({...spiralPoint(h),h,phase:rand()*7,glint:i%9===0,size:.75+rand()*.85,rate:.9+rand()*1.5,lum:.55+rand()*.45});
        }
    });
    // The garland itself: a soft, uneven bed of warm light along the front of the spiral, so
    // the bulbs sit on a glowing thread instead of floating as separate dots. No crisp line —
    // the individual lights supply the highlights.
    const ribbon=layer(g=>{
        const runs=[];let run=[];
        for(const p of lights){if(run.length&&p.h-run[run.length-1].h>3/300){runs.push(run);run=[]}run.push(p)}
        if(run.length)runs.push(run);
        g.lineCap='round';g.lineJoin='round';g.strokeStyle=theme.light;g.shadowColor=theme.light;
        for(const [width,blur,alpha] of [[9,36,.15],[4.5,20,.18],[1.6,10,.13]]){
            g.lineWidth=width;g.shadowBlur=blur;
            for(const r of runs){
                for(let i=0;i<r.length-1;i+=5){
                    const seg=r.slice(i,i+6);
                    g.globalAlpha=alpha*(.4+.6*(.5+.5*Math.sin(seg[0].h*41)));
                    g.beginPath();seg.forEach((p,k)=>k?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();
                }
            }
        }
    });
    // Three depths of powder snow. The far veil falls behind the tree, the rest in front of it.
    const flakes=[flakeSprite(1.1,.32),flakeSprite(1.9,.4),flakeSprite(2.8,.48),flakeSprite(5.5,.72),flakeSprite(8.5,.8)];
    const snow=[];
    const flurry=(count,front,r0,r1,v0,v1,a0,a1,amp,flutter,drift,sprites,twinkle)=>{
        for(let i=0;i<count;i++){
            snow.push({front,x:rand()*(W+60)-30,y:rand()*(H+60)-30,r:r0+(r1-r0)*rand()**1.7,v:v0+(v1-v0)*rand(),
                a:a0+(a1-a0)*rand(),amp:amp*(.35+rand()),rate:.5+rand()*1.1,phase:rand()*6.283,flutter:flutter*(.4+rand()),
                drift,sprite:flakes[sprites[Math.floor(rand()*sprites.length)]],twinkle});
        }
    };
    flurry(900,false,.5,1.25,7,16,.32,.72,3,0,.55,[0],0);
    flurry(420,true,1,2.4,14,28,.5,.92,6,1.3,1,[1,2],1);
    flurry(70,true,3.2,7.6,30,52,.13,.3,11,2.6,1.55,[3,4],0);
    return {sky,tree,ribbon,lights,snow,dark,
        halo:glowSprite(theme.light,10),core:glowSprite('#fff6dc',3.4),
        aura:glowSprite(theme.light,34),hot:glowSprite('#fffbe9',12),sparkle:sparkleSprite(30)};
}
function snowfall(g,scene,t,front){
    // A light, breathing breeze: the drift never reverses, it only speeds up and settles.
    const breeze=t=>7*t-11*Math.cos(t*.31);
    const span=W+60,tall=H+60;
    g.save();
    for(const p of scene.snow){
        if(p.front!==front)continue;
        const x=(((p.x+breeze(t)*p.drift+Math.sin(t*p.rate+p.phase)*p.amp+30)%span)+span)%span-30;
        const y=(((p.y+t*p.v+Math.sin(t*p.rate*.7+p.phase)*p.flutter+30)%tall)+tall)%tall-30;
        g.globalAlpha=p.a*(p.twinkle?.72+.28*Math.sin(t*2.1+p.phase*2):1);
        g.drawImage(p.sprite,x-p.r,y-p.r,2*p.r,2*p.r);
    }
    g.restore();
}
function paintTree(g,scene,theme,t){
    g.drawImage(scene.sky,0,0,W,H);
    snowfall(g,scene,t,false);
    g.save();g.translate(270,575);const z=1+.018*Math.sin(t*.21);g.scale(z,z);g.translate(-270,-575);
    g.drawImage(scene.tree,0,0,W,H);
    const head=1-t/spiralSeconds;
    if(t>0){
        g.save();g.globalCompositeOperation=scene.dark?'lighter':'source-over';
        if(head>0){const y=260+434*head-8;g.beginPath();g.rect(0,y,W,H-y);g.clip()}
        g.drawImage(scene.ribbon,0,0,W,H);g.restore();
    }
    for(const p of scene.lights){
        const alpha=Math.min(1,Math.max(0,(t/spiralSeconds-(1-p.h))*18));
        if(alpha<=0)continue;
        const shimmer=.74+.26*Math.sin(t*p.rate+p.phase);
        const lum=alpha*shimmer*p.lum;
        glow(g,scene.halo,p.x,p.y,p.size*6,lum*.36,scene.dark);
        glow(g,scene.core,p.x,p.y,p.size*3.1,lum,scene.dark);
        if(p.glint){
            const k=(.5+.5*Math.sin(t*p.rate*1.7+p.phase*3))**6;
            if(k>.02){const s=p.size*(3.5+7*k);glow(g,scene.sparkle,p.x,p.y,s,alpha*k*.8,scene.dark)}
        }
    }
    if(head>0){
        const at=spiralPoint(head);
        if(Math.sin(head*Math.PI*12+.8)>=-.25){
            glow(g,scene.halo,at.x,at.y,15,.85,scene.dark);
            glow(g,scene.core,at.x,at.y,5,1,scene.dark);
        }
    }
    const fade=Math.max(0,Math.min(1,(t-spiralSeconds)/starFadeSeconds));
    const star=fade*fade*(3-2*fade);
    if(star>0){
        const breathe=.92+.08*Math.sin(t*1.3);
        glow(g,scene.aura,270,251,74*breathe,.5*star,scene.dark);
        glow(g,scene.aura,270,251,30*breathe,.7*star,scene.dark);
        glow(g,scene.hot,270,251,13,.95*star,scene.dark);
        glow(g,scene.sparkle,270,251,22+14*breathe,.34*star,scene.dark);
    }
    const face=g.createRadialGradient(270,248,1,270,251,13);
    face.addColorStop(0,tint([60,54,40],[255,254,244],star));face.addColorStop(1,tint([60,54,40],[248,214,130],star));
    g.fillStyle=face;g.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?4.3:12;g.lineTo(270+Math.cos(a)*r,251+Math.sin(a)*r)}g.closePath();g.fill();g.restore();
    snowfall(g,scene,t,true);
    g.globalAlpha=1;
}





