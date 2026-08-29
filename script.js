(() => {
  "use strict";
  const canvas = document.getElementById("field");
  const ctx = canvas.getContext("2d");
  const work = document.getElementById("work");
  const origin = document.getElementById("origin");
  const silence = document.getElementById("silence");
  const whisper = document.getElementById("whisper");
  const counter = document.getElementById("count");
  const world = { nodes: [], scars: [], pointer: { x: 0, y: 0, down: false }, lastBirth: 0, count: 0 };
  let entered = false, raf = 0, last = performance.now(), next = last + 2400;

  function fit() {
    const d = Math.min(devicePixelRatio, 2);
    canvas.width = innerWidth * d; canvas.height = innerHeight * d;
    canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px";
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function birth(x, y, amount = 7) {
    const now = performance.now();
    world.scars.push({ x, y, born: now, kind: Math.random() });
    for (let i = 0; i < amount; i++) {
      const a = i / amount * Math.PI * 2 + Math.random() * .7;
      const speed = .08 + Math.random() * .32;
      world.nodes.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, born: now, life: 17000 + Math.random() * 31000, phase: Math.random() * 7, kind: Math.random() });
    }
    if (world.nodes.length > 150) world.nodes.splice(0, world.nodes.length - 150);
    world.count += 1; counter.textContent = String(world.count).padStart(3, "0");
  }
  function draw(now) {
    const dt = Math.min(2, (now - last) / 16.67); last = now;
    const w = innerWidth, h = innerHeight;
    ctx.fillStyle = "rgba(239,233,219,.055)"; ctx.fillRect(0, 0, w, h);
    if (now > next) {
      const a = now * .000071, r = Math.min(w, h) * (.12 + .23 * (.5 + .5 * Math.sin(now * .00013)));
      birth(w / 2 + Math.cos(a * 7) * r, h / 2 + Math.sin(a * 5) * r, 3);
      next = now + 3800 + Math.random() * 4800;
    }
    const alive = world.nodes.filter(p => now - p.born < p.life); world.nodes = alive;
    for (let i = 0; i < alive.length; i++) {
      const p = alive[i], age = (now - p.born) / p.life; let ax = 0, ay = 0;
      for (let j = 0; j < alive.length; j++) {
        if (i === j) continue;
        const q = alive[j], dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
        if (d2 < 4 || d2 > 25000) continue;
        const d = Math.sqrt(d2), force = (d < 34 ? -.009 : .00034) * (1 - age);
        ax += dx / d * force; ay += dy / d * force;
        if (j > i && d < 128) {
          const alpha = (1 - d / 128) * Math.sin(Math.PI * age) * .13;
          ctx.strokeStyle = p.kind > .72 ? "rgba(161,107,54," + alpha + ")" : "rgba(27,35,31," + alpha + ")";
          ctx.lineWidth = .45; ctx.beginPath(); ctx.moveTo(p.x, p.y);
          const bend = Math.sin(p.phase + now * .0003) * d * .18;
          ctx.quadraticCurveTo((p.x + q.x) / 2 - dy / d * bend, (p.y + q.y) / 2 + dx / d * bend, q.x, q.y); ctx.stroke();
        }
      }
      const dx = world.pointer.x - p.x, dy = world.pointer.y - p.y, dd = Math.hypot(dx, dy) || 1;
      if (dd < 190) { const f = (world.pointer.down ? .018 : .0025) * (1 - dd / 190); ax += dx / dd * f; ay += dy / dd * f; }
      p.vx = (p.vx + ax * dt) * .997; p.vy = (p.vy + ay * dt) * .997; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0 || p.x > w) p.vx *= -1; if (p.y < 0 || p.y > h) p.vy *= -1;
      const alpha = Math.sin(Math.PI * age) * (.32 + p.kind * .3), radius = .7 + p.kind * 2.3 * (1 - age);
      ctx.fillStyle = p.kind > .78 ? "rgba(154,91,41," + alpha + ")" : "rgba(18,26,23," + alpha + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2); ctx.fill();
    }
    world.scars = world.scars.filter(s => now - s.born < 28000);
    world.scars.forEach(s => {
      const age = (now - s.born) / 28000, r = 4 + age * Math.min(w, h) * .24;
      ctx.strokeStyle = s.kind > .5 ? "rgba(145,91,47," + ((1 - age) * .075) + ")" : "rgba(29,45,39," + ((1 - age) * .065) + ")";
      ctx.lineWidth = .5; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.stroke();
    });
    raf = requestAnimationFrame(draw);
  }
  function enter(event) {
    event.stopPropagation(); entered = true; work.classList.add("awake");
    ctx.fillStyle = "#efe9db"; ctx.fillRect(0, 0, innerWidth, innerHeight);
    birth(innerWidth / 2, innerHeight / 2, 11); last = performance.now(); raf = requestAnimationFrame(draw);
  }
  function plant(event) {
    if (!entered || event.target === silence) return;
    const now = performance.now(); if (now - world.lastBirth < 260) return;
    world.lastBirth = now; world.pointer = { x: event.clientX, y: event.clientY, down: true }; birth(event.clientX, event.clientY, 9);
  }
  fit(); addEventListener("resize", fit);
  origin.addEventListener("click", enter);
  work.addEventListener("pointermove", e => { world.pointer = { x: e.clientX, y: e.clientY, down: e.buttons > 0 }; });
  work.addEventListener("pointerdown", plant);
  work.addEventListener("pointerup", () => { world.pointer.down = false; });
  silence.addEventListener("click", e => { e.stopPropagation(); whisper.classList.toggle("hidden"); silence.textContent = whisper.classList.contains("hidden") ? "言" : "・"; });
  addEventListener("pagehide", () => cancelAnimationFrame(raf));
})();
