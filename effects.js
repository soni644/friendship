/* Glitter, stars, golden dust, hearts, floating emojis and sparkle bursts. */
window.FX = (() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const noop = () => {};
  if (calm) return { calm, burst: noop, finale: noop };
  const canvas = document.getElementById("sky"), ctx = canvas.getContext("2d");
  const rand = (a, b) => a + Math.random() * (b - a);
  const COLORS = ["#fff4cf", "#f3d27c", "#d6a53f", "#ffe9a8"];
  let w, h, base = [], hearts = [], sparks = [], finaleOn = false, last = 0;

  function make(type) {
    return { type, x: rand(0, w), y: rand(0, h), r: type === "star" ? rand(3, 8) : type === "dust" ? rand(.4, 1.3) : rand(1.2, 3.2),
      v: type === "glitter" ? rand(.25, .9) : -rand(.08, .35), p: rand(0, 6.3), s: rand(1, 3.5), c: COLORS[(Math.random() * 4) | 0] };
  }
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = Math.min(1, Math.max(.45, w / 1200));
    base = [["glitter", 110], ["dust", 140], ["star", 28]].flatMap(([t, n]) => Array.from({ length: Math.round(n * k) }, () => make(t)));
  }
  function star(x, y, r) {
    ctx.beginPath(); ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  }
  function heart(x, y, r) {
    ctx.beginPath(); ctx.moveTo(x, y + r);
    ctx.bezierCurveTo(x - r * 1.8, y - r * .2, x - r * .8, y - r * 1.4, x, y - r * .4);
    ctx.bezierCurveTo(x + r * .8, y - r * 1.4, x + r * 1.8, y - r * .2, x, y + r); ctx.fill();
  }
  function frame(t) {
    const step = Math.min((t - last) / 16.7, 3) || 1; last = t;
    ctx.clearRect(0, 0, w, h);
    for (const d of base) {
      d.y = (d.y + d.v * step + h) % h; d.x += Math.sin(t / 1500 + d.p) * .15;
      const tw = Math.abs(Math.sin(t / 1000 * d.s + d.p));
      ctx.fillStyle = d.c;
      if (d.type === "star") { ctx.globalAlpha = tw ** 4; star(d.x, d.y, d.r * (.5 + tw)); }
      else if (d.type === "glitter") { ctx.globalAlpha = .15 + .75 * tw ** 2; ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.p + t / 900); ctx.fillRect(-d.r / 2, -d.r / 2, d.r, d.r * (.4 + tw)); ctx.restore(); }
      else { ctx.globalAlpha = .2 + .35 * tw; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.3); ctx.fill(); }
    }
    if (finaleOn) for (const q of hearts) {
      q.y -= q.v * step; if (q.y < -10) { q.y = h + 10; q.x = rand(0, w); }
      ctx.globalAlpha = q.a; ctx.fillStyle = q.c; heart(q.x + Math.sin(t / 900 + q.p) * 12, q.y, q.r);
    }
    sparks = sparks.filter((q) => q.life > 0);
    for (const q of sparks) {
      q.x += q.vx * step; q.y += q.vy * step; q.vy += .08 * step; q.life -= .012 * step;
      ctx.globalAlpha = Math.max(q.life, 0); ctx.fillStyle = q.c;
      (q.heart ? heart : star)(q.x, q.y, q.r);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  addEventListener("resize", size); size(); requestAnimationFrame(frame);

  const box = document.getElementById("emojis");
  const set = ["❤️", "💛", "💖", "🥹", "✨", "🫶🏽", "💕"];
  const total = innerWidth < 700 ? 14 : 26;
  for (let i = 0; i < total; i++) {
    const e = document.createElement("span"), time = rand(13, 26);
    e.textContent = set[i % set.length];
    e.style.cssText = `left:${(i / total) * 96 + rand(0, 3)}%;font-size:${rand(13, 28)}px;animation-duration:${time}s;animation-delay:-${rand(0, time)}s;--x:${rand(-60, 60)}px;--o:${rand(.3, .7)}`;
    box.append(e);
  }
  return {
    calm,
    burst(x = w / 2, y = h / 2, n = 30, power = 5) {
      for (let i = 0; i < n && sparks.length < 600; i++) {
        const a = rand(0, 6.3), s = rand(1, power);
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, r: rand(3, 9), life: rand(.7, 1.2), heart: i % 3 === 0, c: COLORS[i % 4] });
      }
    },
    finale(on) {
      finaleOn = on;
      if (on && !hearts.length) hearts = Array.from({ length: w < 700 ? 110 : 240 }, () => ({ x: rand(0, w), y: rand(0, h), r: rand(2, 7), v: rand(.2, .9), a: rand(.12, .6), p: rand(0, 6.3), c: COLORS[(Math.random() * 4) | 0] }));
    }
  };
})();
