/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   TEXTO QUEIMANDO (js/texto-queimando.js)
   O fogo nos textos com a classe .burn, nascendo por onde o mouse passa.
   ============================================================================ */
/* =========== TEXTO QUEIMANDO (mesmo fogo das janelas) ===========
   O fogo nasce por onde o mouse passa. Cada texto tem um "mapa de calor": o mouse pinta calor
   nele, e o calor vai esfriando devagar. O shader (o mesmo tipo das janelas) queima as letras
   onde está quente, com borda em brasa, parte chamuscada e ilhas. Esfriando, as letras se refazem.
   Um único WebGL desenha todos os textos. */
const TEXT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uHeat; uniform float uT; uniform vec2 uSize;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int k = 0; k < 4; k++){ v += vn(p) * a; p = p * 2.1 + 7.3; a *= .5; } return v; }
void main(){
  vec2 px = vUv * uSize;
  float a = texture(uTex, vUv).a;
  float ad = 0.;
  for (int k = 0; k < 8; k++){ float an = float(k) * .785; ad = max(ad, texture(uTex, vUv + vec2(cos(an), sin(an)) * 5. / uSize).a); }
  float H = texture(uHeat, vUv).a;                     // calor deixado pelo mouse (0 a 1)
  float n = fbm(px / 30.), hf = fbm(px / 8. + 13.);
  float field = .22 + n * .32 + smoothstep(.55, .8, hf) * .14 + hf * .05; // resistência do "papel" em cada ponto
  float v = field - H * .85;
  float keep = smoothstep(0., .008, v);
  float charA = 1. - smoothstep(0., .045, v);
  float flick = .82 + .18 * sin(uT * 7. + n * 40.);
  float heat = (1. - smoothstep(-.004, .035, v)) * flick;
  float glow = smoothstep(-.012, -.001, v) * (1. - smoothstep(.003, .035, v)) * flick;
  vec3 gc = vec3(1., (60. + heat * 180.) / 255., (10. + heat * heat * 120.) / 255.);
  vec3 base = mix(vec3(.93), vec3(.12, .05, .03), charA * .95);
  float ga = glow * (.4 + heat * .6) * a;
  float halo = smoothstep(-.04, 0., v) * (1. - smoothstep(0., .05, v)) * ad * .35 * flick * step(.02, H);
  float k2 = a * keep;
  o = vec4(base * k2 + gc * ga + vec3(1., .42, .1) * halo * (1. - k2), clamp(k2 + ga + halo * (1. - k2), 0., 1.));
}`;
let TG = null;
function textGL() {
  if (TG !== null) return TG;
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return (TG = false);
  // se o navegador derrubar esse contexto (limite de WebGL no celular), cria outro na próxima vez
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); TG = null; });
  const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, TEXT_FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return (TG = false);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const mk = (unit) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const tText = mk(0), tHeat = mk(1);
  const u = (n) => gl.getUniformLocation(prog, n);
  gl.uniform1i(u('uTex'), 0); gl.uniform1i(u('uHeat'), 1);
  return (TG = { c, gl, tText, tHeat, uT: u('uT'), uSize: u('uSize') });
}

// (o Map 'burns' com o estado de cada texto fica lá no começo do arquivo)
const PAD = 26;            // espaço em volta pro brilho e pras fagulhas
const HS = 4;              // o mapa de calor tem 1/4 da resolução (fica mais suave e leve)
function prepBurn(el) {
  let B = burns.get(el);
  if (!B) {
    const cv = document.createElement('canvas'); cv.className = 'burn-cv'; cv.style.display = 'none';
    B = { el, cv, ctx: cv.getContext('2d'), src: document.createElement('canvas'), heat: document.createElement('canvas'),
      sparks: [], alpha: null, hover: false, mx: 0, my: 0, lastHot: 0, key: '' };
    burns.set(el, B);
  }
  if (!el.contains(B.cv)) el.appendChild(B.cv); // a troca de idioma recria o texto e tira o canvas
  const cs = getComputedStyle(el), r = el.getBoundingClientRect();
  // offsetWidth = tamanho "de verdade" do elemento; r.width = tamanho na tela (pode estar escalado na janela)
  const scale = el.offsetWidth ? r.width / el.offsetWidth : 1;
  const dpr = Math.min(3, (devicePixelRatio || 1) * Math.max(1, scale));
  const W = Math.ceil(el.offsetWidth + PAD * 2), H = Math.ceil(el.offsetHeight + PAD * 2);
  const text = el.dataset.text || el.firstChild?.textContent || '';
  const key = `${W}x${H}:${text}:${cs.fontSize}`;
  if (key === B.key) return B;                  // nada mudou: reaproveita (e mantém o calor)
  B.key = key;
  for (const c of [B.cv, B.src]) { c.width = W * dpr; c.height = H * dpr; }
  B.heat.width = Math.ceil(W / HS); B.heat.height = Math.ceil(H / HS);
  Object.assign(B.cv.style, { left: -PAD + 'px', top: -PAD + 'px', width: W + 'px', height: H + 'px' });
  // desenha o texto (mesma fonte, tamanho e espaçamento do CSS), alinhado com o texto real
  const g = B.src.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing;
  g.fillStyle = '#fff';
  const m = g.measureText(text);
  const fs = parseFloat(cs.fontSize), lh = cs.lineHeight === 'normal' ? fs * 1.2 : parseFloat(cs.lineHeight);
  const asc = m.fontBoundingBoxAscent ?? fs * .8, desc = m.fontBoundingBoxDescent ?? fs * .2;
  g.fillText(text, PAD + parseFloat(cs.paddingLeft || 0), PAD + parseFloat(cs.paddingTop || 0) + (lh - (asc + desc)) / 2 + asc);
  const tmp = B.heat.getContext('2d'); tmp.clearRect(0, 0, B.heat.width, B.heat.height);
  const aw = B.heat.width, ah = B.heat.height, ac = document.createElement('canvas'); ac.width = aw; ac.height = ah;
  const acx = ac.getContext('2d'); acx.drawImage(B.src, 0, 0, aw, ah);
  B.alpha = { w: aw, h: ah, d: acx.getImageData(0, 0, aw, ah).data, W, H, fs };
  return B;
}
function startBurn(el) {
  if (!textGL() || reduceMotion) return;
  const B = prepBurn(el);
  B.hover = true;
  // a sombra é um filtro no elemento inteiro (texto + desenho do fogo): onde a letra queima, a sombra some junto
  el.style.color = 'transparent'; B.cv.style.display = 'block';
}
function moveBurn(el, e) {
  const B = burns.get(el); if (!B) return;
  const r = el.getBoundingClientRect();
  const sx = el.offsetWidth / (r.width || 1), sy = el.offsetHeight / (r.height || 1); // tela -> unidades do elemento
  B.mx = (e.clientX - r.left) * sx + PAD; B.my = (e.clientY - r.top) * sy + PAD;
}
function renderBurnText(B, dt, t) {
  const T = TG, gl = T.gl, { W, H, fs } = B.alpha;
  // 1) mapa de calor: esfria devagar; com o mouse em cima, pinta calor onde ele está
  const hc = B.heat.getContext('2d');
  hc.globalCompositeOperation = 'destination-out';
  hc.fillStyle = `rgba(0,0,0,${Math.min(1, dt * (B.hover ? .9 : .55))})`; // sem o mouse esfria mais devagar = saída tranquila
  hc.fillRect(0, 0, B.heat.width, B.heat.height);
  if (B.hover) {
    const x = B.mx / HS, y = B.my / HS, rad = fs * .55 / HS;
    const gr = hc.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(255,255,255,${Math.min(1, dt * 3.2)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    hc.globalCompositeOperation = 'lighter'; hc.fillStyle = gr; hc.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    B.lastHot = t;
  }
  hc.globalCompositeOperation = 'source-over';
  // 2) shader
  T.c.width = B.cv.width; T.c.height = B.cv.height;
  gl.viewport(0, 0, T.c.width, T.c.height);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.tText);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, B.src);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.tHeat);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, B.heat);
  gl.uniform1f(T.uT, t); gl.uniform2f(T.uSize, W, H);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 6);
  const ctx = B.ctx, dpr = B.cv.width / W;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, B.cv.width, B.cv.height);
  ctx.drawImage(T.c, 0, 0);
  // 3) fagulhas perto do mouse, só de cima das letras
  if (B.hover && Math.random() < .45) {
    const A = B.alpha;
    for (let n = 0; n < 6; n++) {
      const x = B.mx + (Math.random() - .5) * fs * .9, y = B.my + (Math.random() - .5) * fs * .9;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (A.d[(((y / HS) | 0) * A.w + ((x / HS) | 0)) * 4 + 3] > 120) {
        B.sparks.push({ x, y, vx: (Math.random() - .5) * 30, vy: -30 - Math.random() * 60, life: 0, max: .4 + Math.random() * .6 }); break;
      }
    }
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  B.sparks = B.sparks.filter((s) => (s.life += dt) < s.max);
  for (const s of B.sparks) {
    s.vy -= 50 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const f = 1 - s.life / s.max;
    ctx.strokeStyle = `rgba(255,${120 + f * 110},${40 + f * 80},${f})`; ctx.lineWidth = 1 + f * 1.4;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .05, s.y - s.vy * .05); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  // esfriou tudo (uns segundos depois de tirar o mouse): volta o texto normal
  if (!B.hover && t - B.lastHot > 6 && !B.sparks.length) {
    B.cv.style.display = 'none'; B.el.style.color = '';
    hc.clearRect(0, 0, B.heat.width, B.heat.height);
  }
}
let lastBT = performance.now();
function stepBurnText(now, cobrindo) { // chamado pelo loop principal
  const dt = Math.min(.05, (now - lastBT) / 1000); lastBT = now;
  if (!TG) return;
  for (const B of burns.values()) {
    if (B.cv.style.display === 'none' || !B.alpha) continue;
    if (cobrindo && !view.contains(B.el)) continue; // atrás da tela cheia ninguém vê; só o título dela queima
    renderBurnText(B, dt, now / 1000);
  }
}
// liga em todos os textos com a classe .burn (os das redes são criados depois, então usa delegação)
document.addEventListener('pointerover', (e) => {
  const el = e.target.closest?.('.burn'); if (el && !el.contains(e.relatedTarget)) { startBurn(el); moveBurn(el, e); }
});
document.addEventListener('pointermove', (e) => {
  const el = e.target.closest?.('.burn'); if (el) moveBurn(el, e);
});
document.addEventListener('pointerout', (e) => {
  const el = e.target.closest?.('.burn'); if (el && !el.contains(e.relatedTarget)) { const B = burns.get(el); if (B) B.hover = false; }
});

/* Quando a fonte Rubik terminar de carregar, refaz o "molde" das letras que já foram preparadas
   (se alguém passou o mouse antes dela chegar, o fogo estaria com o formato da fonte reserva). */
document.fonts?.ready.then(() => { for (const B of burns.values()) B.key = ''; });
