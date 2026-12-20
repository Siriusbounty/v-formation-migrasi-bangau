// V-FORMATION — the crane flock: leader big in frame, followers in a V.
// Slipstream trails show when the formation is tight; a tired leader swaps
// to the tail of the V when the flock rotates.
window.VF = window.VF || {};
VF.flock = (function () {
  var NAMES = ['Saka', 'Rimba', 'Laras', 'Banyu', 'Cakra', 'Dewi', 'Elang', 'Fajar', 'Gita'];
  // V slots behind the leader: [side, row] — row 1 is closest to the leader.
  var SLOTS = [[-1,1],[1,1],[-1,2],[1,2],[-1,3],[1,3],[-1,4],[1,4]];

  function drawCrane(ctx, x, y, scale, flap, bank, opts) {
    opts = opts || {};
    var wing = Math.sin(flap) * 0.85;              // -0.85..0.85 wing sweep
    var span = 150 * scale, bodyL = 92 * scale;
    ctx.save(); ctx.translate(x, y); ctx.rotate(bank || 0);
    // soft shadow-glow so the white bird reads against bright fields
    ctx.fillStyle = 'rgba(40,50,80,0.20)';
    ctx.beginPath(); ctx.ellipse(0, bodyL * 0.30, span * 0.62, bodyL * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    [-1, 1].forEach(function (side) {
      var tipX = side * span, tipY = -wing * 62 * scale - 6 * scale;
      var midX = side * span * 0.55, midY = -wing * 34 * scale - 16 * scale;
      // main wing surface, warm white with grey shading
      var wg = ctx.createLinearGradient(0, 0, tipX, tipY);
      wg.addColorStop(0, '#fdfbf4'); wg.addColorStop(0.65, '#e9e4d4'); wg.addColorStop(1, '#cfc8b2');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(side * 10 * scale, -bodyL * 0.34);
      ctx.quadraticCurveTo(midX, midY - 14 * scale, tipX, tipY);
      ctx.quadraticCurveTo(side * span * 0.72, tipY + 30 * scale, side * span * 0.40, bodyL * 0.16);
      ctx.quadraticCurveTo(side * 16 * scale, bodyL * 0.30, side * 8 * scale, bodyL * 0.10);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,112,92,0.55)'; ctx.lineWidth = Math.max(1, 1.6 * scale); ctx.stroke();
      // black primary feathers at the tip
      ctx.fillStyle = '#2c2f38';
      for (var f = 0; f < 5; f++) {
        var fx = side * span * (0.78 + f * 0.05), fy = tipY + f * 7 * scale + wing * f * 3 * scale;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + side * 26 * scale, fy + 12 * scale - wing * 10 * scale);
        ctx.lineTo(fx + side * 4 * scale, fy + 15 * scale);
        ctx.closePath(); ctx.fill();
      }
      // feather separation lines
      ctx.strokeStyle = 'rgba(140,132,108,0.5)'; ctx.lineWidth = Math.max(1, 1.2 * scale);
      for (var q = 1; q <= 3; q++) {
        ctx.beginPath();
        ctx.moveTo(side * span * 0.16 * q, -bodyL * 0.10 + q * 4 * scale);
        ctx.quadraticCurveTo(side * span * 0.30 * q, -wing * 20 * scale * q * 0.5, side * span * (0.34 * q + 0.18), tipY * q * 0.36 + 8 * scale);
        ctx.stroke();
      }
    });
    // tail fan
    ctx.fillStyle = '#3a3e4a';
    ctx.beginPath();
    ctx.moveTo(-16 * scale, bodyL * 0.34); ctx.lineTo(16 * scale, bodyL * 0.34);
    ctx.lineTo(26 * scale, bodyL * 0.62); ctx.lineTo(0, bodyL * 0.54); ctx.lineTo(-26 * scale, bodyL * 0.62);
    ctx.closePath(); ctx.fill();
    // body
    var bg = ctx.createLinearGradient(0, -bodyL * 0.5, 0, bodyL * 0.5);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.6, '#f1ecdc'); bg.addColorStop(1, '#d8d0ba');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 0, 27 * scale, bodyL * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(130,120,96,0.6)'; ctx.lineWidth = Math.max(1, 1.4 * scale); ctx.stroke();
    // trailing legs
    ctx.strokeStyle = '#4a4038'; ctx.lineWidth = Math.max(1.4, 3 * scale); ctx.lineCap = 'round';
    [-1, 1].forEach(function (side) {
      ctx.beginPath(); ctx.moveTo(side * 7 * scale, bodyL * 0.40);
      ctx.lineTo(side * 9 * scale, bodyL * 0.86); ctx.stroke();
    });
    // long neck reaching forward (up-screen) and head with red crown
    ctx.strokeStyle = '#f7f3e6'; ctx.lineWidth = Math.max(2, 13 * scale);
    ctx.beginPath(); ctx.moveTo(0, -bodyL * 0.38);
    ctx.quadraticCurveTo(3 * scale, -bodyL * 0.78, 0, -bodyL * 1.02); ctx.stroke();
    ctx.strokeStyle = 'rgba(140,130,104,0.45)'; ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.beginPath(); ctx.moveTo(6 * scale, -bodyL * 0.42);
    ctx.quadraticCurveTo(9 * scale, -bodyL * 0.78, 6 * scale, -bodyL * 1.0); ctx.stroke();
    ctx.fillStyle = '#fdfaf0';
    ctx.beginPath(); ctx.ellipse(0, -bodyL * 1.06, 11 * scale, 14 * scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c23b2e';   // red crown patch
    ctx.beginPath(); ctx.ellipse(0, -bodyL * 1.13, 6.5 * scale, 5 * scale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c2f38';   // cheek stripe + beak
    ctx.beginPath(); ctx.ellipse(-7 * scale, -bodyL * 1.05, 3.4 * scale, 7 * scale, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7 * scale, -bodyL * 1.05, 3.4 * scale, 7 * scale, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.moveTo(-3.5 * scale, -bodyL * 1.16); ctx.lineTo(3.5 * scale, -bodyL * 1.16);
    ctx.lineTo(0, -bodyL * 1.42); ctx.closePath(); ctx.fill();
    if (opts.leader) {  // gold leader chevron above the head
      ctx.fillStyle = '#ffcf4d'; ctx.strokeStyle = 'rgba(120,80,0,0.7)'; ctx.lineWidth = 1.5;
      var cy = -bodyL * 1.62 + Math.sin(flap * 0.5) * 3;
      ctx.beginPath(); ctx.moveTo(-15 * scale, cy); ctx.lineTo(0, cy + 13 * scale); ctx.lineTo(15 * scale, cy);
      ctx.lineTo(15 * scale, cy - 8 * scale); ctx.lineTo(0, cy + 4 * scale); ctx.lineTo(-15 * scale, cy - 8 * scale);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // Draws followers first (smaller, higher on screen), leader last and largest.
  function drawFlock(ctx, s, t) {
    var spread = 1 + (1 - s.tightness) * 0.9 + Math.abs(s.bank) * 0.35;
    var positions = [];
    for (var i = 0; i < SLOTS.length; i++) {
      var bird = s.birds[i + 1];
      if (!bird || bird.separated) continue;
      var side = SLOTS[i][0], row = SLOTS[i][1];
      var fx = 640 + side * row * 118 * spread + s.bank * -row * 26;
      var fy = 512 - row * 44 + Math.sin(t * 2.1 + i * 1.7) * 5 + s.pitchVis * row * 6;
      var sc = 0.62 - row * 0.085;
      positions.push({ x: fx, y: fy, sc: sc, i: i });
    }
    // slipstream ribbons from wingtip to the bird behind, when tight
    if (s.tightness > 0.55) {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.16 + s.tightness * 0.30) + ')';
      ctx.lineWidth = 3; ctx.setLineDash([10, 12]); ctx.lineDashOffset = -t * 90;
      positions.forEach(function (p) {
        ctx.beginPath(); ctx.moveTo(640 + (p.x - 640) * 0.35, 540);
        ctx.quadraticCurveTo((640 + p.x) / 2, (540 + p.y) / 2 + 26, p.x, p.y + 30 * p.sc); ctx.stroke();
      });
      ctx.setLineDash([]);
    }
    positions.slice().reverse().forEach(function (p) {
      var bird = s.birds[p.i + 1];
      drawCrane(ctx, p.x, p.y, p.sc, t * (5.2 + s.flapRate) + p.i * 0.9, s.bank * 0.55, {});
      if (bird.energy < 30) {  // tired marker
        ctx.fillStyle = 'rgba(255,120,90,0.95)'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('!', p.x, p.y - 74 * p.sc);
      }
    });
    // the leader, big in the lower centre of the frame
    var bob = Math.sin(t * (5.2 + s.flapRate)) * 4;
    drawCrane(ctx, 640, 548 + bob + s.pitchVis * 10, 1.18, t * (5.2 + s.flapRate), s.bank, { leader: true });
  }

  return { drawCrane: drawCrane, drawFlock: drawFlock, NAMES: NAMES };
})();
