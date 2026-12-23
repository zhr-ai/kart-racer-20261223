// render.js — sunset vista, projected segment road, vector karts, HUD and screens.
const W=1280,H=800;
function project(p, camX, camY, camZ){
  p.camera.x = (p.world.x||0)-camX; p.camera.y = p.world.y-camY; p.camera.z = p.world.z-camZ;
  const scale = CAM_DEPTH/Math.max(1,p.camera.z);
  p.screen.scale = scale;
  p.screen.x = Math.round(W/2 + scale*p.camera.x*W/2);
  p.screen.y = Math.round(H/2 - scale*p.camera.y*H/2);
  p.screen.w = Math.round(scale*ROAD_W*W/2);
}
function poly(ctx,x1,y1,x2,y2,x3,y3,x4,y4,color){
  ctx.fillStyle=color; ctx.beginPath();
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.lineTo(x4,y4);ctx.closePath();ctx.fill();
}
function drawSky(ctx, skyShift, hillShift){
  const g=ctx.createLinearGradient(0,0,0,H*0.62);
  g.addColorStop(0,'#2b1055');g.addColorStop(.38,'#7597de');g.addColorStop(.62,'#ff7e5f');g.addColorStop(1,'#feb47b');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // sun with halo
  const sx=W*0.68-((skyShift*8)%W)*0.15, sy=H*0.40;
  const halo=ctx.createRadialGradient(sx,sy,10,sx,sy,260);
  halo.addColorStop(0,'rgba(255,236,170,.95)');halo.addColorStop(.25,'rgba(255,180,100,.55)');halo.addColorStop(1,'rgba(255,150,80,0)');
  ctx.fillStyle=halo;ctx.fillRect(sx-280,sy-280,560,560);
  ctx.fillStyle='#fff3b0';ctx.beginPath();ctx.arc(sx,sy,58,0,7);ctx.fill();
  // far mountains
  ridge(ctx, H*0.52, 120, '#5b3a8e', hillShift*0.4, 0.011);
  ridge(ctx, H*0.58, 80, '#3d2566', hillShift*0.8, 0.017);
  // clouds
  ctx.fillStyle='rgba(255,214,190,.75)';
  for(let i=0;i<7;i++){
    const cx=((i*331 - skyShift*14)%(W+320)+(W+320))%(W+320)-160, cy=60+i*34;
    ellipse(ctx,cx,cy,90,15);ellipse(ctx,cx+52,cy+7,64,12);ellipse(ctx,cx-58,cy+8,58,11);
  }
}
function ellipse(ctx,x,y,rx,ry){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();}
function ridge(ctx, base, amp, color, shift, freq){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,H);
  for(let x=0;x<=W;x+=16){
    const y=base - Math.abs(Math.sin((x+shift)*freq))*amp - Math.sin((x+shift)*freq*2.7)*amp*0.25;
    ctx.lineTo(x,y);
  }
  ctx.lineTo(W,H);ctx.closePath();ctx.fill();
}
function drawRoad(ctx, state){
  const baseSeg=findSeg(state.positionZ), basePct=(state.positionZ%SEG_LEN)/SEG_LEN;
  const playerSeg=findSeg(state.positionZ+CAM_H*0+1200), playerPct=((state.positionZ+1200)%SEG_LEN)/SEG_LEN;
  const playerY=playerSeg.p1.world.y+(playerSeg.p2.world.y-playerSeg.p1.world.y)*playerPct;
  let maxY=H, x=0, dx=-(baseSeg.curve*basePct);
  state.skyShift += baseSeg.curve*state.speedRatio*0.6;
  state.hillShift += baseSeg.curve*state.speedRatio*1.6;
  drawSky(ctx,state.skyShift,state.hillShift);
  const drawn=[];
  for(let n=0;n<DRAW_DIST;n++){
    const seg=segments[(baseSeg.index+n)%segments.length];
    seg.looped = seg.index<baseSeg.index;
    seg.fog = Math.pow(n/DRAW_DIST,2)*0.85;
    seg.clip = maxY;
    const camZ = state.positionZ - (seg.looped?TRACK_LEN:0);
    project(seg.p1, state.playerX*ROAD_W - x, playerY+CAM_H, camZ);
    project(seg.p2, state.playerX*ROAD_W - x - dx, playerY+CAM_H, camZ);
    x+=dx; dx+=seg.curve;
    if(seg.p1.camera.z<=CAM_DEPTH || seg.p2.screen.y>=seg.p1.screen.y || seg.p2.screen.y>=maxY) continue;
    renderSegment(ctx,seg);
    maxY=seg.p1.screen.y;
    drawn.push(seg);
  }
  // sprites, items, rival karts far-to-near
  for(let n=drawn.length-1;n>=0;n--){
    const seg=drawn[n];
    for(const sp of seg.sprites) drawScenery(ctx,seg,sp);
    for(const it of seg.items){
      if(it.taken && performance.now()-it.taken<9000) continue;
      drawItem(ctx,seg,it,state.time);
    }
    for(const r of state.rivals){
      const rSeg=findSeg(r.dist);
      if(rSeg===seg) drawRival(ctx,seg,r,state);
    }
    if(seg.index===0) drawGantry(ctx,seg);
  }
}
function renderSegment(ctx,seg){
  const p1=seg.p1.screen,p2=seg.p2.screen,c=seg.color;
  const grass=c?'#1e6b52':'#27855f', sand=c?'#e8a56b':'#f0b27a';
  const rumble=c?'#e63946':'#f8f4ec', road=c?'#4a4a58':'#52525f', lane='#f5e9c9';
  ctx.fillStyle=grass;ctx.fillRect(0,p2.y,W,p1.y-p2.y);
  poly(ctx,p1.x-p1.w*1.28,p1.y,p1.x+p1.w*1.28,p1.y,p2.x+p2.w*1.28,p2.y,p2.x-p2.w*1.28,p2.y,sand);
  poly(ctx,p1.x-p1.w*1.14,p1.y,p1.x+p1.w*1.14,p1.y,p2.x+p2.w*1.14,p2.y,p2.x-p2.w*1.14,p2.y,rumble);
  poly(ctx,p1.x-p1.w,p1.y,p1.x+p1.w,p1.y,p2.x+p2.w,p2.y,p2.x-p2.w,p2.y,road);
  if(seg.index<3){ // chequered start/finish strip
    for(let i=0;i<10;i++){
      const fx1=p1.x-p1.w+ (2*p1.w)*i/10, fx2=p1.x-p1.w+(2*p1.w)*(i+1)/10;
      const gx1=p2.x-p2.w+(2*p2.w)*i/10, gx2=p2.x-p2.w+(2*p2.w)*(i+1)/10;
      poly(ctx,fx1,p1.y,fx2,p1.y,gx2,p2.y,gx1,p2.y,(i+seg.index)%2?'#15151c':'#f8f4ec');
    }
  } else if(c===0){
    for(const l of [-0.34,0.34]){
      const lw1=p1.w*0.012,lw2=p2.w*0.012;
      poly(ctx,p1.x+p1.w*l-lw1,p1.y,p1.x+p1.w*l+lw1,p1.y,p2.x+p2.w*l+lw2,p2.y,p2.x+p2.w*l-lw2,p2.y,lane);
    }
  }
  if(seg.fog>0.03){ctx.fillStyle=`rgba(254,180,123,${seg.fog*0.55})`;ctx.fillRect(0,p2.y,W,p1.y-p2.y);}
}
function spritePos(seg,offset){
  const scale=seg.p1.screen.scale;
  return {x:seg.p1.screen.x + scale*offset*ROAD_W*W/2, y:seg.p1.screen.y, scale};
}
function drawScenery(ctx,seg,sp){
  const {x,y,scale}=spritePos(seg,sp.offset);
  const s=seg.p1.screen.w*1.15; if(s<2||y>seg.clip+40) return;
  ctx.save();ctx.translate(x,y);
  if(sp.kind==='palm'){
    ctx.strokeStyle='#5b3a29';ctx.lineWidth=Math.max(1,s*0.03);
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(s*0.06,-s*0.32,s*0.14,-s*0.52);ctx.stroke();
    ctx.strokeStyle='#1d7a4f';ctx.lineWidth=Math.max(1,s*0.022);
    for(let i=0;i<6;i++){const a=-0.3-i*0.45;ctx.beginPath();ctx.moveTo(s*0.14,-s*0.52);
      ctx.quadraticCurveTo(s*0.14+Math.cos(a)*s*0.22,-s*0.52+Math.sin(a)*s*0.16-s*0.06,s*0.14+Math.cos(a)*s*0.34,-s*0.52+Math.sin(a)*s*0.2+s*0.05);ctx.stroke();}
  }else if(sp.kind==='pine'){
    ctx.fillStyle='#4a2f22';ctx.fillRect(-s*0.02,-s*0.1,s*0.04,s*0.1);
    ctx.fillStyle='#14532d';
    for(let i=0;i<3;i++){const w=s*(0.30-i*0.07),top=-s*(0.16+i*0.16);
      ctx.beginPath();ctx.moveTo(-w/2,top+s*0.2);ctx.lineTo(w/2,top+s*0.2);ctx.lineTo(0,top-s*0.06);ctx.closePath();ctx.fill();}
  }else if(sp.kind==='lamp'){
    ctx.strokeStyle='#2b2b36';ctx.lineWidth=Math.max(1,s*0.018);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-s*0.42);ctx.lineTo((sp.offset<0?1:-1)*s*0.12,-s*0.42);ctx.stroke();
    ctx.fillStyle='#ffe9a3';ctx.beginPath();ctx.arc((sp.offset<0?1:-1)*s*0.12,-s*0.40,Math.max(1.5,s*0.028),0,7);ctx.fill();
  }else if(sp.kind==='rock'){
    ctx.fillStyle='#6d597a';ctx.beginPath();
    ctx.moveTo(-s*0.16,0);ctx.lineTo(-s*0.08,-s*0.15);ctx.lineTo(s*0.05,-s*0.2);ctx.lineTo(s*0.17,-s*0.05);ctx.lineTo(s*0.15,0);ctx.closePath();ctx.fill();
    ctx.fillStyle='#8a739c';ctx.beginPath();ctx.moveTo(-s*0.08,-s*0.15);ctx.lineTo(s*0.05,-s*0.2);ctx.lineTo(s*0.02,-s*0.04);ctx.lineTo(-s*0.1,-s*0.03);ctx.closePath();ctx.fill();
  }else{ // billboard
    ctx.fillStyle='#2b2b36';ctx.fillRect(-s*0.02,-s*0.34,s*0.04,s*0.34);
    ctx.fillStyle='#ff7e5f';roundRect(ctx,-s*0.30,-s*0.58,s*0.60,s*0.26,s*0.03);ctx.fill();
    ctx.fillStyle='#fff7e6';ctx.font=`900 ${Math.max(6,s*0.11)}px system-ui`;ctx.textAlign='center';
    ctx.fillText('DUSK GP',0,-s*0.40);
  }
  ctx.restore();
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function drawItem(ctx,seg,it,time){
  const {x,y,scale}=spritePos(seg,it.offset);
  const s=seg.p1.screen.w*1.15; if(s<3) return;
  const bob=Math.sin(time*4+seg.index)*s*0.02;
  ctx.save();ctx.translate(x,y-s*0.10+bob);
  if(it.kind==='box'){
    const w=s*0.17;
    ctx.rotate(Math.sin(time*2.4+seg.index)*0.14);
    const g=ctx.createLinearGradient(-w,-w,w,w);
    g.addColorStop(0,'#ffe45e');g.addColorStop(.5,'#ff9f1c');g.addColorStop(1,'#ff5d8f');
    ctx.fillStyle=g;roundRect(ctx,-w/2,-w/2,w,w,w*0.18);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=Math.max(1,w*0.05);ctx.stroke();
    ctx.fillStyle='#fff';ctx.font=`900 ${w*0.72}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('?',0,w*0.03);
  }else{
    ctx.fillStyle='#ffe45e';
    for(let i=0;i<3;i++){ctx.save();ctx.rotate(-0.7+i*0.7);
      ctx.beginPath();ctx.ellipse(0,-s*0.045,s*0.018,s*0.055,0,0,7);ctx.fill();ctx.restore();}
    ctx.fillStyle='#8a5a12';ctx.fillRect(-s*0.008,-s*0.02,s*0.016,s*0.03);
  }
  ctx.restore();
}
function drawGantry(ctx,seg){
  const p=seg.p1.screen; if(p.w<40) return;
  const h=p.w*0.62;
  ctx.fillStyle='#22222e';
  ctx.fillRect(p.x-p.w*1.16,p.y-h,p.w*0.07,h);ctx.fillRect(p.x+p.w*1.09,p.y-h,p.w*0.07,h);
  ctx.fillRect(p.x-p.w*1.16,p.y-h,p.w*2.32,h*0.20);
  ctx.fillStyle='#ffb703';ctx.font=`900 ${Math.max(8,h*0.13)}px system-ui`;ctx.textAlign='center';
  ctx.fillText('SUNSET KART GP',p.x,p.y-h+h*0.145);
  for(let i=0;i<16;i++){ctx.fillStyle=i%2?'#15151c':'#f8f4ec';
    ctx.fillRect(p.x-p.w*1.16+ (p.w*2.32)*i/16, p.y-h+h*0.20, p.w*2.32/16, h*0.045);}
}
function drawKart(ctx,x,y,w,body,helmet,opts){
  opts=opts||{};
  const h=w*0.62;
  ctx.save();ctx.translate(x,y);ctx.rotate(opts.tilt||0);
  // shadow
  ctx.fillStyle='rgba(20,8,32,.4)';ellipse(ctx,0,0,w*0.52,h*0.13);
  // rear wheels
  ctx.fillStyle='#17171f';
  roundRect(ctx,-w*0.52,-h*0.34,w*0.20,h*0.36,w*0.05);ctx.fill();
  roundRect(ctx,w*0.32,-h*0.34,w*0.20,h*0.36,w*0.05);ctx.fill();
  ctx.fillStyle='#3c3c4c';
  ctx.beginPath();ctx.arc(-w*0.42,-h*0.16,w*0.055,0,7);ctx.arc(w*0.42,-h*0.16,w*0.055,0,7);ctx.fill();
  // body
  const g=ctx.createLinearGradient(0,-h,0,0);g.addColorStop(0,shade(body,45));g.addColorStop(1,body);
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.moveTo(-w*0.40,-h*0.06);ctx.lineTo(-w*0.34,-h*0.46);ctx.quadraticCurveTo(0,-h*0.58,w*0.34,-h*0.46);
  ctx.lineTo(w*0.40,-h*0.06);ctx.quadraticCurveTo(0,h*0.05,-w*0.40,-h*0.06);ctx.closePath();ctx.fill();
  // spoiler
  ctx.fillStyle=shade(body,-35);
  roundRect(ctx,-w*0.46,-h*0.78,w*0.92,h*0.13,w*0.04);ctx.fill();
  ctx.fillRect(-w*0.30,-h*0.66,w*0.07,h*0.2);ctx.fillRect(w*0.23,-h*0.66,w*0.07,h*0.2);
  // seat + driver suit
  ctx.fillStyle='#23232f';roundRect(ctx,-w*0.20,-h*0.72,w*0.40,h*0.34,w*0.08);ctx.fill();
  ctx.fillStyle=shade(body,-15);roundRect(ctx,-w*0.16,-h*0.80,w*0.32,h*0.30,w*0.09);ctx.fill();
  // helmet
  const hg=ctx.createRadialGradient(-w*0.06,-h*1.02,2,0,-h*0.92,w*0.24);
  hg.addColorStop(0,'#ffffff');hg.addColorStop(.35,helmet);hg.addColorStop(1,shade(helmet,-40));
  ctx.fillStyle=hg;ctx.beginPath();ctx.arc(0,-h*0.92,w*0.20,0,7);ctx.fill();
  ctx.fillStyle='rgba(20,24,48,.85)';roundRect(ctx,-w*0.17,-h*0.99,w*0.34,h*0.13,w*0.05);ctx.fill();
  ctx.fillStyle=body;ctx.fillRect(-w*0.035,-h*1.13,w*0.07,h*0.24);
  // exhausts + flames
  ctx.fillStyle='#9aa0b4';
  ctx.fillRect(-w*0.26,-h*0.14,w*0.09,h*0.09);ctx.fillRect(w*0.17,-h*0.14,w*0.09,h*0.09);
  if(opts.flame){
    for(const fx of [-w*0.215,w*0.215]){
      const fg=ctx.createLinearGradient(0,-h*0.1,0,h*0.42);
      fg.addColorStop(0,'#fff3b0');fg.addColorStop(.4,'#ff9f1c');fg.addColorStop(1,'rgba(255,60,60,0)');
      ctx.fillStyle=fg;ctx.beginPath();
      ctx.moveTo(fx-w*0.055,-h*0.06);ctx.lineTo(fx+w*0.055,-h*0.06);ctx.lineTo(fx,h*(0.34+Math.random()*0.16));ctx.closePath();ctx.fill();
    }
  }
  if(opts.name && w>70){
    ctx.fillStyle='rgba(16,8,32,.72)';roundRect(ctx,-w*0.30,-h*1.42,w*0.60,h*0.24,w*0.06);ctx.fill();
    ctx.fillStyle='#fff7e6';ctx.font=`800 ${h*0.16}px system-ui`;ctx.textAlign='center';
    ctx.fillText(opts.name,0,-h*1.42+h*0.175);
  }
  ctx.restore();
}
function shade(hex,amt){
  const n=parseInt(hex.slice(1),16);
  let r=(n>>16)+amt,g=((n>>8)&255)+amt,b=(n&255)+amt;
  r=Math.max(0,Math.min(255,r));g=Math.max(0,Math.min(255,g));b=Math.max(0,Math.min(255,b));
  return `rgb(${r},${g},${b})`;
}
function drawRival(ctx,seg,r,state){
  const pct=(r.dist%SEG_LEN)/SEG_LEN;
  const scale=seg.p1.screen.scale+(seg.p2.screen.scale-seg.p1.screen.scale)*pct;
  const x=seg.p1.screen.x+(seg.p2.screen.x-seg.p1.screen.x)*pct + scale*r.x*ROAD_W*W/2;
  const y=seg.p1.screen.y+(seg.p2.screen.y-seg.p1.screen.y)*pct;
  const w=(seg.p1.screen.w+(seg.p2.screen.w-seg.p1.screen.w)*pct)*0.40; if(w<4) return;
  drawKart(ctx,x,y,w,r.body,r.helmet,{name:r.name,flame:r.speed>state.maxSpeed*0.99,tilt:r.spin>0?Math.sin(state.time*22)*0.5:0});
}
function drawPlayer(ctx,state){
  const bounce=Math.sin(state.time*26)*state.speedRatio*3;
  const x=W/2 + state.steerVisual*46, y=H-58+bounce;
  const w=330+state.speedRatio*26;
  if(state.shield>0||state.star>0){
    ctx.strokeStyle=state.star>0?'rgba(255,228,94,.9)':'rgba(76,201,240,.85)';
    ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y-105,150,0,7);ctx.stroke();
  }
  drawKart(ctx,x,y,w,'#ffcf3f','#e63946',{flame:state.boost>0,tilt:state.steerVisual*0.07+(state.spin>0?Math.sin(state.time*20)*0.55:0)});
  if(state.boost>0||state.speedRatio>0.92){ // speed lines
    ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=3;
    for(let i=0;i<16;i++){
      const a=(i/16)*Math.PI*2+state.time*2, r1=330+((i*97)%160), r2=r1+70;
      ctx.beginPath();ctx.moveTo(W/2+Math.cos(a)*r1,H/2+Math.sin(a)*r1*0.62);
      ctx.lineTo(W/2+Math.cos(a)*r2,H/2+Math.sin(a)*r2*0.62);ctx.stroke();
    }
  }
}
function fmtTime(t){const m=Math.floor(t/60),s=t-m*60;return m+':'+s.toFixed(2).padStart(5,'0');}
function drawHUD(ctx,state){
  ctx.textBaseline='alphabetic';
  // top-left lap / position
  panel(ctx,26,24,300,104);
  ctx.fillStyle='#ffb703';ctx.font='900 44px system-ui';ctx.textAlign='left';
  ctx.fillText('LAP '+Math.min(state.lap,3)+'/3',44,74);
  ctx.fillStyle='#fff7e6';ctx.font='800 30px system-ui';
  ctx.fillText('POS '+state.position+' / 8',44,114);
  // top-right time
  panel(ctx,W-326,24,300,104);
  ctx.fillStyle='#fff7e6';ctx.font='800 24px system-ui';ctx.textAlign='right';
  ctx.fillText('TIME '+fmtTime(state.raceTime),W-44,64);
  ctx.fillStyle='#cbb8e8';ctx.font='700 21px system-ui';
  ctx.fillText('BEST '+(state.bestLap?fmtTime(state.bestLap):'--:--'),W-44,98);
  // item slot
  panel(ctx,26,H-150,118,118);
  if(state.item){
    ctx.fillStyle=state.item.color;roundRect(ctx,42,H-134,86,86,16);ctx.fill();
    ctx.fillStyle='#fff';ctx.font='900 52px system-ui';ctx.textAlign='center';
    ctx.fillText(state.item.glyph,85,H-72);
    ctx.font='800 17px system-ui';ctx.fillText(state.item.label,85,H-40);
  }else{
    ctx.fillStyle='rgba(255,247,230,.45)';ctx.font='900 44px system-ui';ctx.textAlign='center';
    ctx.fillText('?',85,H-72);
    ctx.font='700 15px system-ui';ctx.fillText('ITEM',85,H-42);
  }
  // speedometer
  const kmh=Math.round(state.speedRatio*168);
  ctx.textAlign='right';
  ctx.fillStyle='#fff7e6';ctx.font='900 74px system-ui';
  ctx.fillText(kmh,W-110,H-52);
  ctx.fillStyle='#ffb703';ctx.font='800 24px system-ui';ctx.fillText('km/h',W-34,H-52);
  // progress bar with racer dots
  const bx=W/2-260,bw=520,by=34;
  ctx.fillStyle='rgba(16,8,32,.62)';roundRect(ctx,bx-8,by-8,bw+16,26,13);ctx.fill();
  ctx.fillStyle='rgba(255,247,230,.35)';roundRect(ctx,bx,by,bw,10,5);ctx.fill();
  const total=TRACK_LEN*3;
  for(const r of state.rivals){
    ctx.fillStyle=r.body;ctx.beginPath();
    ctx.arc(bx+bw*Math.min(1,r.dist/total),by+5,6,0,7);ctx.fill();
  }
  ctx.fillStyle='#ffcf3f';ctx.strokeStyle='#fff';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(bx+bw*Math.min(1,state.playerDist/total),by+5,8,0,7);ctx.fill();ctx.stroke();
  // centre flash message
  if(state.flashT>0){
    ctx.globalAlpha=Math.min(1,state.flashT);
    ctx.fillStyle='#fff7e6';ctx.font='900 58px system-ui';ctx.textAlign='center';
    ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=14;
    ctx.fillText(state.flash,W/2,210);ctx.shadowBlur=0;ctx.globalAlpha=1;
  }
  if(state.driftCharge>0.15){
    ctx.fillStyle='rgba(16,8,32,.6)';roundRect(ctx,W/2-110,H-196,220,18,9);ctx.fill();
    ctx.fillStyle=state.driftCharge>=1?'#ffe45e':'#4cc9f0';
    roundRect(ctx,W/2-106,H-192,212*Math.min(1,state.driftCharge),10,5);ctx.fill();
    ctx.fillStyle='#fff7e6';ctx.font='800 15px system-ui';ctx.textAlign='center';
    ctx.fillText('DRIFT BOOST',W/2,H-204);
  }
}
function panel(ctx,x,y,w,h){
  ctx.fillStyle='rgba(22,10,36,.66)';roundRect(ctx,x,y,w,h,16);ctx.fill();
  ctx.strokeStyle='rgba(255,183,3,.5)';ctx.lineWidth=2;ctx.stroke();
}
function drawCountdown(ctx,state){
  const n=Math.ceil(state.countdown);
  ctx.fillStyle='rgba(16,8,32,.28)';ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';
  ctx.fillStyle='#fff7e6';ctx.font='900 64px system-ui';
  ctx.fillText('SUNSET KART GP',W/2,190);
  ctx.fillStyle='#ffb703';ctx.font='800 28px system-ui';
  ctx.fillText('DUSK VALLEY CIRCUIT · 3 LAPS · 8 RACERS',W/2,232);
  ctx.fillStyle=n>0?'#ff5d8f':'#06d6a0';ctx.font='900 170px system-ui';
  ctx.fillText(state.countdown>0?String(n):'GO!',W/2,470);
}
function drawFinish(ctx,state){
  ctx.fillStyle='rgba(16,8,32,.55)';ctx.fillRect(0,0,W,H);
  panel(ctx,W/2-330,150,660,470);
  ctx.textAlign='center';
  ctx.fillStyle='#ffb703';ctx.font='900 66px system-ui';
  ctx.fillText(state.position===1?'🏆 YOU WIN!':'FINISH P'+state.position,W/2,248);
  ctx.fillStyle='#fff7e6';ctx.font='800 30px system-ui';
  ctx.fillText('Total time '+fmtTime(state.finishTime),W/2,302);
  const rows=[...state.rivals.map(r=>({name:r.name,dist:r.dist,color:r.body})),
              {name:'YOU',dist:state.playerDist,color:'#ffcf3f'}]
              .sort((a,b)=>b.dist-a.dist);
  rows.forEach((r,i)=>{
    const y=356+i*32;
    ctx.fillStyle=r.color;ctx.beginPath();ctx.arc(W/2-190,y-9,9,0,7);ctx.fill();
    ctx.fillStyle=r.name==='YOU'?'#ffe45e':'#fff7e6';
    ctx.font=(r.name==='YOU'?'900':'700')+' 24px system-ui';ctx.textAlign='left';
    ctx.fillText((i+1)+'.  '+r.name,W/2-165,y);
    ctx.textAlign='right';ctx.fillText(i===0?'—':'+'+((rows[0].dist-r.dist)/900).toFixed(1)+'s',W/2+210,y);
    ctx.textAlign='center';
  });
  ctx.fillStyle='#cbb8e8';ctx.font='700 22px system-ui';
  ctx.fillText('Press ENTER to race again',W/2,596);
}
