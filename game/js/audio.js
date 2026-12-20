// V-FORMATION — procedural WebAudio: wingbeats, wind, ring chimes. No audio files.
window.VF = window.VF || {};
VF.audio = (function () {
  var ctx = null, master = null, windGain = null, muted = false;
  function ensureAudio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    var filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = 480; filt.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0.0;
    src.connect(filt); filt.connect(windGain); windGain.connect(master); src.start();
  }
  function setWind(speedKmh, storm) {
    if (!ctx || !windGain) return;
    var v = muted ? 0 : Math.min(0.30, 0.05 + speedKmh / 900 + (storm ? 0.10 : 0));
    windGain.gain.setTargetAtTime(v, ctx.currentTime, 0.25);
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function wingbeat(strong) { tone(strong ? 150 : 110, 0.16, 'triangle', strong ? 0.16 : 0.07, 60); }
  function ringChime() { tone(880, 0.35, 'sine', 0.16); setTimeout(function () { tone(1318, 0.45, 'sine', 0.14); }, 90); }
  function rotateCall() { tone(660, 0.14, 'triangle', 0.14, 990); setTimeout(function () { tone(990, 0.18, 'triangle', 0.12, 1320); }, 130); }
  function warnBuzz() { tone(196, 0.22, 'square', 0.06); }
  function splashLanding() { tone(320, 0.7, 'sine', 0.18, 90); setTimeout(function () { tone(523, 0.6, 'sine', 0.12); }, 250); }
  function toggleMute() { muted = !muted; if (windGain && muted) windGain.gain.value = 0; return muted; }
  return { ensureAudio: ensureAudio, setWind: setWind, wingbeat: wingbeat, ringChime: ringChime,
           rotateCall: rotateCall, warnBuzz: warnBuzz, splashLanding: splashLanding, toggleMute: toggleMute };
})();
