// V-FORMATION — sky, mountains, patchwork fields, river, village and lake.
// Pseudo-3D chase view: the ground is drawn in perspective strips that scroll
// toward the viewer as the flock advances along the migration route.
window.VF = window.VF || {};
VF.terrain = (function () {
  var W = 1280, H = 720, HORIZON = 302;
  function hash2(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mixColor(c1, c2, t) {
    return 'rgb(' + Math.round(lerp(c1[0], c2[0], t)) + ',' + Math.round(lerp(c1[1], c2[1], t)) + ',' + Math.round(lerp(c1[2], c2[2], t)) + ')';
  }
  var FIELD = [[104,160,74],[132,178,84],[196,178,92],[86,140,70],[168,196,96],[214,196,110],[96,152,96],[150,170,76]];
  var FIELD_DARK = [[58,96,58],[70,110,62],[120,108,62],[50,88,54],[96,124,64],[132,118,70],[56,96,64],[88,108,56]];

  function drawSky(ctx, s) {
    var g = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
    if (s.stage === 2) { g.addColorStop(0, '#3c4666'); g.addColorStop(0.55, '#6d7594'); g.addColorStop(1, '#b8a894'); }
    else if (s.stage === 3) { g.addColorStop(0, '#5d8fc4'); g.addColorStop(0.55, '#a8c8e2'); g.addColorStop(1, '#f6ddae'); }
    else { g.addColorStop(0, '#4a7fb8'); g.addColorStop(0.5, '#93bede'); g.addColorStop(0.82, '#f2cf9a'); g.addColorStop(1, '#f7bd7e'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 60);
    // low sun with halo
    var sx = 980 - s.x * 60, sy = 238;
    var halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
    halo.addColorStop(0, 'rgba(255,236,180,0.95)'); halo.addColorStop(0.25, 'rgba(255,205,120,0.45)'); halo.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = halo; ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = s.stage === 2 ? '#e8ddc2' : '#fff3cf';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  }

  function drawMountains(ctx, s) {
    var layers = [
      { base: HORIZON + 6, amp: 118, col: s.stage === 2 ? '#4c5570' : '#6d87a8', par: 6, seed: 3 },
      { base: HORIZON + 14, amp: 78, col: s.stage === 2 ? '#3d4763' : '#54749c', par: 14, seed: 11 }
    ];
    layers.forEach(function (L) {
      ctx.fillStyle = L.col; ctx.beginPath(); ctx.moveTo(-40, L.base);
      for (var px = -40; px <= W + 40; px += 32) {
        var wx = (px + s.x * L.par * 8 + s.dist * L.par * 0.02) / 190;
        var hgt = L.amp * (0.35 + 0.65 * Math.abs(Math.sin(wx * 1.7 + L.seed) * 0.7 + Math.sin(wx * 4.3 + L.seed * 2) * 0.3));
        ctx.lineTo(px, L.base - hgt);
      }
      ctx.lineTo(W + 40, L.base); ctx.closePath(); ctx.fill();
      // snow caps on the far layer
      if (L.seed === 3) {
        ctx.fillStyle = 'rgba(245,248,252,0.85)';
        for (var qx = 60; qx < W; qx += 190) {
          var wx2 = (qx + s.x * L.par * 8 + s.dist * L.par * 0.02) / 190;
          var h2 = L.amp * (0.35 + 0.65 * Math.abs(Math.sin(wx2 * 1.7 + L.seed) * 0.7 + Math.sin(wx2 * 4.3 + L.seed * 2) * 0.3));
          if (h2 > 82) { ctx.beginPath(); ctx.moveTo(qx - 20, L.base - h2 + 22); ctx.lineTo(qx, L.base - h2); ctx.lineTo(qx + 20, L.base - h2 + 22); ctx.lineTo(qx + 6, L.base - h2 + 14); ctx.lineTo(qx - 6, L.base - h2 + 18); ctx.closePath(); ctx.fill(); }
        }
      }
    });
  }

  function drawClouds(ctx, s, t) {
    var dark = s.stage === 2;
    for (var i = 0; i < 14; i++) {
      var speed = 4 + (i % 4) * 3;
      var cx = ((hash2(i, 7) * 1600 - (t * speed + s.dist * (0.6 + (i % 3) * 0.35)) % 1600) + 1600) % 1600 - 160;
      var cy = 36 + hash2(i, 13) * 190, sc = 0.6 + hash2(i, 21) * 1.15;
      ctx.fillStyle = dark ? 'rgba(70,76,96,0.88)' : 'rgba(255,250,240,0.88)';
      blob(ctx, cx - s.x * 40 * sc, cy, 74 * sc, 20 * sc);
      blob(ctx, cx + 44 * sc - s.x * 40 * sc, cy + 8 * sc, 56 * sc, 16 * sc);
      blob(ctx, cx - 48 * sc - s.x * 40 * sc, cy + 10 * sc, 50 * sc, 14 * sc);
      ctx.fillStyle = dark ? 'rgba(46,52,72,0.55)' : 'rgba(244,205,170,0.5)';
      blob(ctx, cx - s.x * 40 * sc, cy + 15 * sc, 66 * sc, 12 * sc);
    }
  }
  function blob(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }

  // Ground strips: row r maps to a world distance ahead; fields are hashed by
  // (segment, lane) so the patchwork is stable while it scrolls past.
  function drawGround(ctx, s) {
    var rows = 46, segLen = 90;
    for (var r = rows - 1; r >= 0; r--) {
      var zNear = 26 * Math.pow(1.16, r), zFar = 26 * Math.pow(1.16, r + 1);
      var yNear = HORIZON + (H - HORIZON) * (26 / zNear) * 0.96;
      var yFar = HORIZON + (H - HORIZON) * (26 / zFar) * 0.96;
      if (yNear > H + 40) yNear = H + 40;
      var worldZ = s.dist + zNear, seg = Math.floor(worldZ / segLen);
      var fog = Math.min(1, r / rows);
      var halfW = 150 + (yNear - HORIZON) * 2.6;
      var cx = W / 2 - s.x * halfW * 0.85;
      var lanes = 9;
      for (var lane = -lanes; lane < lanes; lane++) {
        var x0 = cx + lane * (halfW / 4.2), x1 = cx + (lane + 1) * (halfW / 4.2);
        var fx0 = W / 2 - s.x * (150 + (yFar - HORIZON) * 2.6) * 0.85 + lane * ((150 + (yFar - HORIZON) * 2.6) / 4.2);
        var fx1 = W / 2 - s.x * (150 + (yFar - HORIZON) * 2.6) * 0.85 + (lane + 1) * ((150 + (yFar - HORIZON) * 2.6) / 4.2);
        var pick = Math.floor(hash2(seg, lane + 40) * FIELD.length);
        ctx.fillStyle = mixColor(FIELD[pick], s.stage === 2 ? [116,122,128] : [238,205,160], fog * 0.72);
        ctx.beginPath(); ctx.moveTo(fx0, yFar); ctx.lineTo(fx1, yFar); ctx.lineTo(x1, yNear); ctx.lineTo(x0, yNear); ctx.closePath(); ctx.fill();
        if (hash2(seg * 3, lane) > 0.86 && r < 30) { // tree clump
          ctx.fillStyle = mixColor(FIELD_DARK[pick], [150,150,140], fog * 0.6);
          blob(ctx, (x0 + x1) / 2, (yNear + yFar) / 2, Math.max(3, (x1 - x0) * 0.28), Math.max(2, (yNear - yFar) * 0.7));
        }
      }
      // winding river crossing the fields
      var riverX = Math.sin(worldZ / 620) * 1.35;
      var rxNear = cx + riverX * (halfW / 4.2) * 2.1;
      var halfFar = 150 + (yFar - HORIZON) * 2.6;
      var rxFar = W / 2 - s.x * halfFar * 0.85 + Math.sin((s.dist + zFar) / 620) * 1.35 * (halfFar / 4.2) * 2.1;
      ctx.strokeStyle = mixColor([86,158,196], [226,214,188], fog * 0.7);
      ctx.lineWidth = Math.max(1.5, (yNear - yFar) * 1.15);
      ctx.beginPath(); ctx.moveTo(rxFar, yFar); ctx.lineTo(rxNear, yNear); ctx.stroke();
      // village lights on some segments
      if (seg % 7 === 3 && r < 26) {
        for (var v = 0; v < 7; v++) {
          var vx = cx + (hash2(seg, v + 90) * 4 - 2) * (halfW / 4.2);
          ctx.fillStyle = 'rgba(255,214,130,' + (0.95 - fog * 0.6) + ')';
          ctx.fillRect(vx, yFar + hash2(v, seg) * (yNear - yFar), Math.max(2, (yNear - yFar) * 0.32), Math.max(2, (yNear - yFar) * 0.32));
        }
      }
    }
    // haze band at the horizon
    var hz = ctx.createLinearGradient(0, HORIZON - 26, 0, HORIZON + 74);
    hz.addColorStop(0, 'rgba(247,220,180,0)'); hz.addColorStop(0.5, 'rgba(247,220,180,0.42)'); hz.addColorStop(1, 'rgba(247,220,180,0)');
    ctx.fillStyle = hz; ctx.fillRect(0, HORIZON - 26, W, 100);
  }

  // The destination lake with a pale water-runway strip (stage 3 / landing).
  function drawLake(ctx, s) {
    var ahead = Math.max(0, s.lakeDist - s.dist);
    var scale = 340 / (ahead + 340);
    var cy = HORIZON + 46 + scale * 300, rx = 120 + scale * 560, ry = 16 + scale * 118;
    var cx = W / 2 + (0 - s.x) * scale * 420;
    var g = ctx.createRadialGradient(cx, cy, 10, cx, cy, rx);
    g.addColorStop(0, '#9fd0e8'); g.addColorStop(0.7, '#5f9fc6'); g.addColorStop(1, '#3f7fae');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,244,210,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    // water runway: pale strip with threshold bars, pointing at the flock
    ctx.fillStyle = 'rgba(238,246,250,0.75)';
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.10, cy + ry * 0.95); ctx.lineTo(cx + rx * 0.10, cy + ry * 0.95);
    ctx.lineTo(cx + rx * 0.035, cy - ry * 0.72); ctx.lineTo(cx - rx * 0.035, cy - ry * 0.72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(30,90,130,0.8)';
    for (var i = 0; i < 5; i++) {
      var yy = cy + ry * (0.8 - i * 0.34), ww = rx * (0.085 - i * 0.012);
      ctx.fillRect(cx - ww, yy, ww * 2, Math.max(2, ry * 0.045));
    }
    // sparkle
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (var k = 0; k < 26; k++) {
      var px = cx + (hash2(k, 5) * 2 - 1) * rx * 0.85, py = cy + (hash2(k, 9) * 2 - 1) * ry * 0.8;
      ctx.fillRect(px, py, 3 + hash2(k, 3) * 7, 2);
    }
  }

  return { drawSky: drawSky, drawMountains: drawMountains, drawClouds: drawClouds,
           drawGround: drawGround, drawLake: drawLake, HORIZON: HORIZON, W: W, H: H };
})();
