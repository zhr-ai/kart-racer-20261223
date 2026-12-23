// track.js — Dusk Valley Circuit: segment road with curves, hills, scenery, item rows.
const SEG_LEN = 200, ROAD_W = 2100, RUMBLE = 3, DRAW_DIST = 110, CAM_H = 1150, CAM_DEPTH = 0.84;
const segments = [];
function lastY(){ return segments.length ? segments[segments.length-1].p2.world.y : 0; }
function addSeg(curve, y){
  const n = segments.length;
  segments.push({
    index:n, curve,
    p1:{world:{x:0,y:lastY(),z:n*SEG_LEN},camera:{},screen:{}},
    p2:{world:{x:0,y:y,z:(n+1)*SEG_LEN},camera:{},screen:{}},
    sprites:[], items:[], karts:[], fog:0, clip:0,
    color: Math.floor(n/RUMBLE)%2
  });
}
function addRoad(enter, hold, leave, curve, dy){
  const startY = lastY(), endY = startY + dy*SEG_LEN, total = enter+hold+leave;
  for(let n=0;n<enter;n++) addSeg(curve*n/enter, startY + (endY-startY)*easeInOut(n/total));
  for(let n=0;n<hold;n++) addSeg(curve, startY + (endY-startY)*easeInOut((enter+n)/total));
  for(let n=0;n<leave;n++) addSeg(curve*(1-n/leave), startY + (endY-startY)*easeInOut((enter+hold+n)/total));
}
function easeInOut(t){ return t*t*(3-2*t); }
function buildTrack(){
  segments.length = 0;
  addRoad(25,25,25, 0, 0);        // start straight
  addRoad(30,30,30, 2.2, 14);     // climb into right sweeper
  addRoad(25,25,25, -3.4, -8);    // left hairpin drop
  addRoad(20,20,20, 0, 22);       // crest
  addRoad(35,35,35, 4.2, -18);    // long right downhill
  addRoad(25,25,25, -2.0, 6);
  addRoad(30,30,30, 0, -10);      // valley straight, item row
  addRoad(25,25,25, -4.6, 16);    // hard left climb
  addRoad(30,30,30, 3.0, -20);    // swoop down
  addRoad(40,40,40, 0, 0);        // home straight
  // scenery: palms, pines, lamps, billboards, rocks
  const kinds = ['palm','pine','lamp','rock','palm','billboard','pine','lamp'];
  for(let n=6;n<segments.length;n+=2){
    const seg = segments[n];
    const side = (n%4<2) ? -1 : 1;
    seg.sprites.push({kind:kinds[n%kinds.length], offset:side*(2.1+((n*37)%10)/14)});
    if(n%6===0) seg.sprites.push({kind:kinds[(n+3)%kinds.length], offset:-side*2.6});
  }
  // start gantry + finish line handled in render by segment 0..2
  // item boxes: rows across the road every ~70 segments
  for(let base=45; base<segments.length-20; base+=68){
    for(const off of [-0.62,0,0.62]) segments[base].items.push({kind:'box', offset:off, taken:0});
  }
  // banana peels on racing line
  for(let base=90; base<segments.length-30; base+=95){
    segments[base].items.push({kind:'peel', offset:(base%3-1)*0.45, taken:0});
  }
  return segments.length*SEG_LEN;
}
const TRACK_LEN = buildTrack();
function findSeg(z){ return segments[Math.floor(z/SEG_LEN)%segments.length]; }
