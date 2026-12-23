// audio.js — tiny WebAudio engine hum and item stingers, no assets.
let AC=null, engineOsc=null, engineGain=null;
function audioInit(){
  if(AC) return;
  try{
    AC = new (window.AudioContext||window.webkitAudioContext)();
    engineOsc = AC.createOscillator(); engineOsc.type='sawtooth';
    engineGain = AC.createGain(); engineGain.gain.value=0;
    const f = AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=900;
    engineOsc.connect(f).connect(engineGain).connect(AC.destination); engineOsc.start();
  }catch(e){ AC=null; }
}
function engineSound(speedRatio, racing){
  if(!AC) return;
  engineOsc.frequency.value = 55 + speedRatio*165;
  engineGain.gain.value = racing ? 0.035+speedRatio*0.03 : 0;
}
function tone(freq, dur, type, vol, slide){
  if(!AC) return;
  const o=AC.createOscillator(), g=AC.createGain();
  o.type=type||'square'; o.frequency.value=freq;
  if(slide) o.frequency.exponentialRampToValueAtTime(slide, AC.currentTime+dur);
  g.gain.setValueAtTime(vol||0.08, AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime+dur);
  o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime+dur);
}
function sfxPickup(){ tone(880,.12,'square',.07,1320); }
function sfxBoost(){ tone(220,.5,'sawtooth',.09,880); }
function sfxSpin(){ tone(660,.45,'square',.08,110); }
function sfxCount(final){ tone(final?1046:523, final?.5:.18,'square',.1); }
function sfxLap(){ tone(784,.15,'square',.08); setTimeout(()=>tone(1046,.25,'square',.08),140); }
