// V-FORMATION — Migrasi Bangau. You lead a V of nine cranes on migration.
// The leader pays full price for the wind; followers ride the slipstream and
// recover. Rotate the leader (R) before it tires, thread the wind rings,
// cross the storm corridor gently, then land the flock on the lake.
(function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 1280, H = 720;
  var keys = {}, mouse = { x: 640, y: 360, active: false };
  var shotParam = new URLSearchParams(location.search).get('shot');

  function freshBirds() {
    return VF.flock.NAMES.map(function (name, i) {
      return { name: name, energy: 92 - i * 3, separated: false };
    });
  }
  function newState() {
    return {
      mode: 'title', stage: 1, time: 0, dist: 0, x: 0, alt: 420, speed: 86,
      heading: 42, bank: 0, pitchVis: 0, flapRate: 0, throttle: 0.55,
      birds: freshBirds(), tightness: 0.86, integrity: 100, score: 0,
      rings: VF.missions.makeRings(1, 0), ringsPassed: 0, ringsTotal: 5,
      cells: [], lakeDist: 11800, rotateCooldown: 0, message: '', messageUntil: 0,
      warn: '', endTitle: '', endText: '', shake: 0, landed: false
    };
  }
  var s = newState();

  function say(text, secs) { s.message = text; s.messageUntil = s.time + (secs || 4); }
  function startGame() {
    var keep = s.mode; s = newState(); s.mode = 'play';
    say('Ikuti ring emas! Pemimpin ' + s.birds[0].name + ' membuka jalan.', 5);
    VF.audio.ensureAudio();
    return keep;
  }
  function rotateLeader(manual) {
    if (s.rotateCooldown > 0 || s.mode !== 'play') return;
    // freshest follower takes the point; the tired leader drops to the tail
    var best = 1;
    for (var i = 2; i < s.birds.length; i++) if (!s.birds[i].separated && s.birds[i].energy > s.birds[best].energy) best = i;
    var old = s.birds[0];
    s.birds[0] = s.birds[best]; s.birds[best] = old;
    s.rotateCooldown = 6; s.score += manual ? 25 : 10;
    say('Rotasi! ' + s.birds[0].name + ' memimpin, ' + old.name + ' pulih di ekor V.', 4);
    VF.audio.rotateCall();
  }
  function advanceStage() {
    if (s.stage === 1) {
      s.stage = 2; s.cells = VF.missions.makeStormCells(s.dist);
      s.rings = VF.missions.makeRings(2, s.dist + 300); s.ringsTotal += 3;
      say('Koridor badai di depan — belok halus, jaga keutuhan V!', 6);
    } else if (s.stage === 2) {
      s.stage = 3; s.cells = []; s.rings = [];
      s.lakeDist = s.dist + 2600;
      say('Danau tujuan terlihat! Turun perlahan, pelankan kepakan.', 6);
    }
  }
  function endGame(win, title, text) {
    s.mode = win ? 'win' : 'lose'; s.endTitle = title; s.endText = text;
    if (win) { s.score += Math.round(s.integrity * 4 + s.birds.reduce(function (a, b) { return a + b.energy; }, 0)); VF.audio.splashLanding(); }
  }

  function update(dt) {
    s.time += dt;
    if (s.mode !== 'play') return;
    var left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
    var up = keys.ArrowUp || keys.KeyW, down = keys.ArrowDown || keys.KeyS;
    var steer = (right ? 1 : 0) - (left ? 1 : 0);
    var climb = (up ? 1 : 0) - (down ? 1 : 0);
    if (mouse.active && !left && !right) steer = Math.max(-1, Math.min(1, (mouse.x - 640) / 320));
    if (mouse.active && !up && !down) climb = Math.max(-1, Math.min(1, (360 - mouse.y) / 260));
    var burst = keys.Space ? 1 : 0;
    if (keys.ShiftLeft || keys.ShiftRight) s.throttle = Math.min(1, s.throttle + dt * 0.7);
    if (keys.ControlLeft) s.throttle = Math.max(0.15, s.throttle - dt * 0.7);
    s.bank += ((steer * 0.42) - s.bank) * Math.min(1, dt * 4);
    s.pitchVis += ((-climb * 0.5) - s.pitchVis) * Math.min(1, dt * 4);
    s.heading = ((s.heading + steer * 26 * dt) % 360 + 360) % 360;
    s.x = Math.max(-1.6, Math.min(1.6, s.x + steer * dt * 0.55));
    var targetSpeed = 46 + s.throttle * 74 + burst * 22 - climb * 13;
    s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 1.1);
    s.alt = Math.max(24, Math.min(760, s.alt + climb * dt * 95 + (s.speed - 78) * dt * 0.55));
    s.dist += s.speed / 3.6 * dt * 3.1;   // route metres, sped up for game pace
    s.flapRate = s.throttle * 2.4 + burst * 2.2;
    if (burst && Math.floor(s.time * 3) !== Math.floor((s.time - dt) * 3)) VF.audio.wingbeat(true);

    // Formation discipline: hard turns and speed widen the V and cost energy.
    var harsh = Math.abs(steer) > 0.85 && s.speed > 105;
    var targetTight = harsh ? 0.34 : (Math.abs(steer) > 0.3 ? 0.62 : 0.9);
    s.tightness += (targetTight - s.tightness) * Math.min(1, dt * 1.6);
    s.integrity = Math.max(0, Math.min(100, s.integrity + (harsh ? -dt * 7 : dt * (s.tightness > 0.7 ? 2.2 : 0.4))));
    // Leader pays for the wind; slipstream followers recover when tight.
    s.birds[0].energy = Math.max(0, s.birds[0].energy - dt * (2.6 + s.throttle * 3.4 + burst * 3));
    for (var i = 1; i < s.birds.length; i++) {
      var gain = s.tightness > 0.65 ? dt * 1.9 : -dt * 1.1;
      s.birds[i].energy = Math.max(0, Math.min(100, s.birds[i].energy + gain));
      if (s.integrity < 26 && i === s.birds.length - 1 && !s.birds[i].separated) {
        s.birds[i].separated = true; s.integrity = 40;
        say(s.birds[i].name + ' terpisah dari formasi! Terbang lebih halus.', 5); VF.audio.warnBuzz();
      }
    }
    s.rotateCooldown = Math.max(0, s.rotateCooldown - dt);
    s.warn = '';
    if (s.speed < 52 && s.stage < 3) { s.warn = '⚠ STALL — kepak lebih kuat (Shift)!'; s.alt = Math.max(24, s.alt - dt * 40); }
    else if (s.birds[0].energy < 26) s.warn = 'Pemimpin lelah — tekan R untuk rotasi!';
    else if (s.integrity < 40) s.warn = 'Formasi melebar — kurangi belokan tajam!';
    if (s.birds[0].energy <= 4) rotateLeader(false);
    if (s.messageUntil < s.time) s.message = '';

    // Rings
    s.rings.forEach(function (ring) {
      if (ring.passed || ring.missed) return;
      if (s.dist >= ring.dist) {
        var dx = Math.abs(s.x - ring.x), da = Math.abs(s.alt - ring.alt);
        if (dx < 0.34 && da < 95) {
          ring.passed = true; s.ringsPassed++;
          var pts = 200 + Math.round(s.tightness * 150);
          s.score += pts; say('Ring terlewati! +' + pts + ' · slipstream ' + (s.tightness > 0.7 ? 'rapat' : 'lebar'), 3.5);
          VF.audio.ringChime();
        } else { ring.missed = true; say('Ring terlewat — tetap jaga energi formasi.', 3.5); VF.audio.warnBuzz(); }
      }
    });
    // Storm cells
    s.cells.forEach(function (cell) {
      if (cell.hit) return;
      if (Math.abs(s.dist - cell.dist) < 90 && Math.abs(s.x - cell.x) < cell.r && Math.abs(s.alt - cell.alt) < 120) {
        cell.hit = true; s.integrity = Math.max(0, s.integrity - 17); s.shake = 0.7;
        s.birds.forEach(function (b) { b.energy = Math.max(0, b.energy - 5); });
        say('Turbulensi menghantam V! Keutuhan turun.', 4); VF.audio.warnBuzz();
      }
    });
    s.shake = Math.max(0, s.shake - dt);
    // Stage progression
    if (s.stage === 1 && s.rings.every(function (r) { return r.passed || r.missed; })) {
      if (s.ringsPassed >= 3) advanceStage();
      else endGame(false, 'Migrasi Gagal', 'Terlalu banyak ring terlewat. Bangau berputar mencari angin lain.');
    } else if (s.stage === 2 && s.dist > s.cells[s.cells.length - 1].dist + 500) {
      if (s.birds.filter(function (b) { return !b.separated; }).length >= 6) advanceStage();
      else endGame(false, 'Formasi Pecah', 'Badai memisahkan terlalu banyak bangau dari V.');
    } else if (s.stage === 3 && s.dist >= s.lakeDist) {
      if (s.alt < 130 && s.speed < 82 && Math.abs(s.x) < 0.75) {
        s.landed = true;
        endGame(true, 'Mendarat di Danau!', 'Sembilan bangau menyentuh air bersama — migrasi selesai.');
      } else if (s.dist > s.lakeDist + 900) {
        endGame(false, 'Melewati Danau', 'Terlalu tinggi / cepat untuk mendarat. Turun dan pelankan lebih awal.');
      } else say('Di atas danau: turun < 130 m, kecepatan < 82 km/j, luruskan!', 2);
    }
    var avgEnergy = s.birds.reduce(function (a, b) { return a + b.energy; }, 0) / s.birds.length;
    if (avgEnergy < 6) endGame(false, 'Kehabisan Energi', 'Formasi kelelahan. Rotasi pemimpin lebih awal lain kali.');
    VF.audio.setWind(s.speed, s.stage === 2);
  }

  function drawScene(t) {
    ctx.save();
    if (s.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * s.shake, (Math.random() - 0.5) * 10 * s.shake);
    VF.terrain.drawSky(ctx, s);
    VF.terrain.drawMountains(ctx, s);
    VF.terrain.drawClouds(ctx, s, t);
    VF.terrain.drawGround(ctx, s);
    if (s.stage === 3 || shotParam === '4') VF.terrain.drawLake(ctx, s);
    var next = s.rings.filter(function (r) { return !r.passed && !r.missed; })[0];
    s.rings.slice().reverse().forEach(function (r) { VF.missions.drawRing(ctx, s, r, t, r === next); });
    s.cells.slice().reverse().forEach(function (c) { VF.missions.drawStormCell(ctx, s, c, t); });
    VF.flock.drawFlock(ctx, s, t);
    ctx.restore();
    // gentle vignette
    var v = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
    v.addColorStop(0, 'rgba(10,14,30,0)'); v.addColorStop(1, 'rgba(10,14,30,0.30)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  function drawTitle(t) {
    drawScene(t);
    ctx.fillStyle = 'rgba(10,16,34,0.45)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd970'; ctx.font = 'bold 84px Georgia, serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 14;
    ctx.fillText('V-FORMATION', 640, 196); ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff'; ctx.font = 'italic 34px Georgia, serif';
    ctx.fillText('— Migrasi Bangau —', 640, 244);
    VF.hud.panel(ctx, 340, 286, 600, 252);
    ctx.fillStyle = '#eef4fc'; ctx.font = '21px system-ui, sans-serif';
    var lines = [
      'Pimpin 9 bangau bermigrasi dalam formasi V.',
      'Pemimpin boros energi — pengikut hemat di slipstream.',
      'Rotasi pemimpin (R) sebelum ia kelelahan!',
      '',
      '← → / A D  belok        ↑ ↓ / W S  naik · turun',
      'Shift  kepak kuat        Spasi  semburan kepak',
      'R  rotasi pemimpin     P  jeda      M  senyap',
      'Mouse juga bisa mengemudi. Klik / Enter untuk mulai.'
    ];
    lines.forEach(function (line, i) { ctx.fillText(line, 640, 330 + i * 27); });
    if (Math.sin(t * 3) > -0.2) {
      ctx.fillStyle = '#ffcf4d'; ctx.font = 'bold 27px system-ui, sans-serif';
      ctx.fillText('▶  TEKAN ENTER UNTUK TERBANG', 640, 606);
    }
  }
  function drawEnd(t) {
    drawScene(t);
    ctx.fillStyle = 'rgba(10,16,34,0.52)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.mode === 'win' ? '#8ef0b3' : '#ff9a8a';
    ctx.font = 'bold 62px Georgia, serif'; ctx.fillText(s.endTitle, 640, 238);
    ctx.fillStyle = '#ffffff'; ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(s.endText, 640, 292);
    VF.hud.panel(ctx, 440, 336, 400, 168);
    ctx.fillStyle = '#eef4fc'; ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Skor akhir: ' + s.score, 640, 382);
    ctx.fillText('Ring terlewati: ' + s.ringsPassed + ' / ' + s.ringsTotal, 640, 420);
    ctx.fillText('Bangau utuh: ' + s.birds.filter(function (b) { return !b.separated; }).length + ' / 9', 640, 458);
    ctx.fillStyle = '#ffcf4d'; ctx.font = 'bold 25px system-ui, sans-serif';
    ctx.fillText('ENTER — migrasi lagi', 640, 580);
  }
  function drawPaused() {
    ctx.fillStyle = 'rgba(10,16,34,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 54px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('JEDA', 640, 350);
    ctx.font = '22px system-ui, sans-serif'; ctx.fillText('P untuk lanjut · R rotasi pemimpin · M senyap', 640, 398);
  }

  // Deterministic screenshot scenes (?shot=1..4): real game state, posed.
  function poseShot(n) {
    s = newState(); s.mode = 'play'; s.time = 12.4;
    if (n === '1') {
      s.dist = 900; s.x = -0.08; s.alt = 438; s.speed = 94; s.heading = 42; s.tightness = 0.9;
      s.rings = VF.missions.makeRings(1, 1040); s.ringsPassed = 1; s.score = 350;
      s.message = 'Ring emas di depan — slipstream rapat, energi hemat!';
    } else if (n === '2') {
      s.stage = 2; s.dist = 5200; s.x = 0.22; s.alt = 452; s.speed = 88; s.heading = 58; s.tightness = 0.62; s.integrity = 74;
      s.cells = VF.missions.makeStormCells(4950); s.rings = VF.missions.makeRings(2, 5650); s.ringsPassed = 5; s.ringsTotal = 8; s.score = 1450;
      s.birds[0].energy = 34;
      s.message = 'Sel turbulensi! Belok halus — pemimpin hampir lelah.';
      s.warn = 'Pemimpin lelah — tekan R untuk rotasi!';
    } else if (n === '3') {
      s.dist = 2100; s.x = 0.05; s.alt = 486; s.speed = 98; s.heading = 36; s.tightness = 0.94; s.bank = -0.14;
      s.rings = VF.missions.makeRings(1, 2280); s.ringsPassed = 3; s.score = 980;
      s.birds = freshBirds(); s.birds[0].name = 'Laras'; s.birds[0].energy = 88;
      s.message = 'Rotasi! Laras memimpin, Saka pulih di ekor V.';
    } else if (n === '4') {
      s.stage = 3; s.dist = 10900; s.lakeDist = 11800; s.x = 0.04; s.alt = 118; s.speed = 64; s.heading = 48; s.tightness = 0.88;
      s.rings = []; s.ringsPassed = 7; s.ringsTotal = 8; s.score = 2310;
      s.message = 'Danau tujuan! Turun < 90 m, pelankan, luruskan formasi.';
    }
  }

  var last = performance.now(), paused = false;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused && !shotParam) update(dt);
    var t = shotParam ? 12.4 : s.time + (s.mode === 'title' ? now / 1000 : 0);
    if (s.mode === 'title' && !shotParam) { s.dist += dt * 30; drawTitle(now / 1000); }
    else if (s.mode === 'win' || s.mode === 'lose') { drawEnd(t); VF.hud.drawHud(ctx, s); }
    else { drawScene(t); VF.hud.drawHud(ctx, s); if (paused) drawPaused(); }
    requestAnimationFrame(frame);
  }
  if (shotParam) poseShot(shotParam);
  requestAnimationFrame(frame);

  window.addEventListener('keydown', function (e) {
    keys[e.code] = true; VF.audio.ensureAudio();
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].indexOf(e.code) >= 0) e.preventDefault();
    if (e.code === 'Enter' && s.mode !== 'play') startGame();
    if (e.code === 'KeyR') rotateLeader(true);
    if (e.code === 'KeyP' && s.mode === 'play') paused = !paused;
    if (e.code === 'KeyM') VF.audio.toggleMute();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  canvas.addEventListener('mousemove', function (e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width * W;
    mouse.y = (e.clientY - r.top) / r.height * H;
    mouse.active = true;
  });
  canvas.addEventListener('mousedown', function () {
    VF.audio.ensureAudio();
    if (s.mode !== 'play') startGame();
  });
})();
