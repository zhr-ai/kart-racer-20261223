// items.js — item boxes, boost / shield / star, banana peels that spin you once.
const ITEM_KINDS = [
  {id:'boost', label:'TURBO', color:'#ff9f1c', glyph:'»'},
  {id:'shield',label:'AEGIS', color:'#4cc9f0', glyph:'◉'},
  {id:'star',  label:'COMET', color:'#ffe45e', glyph:'★'},
];
function rollItem(position){
  // comeback weighting: trailing racers draw stronger items
  const r = Math.random();
  if(position>=6) return r<0.55?ITEM_KINDS[2]:(r<0.85?ITEM_KINDS[0]:ITEM_KINDS[1]);
  if(position>=3) return r<0.5?ITEM_KINDS[0]:(r<0.8?ITEM_KINDS[1]:ITEM_KINDS[2]);
  return r<0.45?ITEM_KINDS[1]:(r<0.85?ITEM_KINDS[0]:ITEM_KINDS[2]);
}
function checkPickups(seg, playerX, state){
  for(const it of seg.items){
    if(it.taken && performance.now()-it.taken < 9000) continue;
    if(Math.abs(playerX - it.offset) > 0.34) continue;
    it.taken = performance.now();
    if(it.kind==='box'){
      if(!state.item){ state.item = rollItem(state.position); state.flash = 'ITEM: '+state.item.label; sfxPickup(); }
    } else if(it.kind==='peel'){
      if(state.shield>0 || state.star>0){ state.flash='SHIELDED!'; }
      else if(state.spin<=0){ state.spin = 1.1; state.flash='SPIN OUT!'; sfxSpin(); }
    }
  }
}
function useItem(state){
  if(!state.item || state.spin>0) return;
  const id = state.item.id; state.item = null;
  if(id==='boost'){ state.boost = 2.2; state.flash='TURBO!'; sfxBoost(); }
  if(id==='shield'){ state.shield = 6; state.flash='AEGIS UP'; sfxPickup(); }
  if(id==='star'){ state.star = 4; state.boost = 4; state.flash='COMET!'; sfxBoost(); }
}
