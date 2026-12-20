// V-FORMATION — mission stages, wind rings, storm cells and scoring.
// Stage 1 Gerbang Angin: thread 5 golden rings. Stage 2 Koridor Badai:
// cross a storm corridor without shaking the V apart. Stage 3 Pendaratan
// Danau: slow down, descend, and set the flock on the lake runway.
window.VF = window.VF || {};
VF.missions = (function () {
  var STAGES = [
    { name: 'TAHAP 1 · GERBANG ANGIN', goal: 'Lewati 5 ring emas — jaga formasi V tetap rapat' },
    { name: 'TAHAP 2 · KORIDOR BADAI', goal: 'Hindari sel turbulensi — belok halus, rotasi pemimpin' },
    { name: 'TAHAP 3 · PENDARATAN DANAU', goal: 'Turun ke < 90 m, pelankan < 70 km/j, mendarat di danau' }
  ];
  function makeRings(stage, startDist) {
    var rings = [], xs = [0, -0.55, 0.5, -0.35, 0.25, 0], alts = [420, 500, 380, 460, 400, 340];
    var count = stage === 1 ? 5 : 3;
    for (var i = 0; i < count; i++) {
      rings.push({ dist: startDist + 520 + i * 620, x: xs[i % xs.length], alt: alts[i % alts.length], passed: false, missed: false });
    }
    return rings;
  }
  function makeStormCells(startDist) {
    var cells = [];
    for (var i = 0; i < 7; i++) {
      cells.push({ dist: startDist + 700 + i * 560, x: [-0.7, 0.55, -0.2, 0.8, -0.85, 0.15, -0.45][i], alt: [430, 380, 500, 420, 460, 390, 440][i], r: 0.42, hit: false });
    }
    return cells;
  }
  // Project a world point (ahead metres, lateral x, altitude) to screen space.
  function project(s, ahead, x, alt) {
    var z = Math.max(30, ahead);
    var scale = 620 / z;
    return {
      x: 640 + (x - s.x) * 560 * scale,
      y: 318 + (s.alt - alt) * 1.55 * scale,
      scale: scale, behind: ahead < 8
    };
  }
  function drawRing(ctx, s, ring, t, isNext) {
    var ahead = ring.dist - s.dist;
    if (ahead < -60 || ahead > 2600) return;
    var p = project(s, ahead, ring.x, ring.alt);
    var r = Math.max(6, 150 * p.scale);
    if (p.x < -r * 2 || p.x > 1280 + r * 2) return;
    var pulse = isNext ? 1 + Math.sin(t * 4) * 0.035 : 1;
    r *= pulse;
    // glow halo
    var halo = ctx.createRadialGradient(p.x, p.y, r * 0.55, p.x, p.y, r * 1.5);
    halo.addColorStop(0, 'rgba(255,205,80,0)'); halo.addColorStop(0.72, 'rgba(255,205,80,' + (isNext ? 0.34 : 0.15) + ')'); halo.addColorStop(1, 'rgba(255,205,80,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.5, 0, Math.PI * 2); ctx.fill();
    // torus body: gold band with a bright rim and inner shadow
    ctx.lineWidth = Math.max(3, r * 0.16);
    ctx.strokeStyle = ring.passed ? 'rgba(140,220,150,0.9)' : (isNext ? '#ffbe2e' : 'rgba(232,170,60,0.75)');
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, r * 0.05); ctx.strokeStyle = 'rgba(255,246,205,0.95)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.075, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.strokeStyle = 'rgba(146,92,10,0.55)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.925, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
    // pennant flags around the ring, fluttering
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2 + Math.sin(t * 3 + i) * 0.05;
      var fx = p.x + Math.cos(a) * r, fy = p.y + Math.sin(a) * r;
      ctx.fillStyle = i % 2 ? '#e4572e' : '#fdf6e3';
      ctx.beginPath(); ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(a) * r * 0.20, fy + Math.sin(a) * r * 0.20 + r * 0.07);
      ctx.lineTo(fx - Math.sin(a) * r * 0.10, fy + Math.cos(a) * r * 0.10);
      ctx.closePath(); ctx.fill();
    }
    if (isNext && ahead > 60) {
      ctx.fillStyle = 'rgba(20,26,44,0.72)';
      var label = 'RING ' + Math.round(ahead) + ' m';
      ctx.font = 'bold 17px system-ui, sans-serif';
      var w = ctx.measureText(label).width + 22;
      roundRect(ctx, p.x - w / 2, p.y - r - 40, w, 28, 8); ctx.fill();
      ctx.fillStyle = '#ffd970'; ctx.textAlign = 'center'; ctx.fillText(label, p.x, p.y - r - 20);
    }
  }
  function drawStormCell(ctx, s, cell, t) {
    var ahead = cell.dist - s.dist;
    if (ahead < -80 || ahead > 2400) return;
    var p = project(s, ahead, cell.x, cell.alt);
    var r = Math.max(10, 148 * p.scale);
    // dark rotating cloud column with rain streaks
    for (var i = 0; i < 6; i++) {
      var a = t * (0.7 + i * 0.12) + i * 1.05;
      var cx = p.x + Math.cos(a) * r * 0.34, cy = p.y + Math.sin(a) * r * 0.20 - i * r * 0.10;
      var g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 0.62);
      g.addColorStop(0, 'rgba(52,58,80,0.92)'); g.addColorStop(0.7, 'rgba(66,74,100,0.75)'); g.addColorStop(1, 'rgba(66,74,100,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.62, r * 0.40, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(190,215,240,0.55)'; ctx.lineWidth = Math.max(1, r * 0.02);
    for (var k = 0; k < 14; k++) {
      var rx = p.x + ((k * 53 + Math.floor(t * 160)) % Math.max(20, r * 1.3)) - r * 0.65;
      var ry = p.y + r * 0.25 + ((k * 37 + Math.floor(t * 260)) % Math.max(16, r * 0.9));
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - r * 0.05, ry + r * 0.16); ctx.stroke();
    }
    // warning chevrons
    ctx.fillStyle = 'rgba(255,170,60,0.95)';
    ctx.font = 'bold ' + Math.max(13, Math.min(30, r * 0.22)) + 'px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('⚠ TURBULENSI', p.x, p.y - r * 0.78);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  return { STAGES: STAGES, makeRings: makeRings, makeStormCells: makeStormCells,
           project: project, drawRing: drawRing, drawStormCell: drawStormCell, roundRect: roundRect };
})();
