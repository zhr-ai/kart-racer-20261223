// karts.js — the eight racers: colours, names, AI pace and rubber-banding.
const RIVALS = [
  {name:'VESK',  body:'#e63946', helmet:'#ffd166', pace:0.985},
  {name:'MIRA',  body:'#2a9d8f', helmet:'#f4f1de', pace:0.972},
  {name:'JUNO',  body:'#4361ee', helmet:'#ff8fab', pace:0.958},
  {name:'PICO',  body:'#f77f00', helmet:'#003049', pace:0.945},
  {name:'SABLE', body:'#7209b7', helmet:'#e0aaff', pace:0.932},
  {name:'OTTO',  body:'#06d6a0', helmet:'#073b4c', pace:0.918},
  {name:'LUMA',  body:'#ef476f', helmet:'#fff3b0', pace:0.902},
];
function makeRivals(){
  return RIVALS.map((r,i)=>({
    ...r, dist: 900 + i*650, x: (i%2? -0.45:0.45) + (i-3)*0.06,
    speed:0, wobble: Math.random()*6.28, finished:0, spin:0
  }));
}
function updateRivals(rivals, dt, playerDist, maxSpeed){
  for(const r of rivals){
    const gap = r.dist - playerDist;
    let target = maxSpeed * r.pace;
    if(gap > 14000) target *= 0.93;        // leader eases: comebacks stay possible
    if(gap < -14000) target *= 1.05;       // tail chases: pressure from behind
    if(r.spin>0){ r.spin-=dt; target*=0.25; }
    r.speed += Math.sign(target-r.speed)*Math.min(Math.abs(target-r.speed), 5200*dt);
    r.dist += r.speed*dt;
    r.wobble += dt*0.7;
    const seg = findSeg(r.dist);
    const lineX = Math.max(-0.75, Math.min(0.75, -seg.curve*0.13));
    r.x += (lineX + Math.sin(r.wobble)*0.22 - r.x) * Math.min(1, dt*1.4);
  }
}
function racePosition(rivals, playerDist){
  let pos = 1;
  for(const r of rivals) if(r.dist > playerDist) pos++;
  return pos;
}
