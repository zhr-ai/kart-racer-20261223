// main.js — race state, input, physics: steer, drift-boost, offroad, laps, finish.
const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
const MAX_SPEED=SEG_LEN*62, ACCEL=MAX_SPEED/3.4, BRAKE=-MAX_SPEED*0.9, DECEL=-MAX_SPEED/6;
const OFFROAD_LIMIT=MAX_SPEED*0.32, CENTRIFUGAL=0.31, TOTAL_LAPS=3;
const keys={};
let state;
function newRace(){
  state={
    phase:'countdown', countdown:3.2, time:0, raceTime:0,
    positionZ:0, playerX:0, speed:0, speedRatio:0, steerVisual:0,
    playerDist:0, lap:1, lapStart:0, bestLap:0, position:8,
    rivals:makeRivals(), item:null, boost:0, shield:0, star:0, spin:0,
    drift:0, driftCharge:0, flash:'', flashT:0, skyShift:0, hillShift:0,
    finishTime:0, maxSpeed:MAX_SPEED, lastCount:4
  };
  // grid: rivals staggered ahead on the start straight, player at the back
  state.rivals.forEach((r,i)=>{ r.dist=1400+i*620; r.x=(i%2? -0.5:0.5); });
}
function setFlash(t){ state.flash=t; state.flashT=1.6; }
const _origFlash=Object.getOwnPropertyDescriptor(Object.prototype,'x');
function update(dt){
  state.time+=dt;
  if(state.flashT>0) state.flashT-=dt;
  if(state.phase==='countdown'){
    state.countdown-=dt;
    const c=Math.ceil(state.countdown);
    if(c!==state.lastCount && c>=0){ state.lastCount=c; sfxCount(c===0); }
    if(state.countdown<=-0.7){ state.phase='race'; setFlash('GO!'); }
    engineSound(0.25,true);
    return;
  }
  if(state.phase==='finish'){ state.speed=Math.max(0,state.speed+DECEL*dt); movePlayer(dt,true); return; }
  state.raceTime+=dt;
  const seg=findSeg(state.positionZ+1200);
  const steer=(keys.ArrowLeft||keys.KeyA?-1:0)+(keys.ArrowRight||keys.KeyD?1:0);
  const drifting=(keys.ShiftLeft||keys.ShiftRight)&&steer!==0&&state.speed>MAX_SPEED*0.45;
  state.steerVisual += (steer-state.steerVisual)*Math.min(1,dt*9);
  const dx=dt*2.1*(0.35+state.speedRatio*0.85)*(drifting?1.55:1);
  state.playerX += steer*dx;
  state.playerX -= dx*state.speedRatio*seg.curve*CENTRIFUGAL*2.4;
  if(drifting){ state.driftCharge=Math.min(1.25,state.driftCharge+dt*0.85); }
  else if(state.driftCharge>=1){ state.boost=Math.max(state.boost,1.5); setFlash('DRIFT BOOST!'); sfxBoost(); state.driftCharge=0; }
  else state.driftCharge=Math.max(0,state.driftCharge-dt*1.6);
  const offroad=Math.abs(state.playerX)>1.02;
  if(state.boost>0) state.boost-=dt;
  if(state.shield>0) state.shield-=dt;
  if(state.star>0) state.star-=dt;
  if(state.spin>0) state.spin-=dt;
  const top=MAX_SPEED*(state.boost>0?1.38:1);
  if(state.spin>0) state.speed+=BRAKE*0.7*dt;
  else if(keys.ArrowUp||keys.KeyW) state.speed+=ACCEL*(state.boost>0?1.7:1)*dt;
  else if(keys.ArrowDown||keys.KeyS) state.speed+=BRAKE*dt;
  else state.speed+=DECEL*dt;
  if(offroad&&state.speed>OFFROAD_LIMIT) state.speed+=DECEL*2.2*dt;
  state.speed=Math.max(0,Math.min(top,state.speed));
  state.playerX=Math.max(-2.4,Math.min(2.4,state.playerX));
  movePlayer(dt,false);
  // rival contact: bump slows you unless starred
  for(const r of state.rivals){
    const dz=r.dist-state.playerDist;
    if(Math.abs(dz)<420 && Math.abs(r.x-state.playerX)<0.34){
      if(state.star>0){ r.spin=1.2; setFlash('COMET HIT!'); }
      else if(state.speed>r.speed){ state.speed=r.speed*0.92; state.playerX+= (state.playerX<r.x?-1:1)*dt*1.6; }
    }
  }
  const flashBefore=state.flash;
  checkPickups(seg,state.playerX,state);
  if(state.flash!==flashBefore) state.flashT=1.5;
  updateRivals(state.rivals,dt,state.playerDist,MAX_SPEED);
  state.position=racePosition(state.rivals,state.playerDist);
  const lapNow=Math.floor(state.playerDist/TRACK_LEN)+1;
  if(lapNow>state.lap && lapNow<=TOTAL_LAPS){
    const lapTime=state.raceTime-state.lapStart; state.lapStart=state.raceTime;
    if(!state.bestLap||lapTime<state.bestLap) state.bestLap=lapTime;
    state.lap=lapNow; setFlash(lapNow===TOTAL_LAPS?'FINAL LAP!':'LAP '+lapNow); sfxLap();
  }
  if(state.playerDist>=TRACK_LEN*TOTAL_LAPS){
    state.phase='finish'; state.finishTime=state.raceTime;
    state.position=racePosition(state.rivals,state.playerDist);
  }
  engineSound(state.speedRatio,true);
}
function movePlayer(dt,coast){
  const dz=state.speed*dt;
  state.positionZ=(state.positionZ+dz)%TRACK_LEN;
  if(!coast) state.playerDist+=dz;
  state.speedRatio=state.speed/MAX_SPEED;
}
function frame(now){
  const dt=window.__shot?0:Math.min(0.05,(now-(frame.last||now))/1000); frame.last=now;
  if(dt>0) update(dt);
  drawRoad(ctx,state);
  drawPlayer(ctx,state);
  if(state.phase==='countdown') drawCountdown(ctx,state);
  else drawHUD(ctx,state);
  if(state.phase==='finish') drawFinish(ctx,state);
  requestAnimationFrame(frame);
}
addEventListener('keydown',e=>{
  keys[e.code]=true; audioInit();
  if(e.code==='Space'){ e.preventDefault(); if(state.phase==='race') useItem(state); }
  if(e.code==='Enter'&&state.phase==='finish') newRace();
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup',e=>{ keys[e.code]=false; });
canvas.addEventListener('pointerdown',()=>{ audioInit(); if(state.phase==='race') useItem(state); });
// staged scenes for screenshots: ?shot=cover|grid|boost|finish
function stageShot(kind){
  newRace();
  if(kind==='grid'){ state.countdown=2.4; return; }
  state.phase='race'; state.countdown=0;
  if(kind==='cover'){
    state.playerDist=TRACK_LEN+500*SEG_LEN; state.positionZ=state.playerDist%TRACK_LEN;
    state.lap=2; state.raceTime=74.32; state.time=74.32; state.bestLap=68.14; state.speed=MAX_SPEED*0.94;
    state.playerX=0.05; state.item=ITEM_KINDS[0];
    const ahead=[700,1500,2400,3600,5200,7200,-2000];
    state.rivals.forEach((r,i)=>{ r.dist=state.playerDist+ahead[i]; r.x=[-0.42,0.38,-0.1,0.55,-0.6,0.15,0.3][i]; r.speed=MAX_SPEED*r.pace; });
    state.position=7; setFlash('');
  }
  if(kind==='boost'){
    state.playerDist=TRACK_LEN*2+800*SEG_LEN; state.positionZ=state.playerDist%TRACK_LEN;
    state.lap=3; state.raceTime=151.8; state.time=151.8; state.bestLap=66.02; state.speed=MAX_SPEED*1.3;
    state.boost=2; state.driftCharge=1; state.playerX=0.3; state.steerVisual=0.8;
    const ahead=[1500,3000,-1800,-4200,-7000,-9800,-13000];
    state.rivals.forEach((r,i)=>{ r.dist=state.playerDist+ahead[i]; r.x=[0.45,-0.35,0.2,-0.5,0.6,-0.2,0.1][i]; r.speed=MAX_SPEED*r.pace; });
    state.position=3; setFlash('TURBO!');
  }
  if(kind==='finish'){
    state.phase='finish'; state.playerDist=TRACK_LEN*3+400; state.positionZ=2600;
    state.lap=3; state.raceTime=203.47; state.finishTime=203.47; state.bestLap=65.88;
    state.speed=MAX_SPEED*0.5;
    state.rivals.forEach((r,i)=>{ r.dist=state.playerDist-[0,0,0,0,0,0,0][i]-(i===0?-900:1400+i*1700); r.x=(i%2?-0.5:0.5); });
    state.position=2;
  }
  state.speedRatio=state.speed/MAX_SPEED;
}
const shot=new URLSearchParams(location.search).get('shot');
if(shot){window.__shot=shot;stageShot(shot);} else newRace();
requestAnimationFrame(frame);
