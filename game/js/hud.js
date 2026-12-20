// V-FORMATION — lit flight instruments: altitude, speed, heading, formation
// energy, leader rotation timer, compass strip, minimap and objective banner.
window.VF = window.VF || {};
VF.hud = (function () {
  var rr = VF.missions.roundRect;
  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(13,20,38,0.78)'; rr(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,205,110,0.55)'; ctx.lineWidth = 1.6; rr(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; rr(ctx, x + 3, y + 3, w - 6, h * 0.42, 9); ctx.fill();
  }
  function gauge(ctx, x, y, label, value, unit, color) {
    panel(ctx, x, y, 158, 76);
    ctx.textAlign = 'left'; ctx.fillStyle = '#9fb6d8'; ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(label, x + 14, y + 24);
    ctx.fillStyle = color; ctx.font = 'bold 36px ui-monospace, Menlo, monospace';
    ctx.shadowColor = color; ctx.shadowBlur = 9;
    ctx.fillText(value, x + 13, y + 62); ctx.shadowBlur = 0;
    ctx.fillStyle = '#cfe0f4'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(unit, x + 108, y + 62);
  }
  function compassStrip(ctx, s) {
    panel(ctx, 440, 14, 400, 52);
    var dirs = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
    ctx.save(); ctx.beginPath(); rr(ctx, 446, 18, 388, 44, 9); ctx.clip();
    for (var base = Math.floor((s.heading - 60) / 15) * 15; base <= s.heading + 60; base += 15) {
      var d = base - s.heading;
      var hdg = ((base % 360) + 360) % 360;
      var px = 640 + d * 3.1;
      ctx.strokeStyle = 'rgba(207,224,244,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, 52); ctx.lineTo(px, hdg % 45 === 0 ? 38 : 45); ctx.stroke();
      if (hdg % 45 === 0) {
        ctx.fillStyle = hdg === 0 ? '#ffd970' : '#e8f1fc';
        ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(dirs[hdg / 45], px, 36);
      }
    }
    ctx.restore();
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath(); ctx.moveTo(640, 66); ctx.lineTo(631, 52); ctx.lineTo(649, 52); ctx.closePath(); ctx.fill();
  }
  function bar(ctx, x, y, w, frac, color, label, rightText) {
    ctx.fillStyle = '#cfe0f4'; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 6);
    if (rightText) { ctx.textAlign = 'right'; ctx.fillStyle = '#ffd970'; ctx.fillText(rightText, x + w, y - 6); ctx.textAlign = 'left'; }
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x, y, w, 17, 8); ctx.fill();
    ctx.fillStyle = color; if (frac > 0.02) { rr(ctx, x + 2, y + 2, (w - 4) * Math.min(1, frac), 13, 6); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; rr(ctx, x, y, w, 17, 8); ctx.stroke();
  }
  function formationPanel(ctx, s) {
    panel(ctx, 16, 108, 252, 196);
    ctx.fillStyle = '#ffd970'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('FORMASI V · ' + s.birds.filter(function (b) { return !b.separated; }).length + ' BANGAU', 32, 136);
    var avg = s.birds.reduce(function (a, b) { return a + b.energy; }, 0) / s.birds.length;
    bar(ctx, 32, 162, 220, avg / 100, avg > 35 ? '#7ed492' : '#ff9a5c', 'ENERGI FORMASI', Math.round(avg) + '%');
    bar(ctx, 32, 204, 220, s.integrity / 100, s.integrity > 45 ? '#6fc3e8' : '#ff7a6b', 'KEUTUHAN V', Math.round(s.integrity) + '%');
    bar(ctx, 32, 246, 220, s.tightness, '#ffcf4d', 'SLIPSTREAM', s.tightness > 0.7 ? 'RAPAT +' : (s.tightness > 0.45 ? 'SEDANG' : 'LEBAR !'));
    ctx.fillStyle = '#e8f1fc'; ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Pemimpin: ' + s.birds[0].name + '  ·  energi ' + Math.round(s.birds[0].energy) + '%', 32, 292);
  }
  function minimap(ctx, s) {
    panel(ctx, 1012, 108, 252, 196);
    ctx.fillStyle = '#ffd970'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('RUTE MIGRASI', 1028, 136);
    var x0 = 1046, x1 = 1230, y0 = 268, y1 = 156;
    ctx.strokeStyle = 'rgba(160,195,235,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
    ctx.beginPath();
    for (var i = 0; i <= 24; i++) {
      var t = i / 24, px = x0 + Math.sin(t * 5.2) * 34 + t * 60, py = y0 + (y1 - y0) * t;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke(); ctx.setLineDash([]);
    // stage nodes
    [['RING', 0.12], ['BADAI', 0.5], ['DANAU', 0.94]].forEach(function (n) {
      var t = n[1], px = x0 + Math.sin(t * 5.2) * 34 + t * 60, py = y0 + (y1 - y0) * t;
      ctx.fillStyle = '#ffcf4d'; ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8f1fc'; ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(n[0], px + 11, py + 4);
    });
    var prog = Math.min(1, s.dist / Math.max(1, s.lakeDist));
    var mx = x0 + Math.sin(prog * 5.2) * 34 + prog * 60, my = y0 + (y1 - y0) * prog;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(mx, my - 11); ctx.lineTo(mx - 8, my + 8); ctx.lineTo(mx + 8, my + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#cfe0f4'; ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Skor ' + s.score + '   ·   Ring ' + s.ringsPassed + '/' + s.ringsTotal, 1028, 294);
  }
  function objectiveBanner(ctx, s) {
    var stage = VF.missions.STAGES[s.stage - 1];
    panel(ctx, 330, 642, 620, 62);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd970'; ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(stage.name, 640, 668);
    ctx.fillStyle = '#eef4fc'; ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(s.message || stage.goal, 640, 692);
  }
  function drawHud(ctx, s) {
    gauge(ctx, 16, 14, 'KETINGGIAN', String(Math.round(s.alt)).padStart(3, '0'), 'm', '#8ef0b3');
    gauge(ctx, 186, 14, 'KECEPATAN', String(Math.round(s.speed)).padStart(3, '0'), 'km/j', '#ffd970');
    compassStrip(ctx, s);
    gauge(ctx, 1106, 14, 'ARAH', String(Math.round(s.heading)).padStart(3, '0') + '°', '', '#8ecdf0');
    formationPanel(ctx, s);
    minimap(ctx, s);
    objectiveBanner(ctx, s);
    if (s.warn) {
      ctx.fillStyle = 'rgba(160,32,24,0.88)'; rr(ctx, 470, 84, 340, 42, 10); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(s.warn, 640, 112);
    }
    ctx.fillStyle = 'rgba(13,20,38,0.62)'; rr(ctx, 16, 676, 292, 30, 8); ctx.fill();
    ctx.fillStyle = '#dbe8f8'; ctx.font = '14px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('←→ belok · ↑↓ naik/turun · Shift kepak · R rotasi', 28, 696);
  }
  return { drawHud: drawHud, panel: panel };
})();
