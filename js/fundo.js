/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   BRILHOS E BRASAS DO FUNDO (js/fundo.js)
   As duas luzes (vermelha e laranja) que reagem ao mouse e as brasas que sobem.
   ============================================================================ */
/* =========== BRILHOS DO FUNDO ===========
   Não seguem o mouse: cada um reage de um jeito. O vermelho foge pro lado contrário,
   o laranja vai um pouco junto e gira em volta. Tudo com atraso (lerp) e um balanço lento próprio. */
const orbR = document.getElementById('orbRed'), orbO = document.getElementById('orbOrange');
const mouseN = { x: 0, y: 0 }, orbCur = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { mouseN.x = e.clientX / innerWidth - .5; mouseN.y = e.clientY / innerHeight - .5; });
function stepOrbs(now) { // chamado pelo loop principal
  const t = now / 1000;
  orbCur.x += (mouseN.x - orbCur.x) * .02;
  orbCur.y += (mouseN.y - orbCur.y) * .02;
  const W = innerWidth, H = innerHeight;
  const rx = -orbCur.x * W * .12 + Math.sin(t * .13) * W * .03, ry = -orbCur.y * H * .10 + Math.cos(t * .11) * H * .03;
  const a = Math.atan2(orbCur.y, orbCur.x) + t * .05;     // o laranja "orbita" conforme a direção do mouse
  const d = Math.hypot(orbCur.x, orbCur.y);
  const ox = orbCur.x * W * .06 + Math.cos(a) * d * W * .08, oy = orbCur.y * H * .05 + Math.sin(a) * d * H * .08;
  orbR.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px) scale(${(1 + d * .15).toFixed(3)})`;
  orbO.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px) scale(${(1.05 - d * .1).toFixed(3)})`;
}

/* =========== BRASAS NO FUNDO ===========
   Poucas, e com cara de brasa: nascem embaixo, sobem acelerando (o ar quente empurra),
   o vento mexe elas de lado de forma irregular, e esfriam com o tempo:
   amarelo-branco -> laranja -> vermelho -> apagam. Desenhadas como risquinho (rastro). */
const cv = document.getElementById('embers');
const ctx = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let embers = [];
function resizeEmbers() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = innerWidth < 720 ? 4 : 7;
  if (embers.length !== n) embers = Array.from({ length: n }, () => spawn(true));
}
function spawn(first) {
  return {
    x: Math.random() * innerWidth,
    y: first ? innerHeight * (.35 + Math.random() * .65) : innerHeight + 8,
    vx: (Math.random() - .5) * 20, vy: -(25 + Math.random() * 45),
    life: first ? Math.random() * 2 : 0, max: 4 + Math.random() * 4,
    size: .8 + Math.random() * 1.2, fl: Math.random(), wait: first ? 0 : 1 + Math.random() * 5,
    seed: Math.random() * 100,
  };
}
// cor pela "temperatura" (1 = quente, 0 = apagada)
function heat(t) {
  if (t > .7) return [255, 225 + (t - .7) * 100, 150 + (t - .7) * 200];
  if (t > .4) return [255, 120 + (t - .4) * 350, 40 + (t - .4) * 300];
  return [140 + t * 290, 30 + t * 220, 10 + t * 75];
}
let lastE = performance.now();
function stepEmbers(now) { // chamado pelo loop principal
  const dt = Math.min(.05, (now - lastE) / 1000); lastE = now;
  const t = now / 1000;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  embers.forEach((p, i) => {
    if (p.wait > 0) { p.wait -= dt; return; }
    p.life += dt;
    if (p.life > p.max || p.y < -20) { embers[i] = spawn(false); return; }
    p.vy -= 14 * dt;                                                          // sobe acelerando
    p.vx += (Math.sin(t * 1.7 + p.seed) * 22 + (Math.random() - .5) * 60) * dt; // vento irregular
    p.vx *= .985;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.fl = Math.min(1, Math.max(0, p.fl + (Math.random() - .5) * .35));       // cintilar irregular
    const temp = 1 - p.life / p.max;
    const fade = Math.min(1, p.life * 2) * Math.min(1, temp * 3);             // acende e apaga suave
    const [r, g, b] = heat(temp);
    const a = fade * (.55 + .45 * p.fl);
    const tx = p.x - p.vx * .06, ty = p.y - p.vy * .06;                       // rastro
    ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${a * .18})`;
    ctx.lineWidth = p.size * 5;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${a})`;
    ctx.lineWidth = p.size * (0.6 + temp * .6);
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(p.x, p.y); ctx.stroke();
  });
}
addEventListener('resize', resizeEmbers);
resizeEmbers();

