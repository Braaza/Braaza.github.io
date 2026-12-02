/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   JANELAS (js/janelas.js)
   Conteúdo de cada janela, ruído da queima, criação das janelas (frente e fundo),
   shader WebGL da queima e o desenho de cada quadro.
   ============================================================================ */
/* =========== CONTEÚDO DE CADA JANELA ===========
   Cada janela é um <canvas> 1600x900. O conteúdo (vídeo, print ou fundo de exemplo)
   é desenhado nele, e o efeito de queimar é aplicado por cima. */
const CW = 1600, CH = 900;

// Fundo de exemplo desenhado num canvas (o mesmo vira imagem na tela cheia)
function fakeArt(h) {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH;
  const g = c.getContext('2d');
  const lin = g.createLinearGradient(0, 0, CW, CH);
  lin.addColorStop(0, `hsl(${h} 40% 10%)`); lin.addColorStop(1, '#0c0c0e');
  g.fillStyle = lin; g.fillRect(0, 0, CW, CH);
  const blob = (x, y, r, col) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col); rg.addColorStop(1, 'transparent');
    g.fillStyle = rg; g.fillRect(0, 0, CW, CH);
  };
  blob(CW * .28, CH * .72, CW * .45, `hsl(${h} 85% 50% / .85)`);
  blob(CW * .78, CH * .26, CW * .4, `hsl(${h + 20} 90% 60% / .5)`);
  g.fillStyle = '#ffffff08';
  for (let x = 0; x < CW; x += 54) g.fillRect(x, 0, 2, CH);
  for (let y = 0; y < CH; y += 54) g.fillRect(0, y, CW, 2);
  return c;
}

// Desenha a fonte cobrindo o canvas sem esticar (igual object-fit: cover)
function drawCover(ctx, src, sw, sh) {
  if (!sw || !sh) return;
  const k = Math.max(CW / sw, CH / sh), w = sw * k, h = sh * k;
  ctx.drawImage(src, (CW - w) / 2, (CH - h) / 2, w, h);
}

/* =========== RUÍDO PRA QUEIMA ===========
   Um mapa 448x252 com valores de 0 a 1. Onde o valor é menor que o "limite",
   o papel já queimou. O limite sobe com o tempo, então o buraco cresce
   seguindo o desenho do ruído. Misturo com a distância de um canto,
   pra queima começar por uma ponta, igual papel de verdade. */
const NW = 448, NH = 252;
function hash(ix, iy, s) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function burnField(seed) {
  const f = new Float32Array(NW * NH);
  const cx = seed % 2 ? NW * 1.05 : -NW * .05, cy = NH * (0.7 + (seed % 3) * .15); // canto onde começa
  let min = 9, max = -9;
  for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) {
    let n = 0, amp = .5, fr = 1 / 62;
    for (let o = 0; o < 5; o++) { n += vnoise(x * fr, y * fr, seed * 7 + o) * amp; amp *= .5; fr *= 2.1; }
    const dist = Math.hypot(x - cx, (y - cy) * 1.6) / NW;
    // "ilhas": ruído fino com picos raros. Onde tem pico, o papel resiste mais e sobra
    // um pedacinho queimando sozinho depois que a frente do fogo passou, até apagar.
    let hf = 0, a2 = .5, f2 = 1 / 7;
    for (let o = 0; o < 3; o++) { hf += vnoise(x * f2, y * f2, seed * 13 + 40 + o) * a2; a2 *= .5; f2 *= 2.3; }
    const island = smooth(.5, .8, hf);
    const val = n * .45 + dist * .6 + island * .2 + hf * .06;
    f[y * NW + x] = val; if (val < min) min = val; if (val > max) max = val;
  }
  for (let k = 0; k < f.length; k++) f[k] = (f[k] - min) / (max - min);
  return f;
}
/* Borda constante: distância até a beirada mais ruído. Dois ruídos diferentes (A e B)
   misturados devagar com o tempo fazem a linha de brasa "andar" sem piscar. */
function edgeFields(seed) {
  const A = new Float32Array(NW * NH), B = new Float32Array(NW * NH);
  for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) {
    const d = Math.min(x, NW - 1 - x, y, NH - 1 - y) / NW;
    let a = 0, b = 0, amp = .5, fr = 1 / 36;
    for (let o = 0; o < 3; o++) {
      a += vnoise(x * fr, y * fr, seed * 31 + o) * amp;
      b += vnoise(x * fr + 50, y * fr + 50, seed * 53 + o) * amp;
      amp *= .5; fr *= 2.2;
    }
    let h = 0, a2 = .5, f2 = 1 / 6;
    for (let o = 0; o < 3; o++) { h += vnoise(x * f2, y * f2, seed * 17 + 9 + o) * a2; a2 *= .5; f2 *= 2.3; }
    const isl = smooth(.55, .85, h) * .018;   // pedacinhos soltos perto da beirada
    A[y * NW + x] = d + (a - .45) * .095 + isl;
    B[y * NW + x] = d + (b - .45) * .095 + isl;
  }
  return [A, B];
}
function borderDist() { // distância de cada ponto até a beirada do quadro
  const D = new Float32Array(NW * NH);
  for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) D[y * NW + x] = Math.min(x, NW - 1 - x, y, NH - 1 - y) / NW;
  return D;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* =========== CRIA AS JANELAS ===========
   Duas camadas:
   - FUNDO: cartões espalhados meio aleatórios pela tela, parados no lugar, desfocados.
   - FRENTE: uma janela por trabalho, todas no mesmo lugar; só a ativa aparece. */
const stage = document.getElementById('stage');
const vids = document.getElementById('vids');

// Sorteio com semente (igual Random.new(seed) no Luau). A semente muda a cada visita,
// então os cartões do fundo ficam num lugar diferente toda vez que a página abre.
let seed = (Date.now() % 2147483646) + 1;
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const between = (a, b) => a + (b - a) * rand();

// Pontos de partida em volta da janela da frente; cada um ganha um desvio sorteado
const ANCHORS = [[-5, 4], [22, -7], [68, -5], [88, 28], [-9, 46], [14, 76], [47, 85], [79, 72]];
const backCards = ANCHORS.map(([ax, ay], k) => {
  const s = between(.18, .38);                // tamanho: menor = mais longe (bem mais distantes que antes)
  const depth = (.38 - s) / .2;               // 0 = perto, 1 = longe
  return {
    work: k % WORKS.length,
    x: ax + between(-9, 9), y: ay + between(-9, 9), s,
    rz: between(-12, 12), ry: between(4, 22),
    blur: (6 + depth * 9).toFixed(1), o: (.42 - depth * .2).toFixed(2), z: Math.round((1 - depth) * 4) + 1,
    dur: between(7, 12).toFixed(2), delay: between(0, 8).toFixed(2),
    fd: between(.9, 2.2).toFixed(2),          // atraso pra reaparecer (cada cartão o seu)
  };
});

stage.innerHTML =
  backCards.map((c) => `
  <div class="slot card" style="--x:${c.x.toFixed(1)}vw;--y:${c.y.toFixed(1)}vh;--s:${c.s.toFixed(2)};--rz:${c.rz.toFixed(1)}deg;--ry:${c.ry.toFixed(1)}deg;--o:${c.o};--z:${c.z};--blur:${c.blur}px;--fd:${c.fd}s">
    <div class="bob" style="--dur:${c.dur}s;--delay:-${c.delay}s"><div class="win"><div class="screen"></div></div></div>
  </div>`).join('') +
  WORKS.map((w, i) => `
  <div class="slot front s0 off">
    <div class="bob" style="--dur:7s;--delay:0s"><div class="tilt">
      <div class="win">
        <div class="screen"><canvas class="gl" width="${CW}" height="${CH}"></canvas><canvas class="fx" width="${CW}" height="${CH}"></canvas>
          <i class="pc" style="left:0;top:0"></i><i class="pc" style="left:100%;top:0"></i><i class="pc" style="left:100%;top:100%"></i><i class="pc" style="left:0;top:100%"></i>
          <div class="cap"><strong class="burn"></strong><span></span></div>
        </div>
      </div>
    </div></div>
  </div>`).join('');
const backEls = [...stage.querySelectorAll('.card')];
const slots = [...stage.querySelectorAll('.front')];

/* =========== SHADER DA QUEIMA ===========
   Roda na placa de vídeo, uma vez por pixel: por isso a borda fica lisa em qualquer tamanho.
   uField guarda os mapas de ruído (calculados uma vez no JS):
     r = ruído da queima da troca · g, b = dois ruídos da borda · a = distância até a beirada
   A placa de vídeo interpola esses mapas suavemente e o "limite" é testado em cada pixel. */
const VERT = `#version 300 es
in vec2 p; out vec2 vUv;
void main(){ vUv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uField;
uniform float uP, uEdge, uWa, uT, uSeed, uEG;
uniform vec2 uScale, uOff;
uniform mat3 uH; // leva o ponto da janela (inclinada) pro ponto da tela: a imagem fica "reta", sem a perspectiva
// ruído simples (pra decidir quais trechos da borda estão em brasa e quais só chamuscados)
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
void main(){
  vec4 F = texture(uField, vUv);
  float th = -0.08 + uP * 1.3;                                // o limite da queima da troca (passa do fim pra apagar as ilhas)
  float vBurn = uP > 0.001 ? F.r - th : 9.0;
  float vEdge = uEdge > 0.5 ? min(F.g * uWa + F.b * (1. - uWa) - .03, F.a - .022) * 2.6 : 9.0;
  bool isEdge = vEdge < vBurn;
  float v = isEdge ? vEdge : vBurn;                           // distância até a frente do fogo
  // Detalhe fino calculado aqui mesmo, por pixel (o mapa vem de uma textura menor e, ampliado,
  // deixava a borda "mole"). Dois ruídos bem pequenos deixam o recorte serrilhado e nítido.
  vec2 dq = vUv * vec2(16., 9.);
  v += (vn(dq * 14. + uSeed) - .5) * .014 + (vn(dq * 38. + uSeed * 3.) - .5) * .006;
  vec3 hq = uH * vec3(vUv, 1.);
  vec3 c = texture(uTex, (hq.xy / hq.z) * uScale + uOff).rgb;
  float aa = max(fwidth(v) * .75, 1e-4);                      // largura de 1 pixel na tela: borda sempre nítida
  float keep = smoothstep(-aa, aa, v);                        // 0 = queimou, 1 = papel inteiro
  c *= 1. - (1. - smoothstep(0., .045, v)) * .92;             // faixa chamuscada (mais estreita)
  float flick = .82 + .18 * sin(uT * 7. + F.r * 90. + F.g * 60.); // brasa cintilando
  float heat = (1. - smoothstep(-.003, .022, v)) * flick;
  float glow = smoothstep(-.009, -.0005, v) * (1. - smoothstep(.002, .022, v)) * flick;
  vec3 gc = vec3(1., (60. + heat * 180.) / 255., (10. + heat * heat * 120.) / 255.);
  float ga = min(1., glow * (.55 + heat * .8)) * smoothstep(.0, .012, F.a); // faixa mais fina, então um pouco mais forte
  // Na borda constante, só alguns trechos ficam em brasa; o resto é papel chamuscado e apagado.
  // Os trechos acesos andam bem devagar pela borda.
  vec2 q = vUv * vec2(9., 5.) + uSeed + vec2(uT * .035, -uT * .025);
  float seg = vn(q) * .65 + vn(q * 2.4 + 7.) * .35;
  float lit = isEdge ? smoothstep(.5, .72, seg) * uEG : 1.;    // 0 = trecho apagado: nenhum brilho (uEG = brilho da borda acendendo)
  ga *= lit;
  // brilho suave pra fora, estreito, e some antes da beirada do quadro (nunca mostra o retângulo)
  float halo = smoothstep(-.016, 0., v) * (1. - keep) * .3 * smoothstep(.0, .02, F.a) * lit;
  vec3 rgb = c * keep + gc * ga + vec3(1., .42, .1) * halo;
  o = vec4(rgb, clamp(keep + ga + halo, 0., 1.));
}`;

function setupGL(canvas) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = (unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const texContent = tex(0), texField = tex(1);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTex'), 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'uField'), 1);
  const u = (n) => gl.getUniformLocation(prog, n);
  gl.viewport(0, 0, CW, CH);
  return { gl, texContent, texField, uP: u('uP'), uEdge: u('uEdge'), uWa: u('uWa'), uT: u('uT'), uSeed: u('uSeed'), uEG: u('uEG'), uScale: u('uScale'), uOff: u('uOff'), uH: u('uH') };
}

// Estado de cada janela (igual uma tabela por instância no Luau)
const wins = WORKS.map((w, i) => {
  const el = slots[i];
  const W = {
    el, cap: el.querySelector('.cap'), glc: el.querySelector('canvas.gl'), fx: el.querySelector('canvas.fx').getContext('2d'),
    seed: i, field: null, edge: null, dist: null, G: null,
    p: 0, eg: 1, egFrom: 0, anim: null, sparks: [], dirty: true, texDirty: true, src: null, sw: 0, sh: 0, fakeURL: '',
  };
  if (w.video) {
    const v = document.createElement('video');
    Object.assign(v, { src: w.video, muted: true, loop: !w.rotating, playsInline: true, preload: 'auto' });
    // numa rotação, o vídeo toca uma vez e, quando termina, passa pra próxima mídia
    if (w.rotating) v.addEventListener('ended', () => { if (rot && rot.list[rot.i] === i) showRot(rot.i + 1); });
    vids.appendChild(v);
    v.addEventListener('loadeddata', () => { W.sw = v.videoWidth; W.sh = v.videoHeight; W.dirty = W.texDirty = true; prewarm(W); });
    W.src = v; W.video = v;
  } else if (w.img) {
    const im = new Image();
    im.onload = () => { W.sw = im.naturalWidth; W.sh = im.naturalHeight; W.dirty = W.texDirty = true; prewarm(W); };
    im.src = w.img; W.src = im;
  } else {
    const c = fakeArt(w.hue);
    W.src = c; W.sw = CW; W.sh = CH; W.fakeURL = c.toDataURL('image/jpeg', .9);
  }
  return W;
});

// Conteúdo dos cartões do fundo (imagem parada; vídeo mostra o primeiro quadro)
backEls.forEach((el, k) => {
  const w = WORKS[backCards[k].work], scr = el.querySelector('.screen');
  if (w.video && !w.poster) scr.innerHTML = `<video src="${w.video}" muted playsinline preload="metadata"></video>`;
  else scr.style.backgroundImage = `url("${w.poster || w.img || wins[backCards[k].work].fakeURL}")`;
});

/* =========== DESENHO + QUEIMA =========== */
let DIST = null, SHARED_EDGE = null;
// Parte de CPU: os mapas de ruído (calcula uma vez só e guarda)
function ensureFields(W) {
  if (W.field) return;
  W.field = burnField(W.seed + 3);
  W.edge = SHARED_EDGE || (SHARED_EDGE = edgeFields(11)); // a mesma borda em todas: na troca elas coincidem
  W.dist = DIST || (DIST = borderDist());
  W.fdata = new Float32Array(NW * NH * 4);
  for (let k = 0; k < NW * NH; k++) {
    W.fdata[k * 4] = W.field[k]; W.fdata[k * 4 + 1] = W.edge[0][k]; W.fdata[k * 4 + 2] = W.edge[1][k]; W.fdata[k * 4 + 3] = W.dist[k];
  }
}

/* Parte de GPU: o "contexto WebGL" de cada janela.
   Navegadores limitam quantos contextos WebGL uma página pode ter ao mesmo tempo (no celular,
   principalmente dentro de apps como o Discord, o limite é baixo). Passando do limite, o navegador
   derruba um deles e mostra aquela carinha triste no lugar. Então: só fica com contexto quem foi
   usado por último (no máximo GL_MAX), e o resto é devolvido. Se o navegador derrubar mesmo assim,
   a janela troca o canvas por um novo e cria outro contexto na próxima vez que aparecer. */
const GL_MAX = matchMedia('(pointer: coarse)').matches ? 3 : 8;
function freshCanvas(W) {
  const c = W.glc.cloneNode(false);
  W.glc.replaceWith(c); W.glc = c;
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (W.glc === c) { W.G = null; W.dirty = true; freshCanvas(W); } });
}
function releaseGL(W) {
  if (!W.G) return;
  try { W.G.gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) {}
  W.G = null;
  freshCanvas(W);
}
function ensureGL(W) {
  W.lastUsed = performance.now();
  if (W.G) return;
  ensureFields(W);
  if (!W.glWatch) { W.glWatch = true; freshCanvas(W); }
  // abre espaço: devolve o contexto das janelas que não aparecem há mais tempo
  const live = wins.filter((o) => o.G && o !== W && !o.el.classList.contains('leaving') && wins.indexOf(o) !== active)
    .sort((a, b) => a.lastUsed - b.lastUsed);
  while (live.length && wins.filter((o) => o.G).length >= GL_MAX) releaseGL(live.shift());
  W.G = setupGL(W.glc);
  if (W.G) {
    const { gl } = W.G;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, W.G.texField);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, NW, NH, 0, gl.RGBA, gl.FLOAT, W.fdata);
  }
  W.texDirty = true;
}

// Mesmo cálculo do shader, só que em alguns pontos sorteados: decide de onde saem as fagulhas
function spawnSparks(W, edgeOn, wa) {
  const burning = W.p > 0.001, th = -0.08 + W.p * 1.3, [EA, EB] = W.edge;
  const tries = burning ? 160 : Math.round(40 * W.eg);
  for (let n = 0; n < tries; n++) {
    const k = (Math.random() * NW * NH) | 0;
    const vBurn = burning ? W.field[k] - th : 9;
    const vEdge = edgeOn ? Math.min(EA[k] * wa + EB[k] * (1 - wa) - .03, W.dist[k] - .022) * 2.6 : 9;
    const v = Math.min(vBurn, vEdge);
    if (v > -.004 && v < .012 && Math.random() < (vBurn < vEdge ? .35 : .04)) {
      W.sparks.push({ x: ((k % NW) + Math.random()) / NW * CW, y: (((k / NW) | 0) + Math.random()) / NH * CH,
        vx: (Math.random() - .5) * 60, vy: -60 - Math.random() * 110, life: 0, max: .5 + Math.random() * .9 });
    }
  }
}

/* Os 4 cantos da janela na tela (marcadores .pc, já com a inclinação 3D aplicada).
   Com eles calculo uma "homografia": a conta que leva o quadrado da janela pro
   trapézio que aparece na tela. O shader usa ela pra pegar a imagem pela posição
   na TELA, então a imagem não deforma — só a moldura fica em perspectiva. */
const ID3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
const FLAT_PAD = 1.07; // folga: a imagem é um pouco maior que a janela, pra nunca faltar nas pontas
function flatMap(W) {
  W.pcs = W.pcs || [...W.el.querySelectorAll('.pc')];
  const P = W.pcs.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top]; });
  // Tamanho FIXO de referência (a janela "reta", sem inclinação), com uma folga pra cobrir
  // o lado que cresce com a perspectiva. Assim a imagem não dá zoom quando a janela inclina:
  // ela só acompanha o centro da janela.
  // (a caixa do .slot na tela já tem a perspectiva da posição fixa, mas não o balanço nem a inclinação do mouse)
  const sr = W.el.getBoundingClientRect();
  const bw = sr.width * FLAT_PAD, bh = sr.height * FLAT_PAD;
  if (!(bw > 2 && bh > 2)) return { H: ID3, bw: CW, bh: CH };
  const cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, cy = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
  const mx = cx - bw / 2, my = cy - bh / 2;
  const [x0, x1, x2, x3] = P.map((p) => (p[0] - mx) / bw), [y0, y1, y2, y3] = P.map((p) => (p[1] - my) / bh);
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return { H: new Float32Array([a, d, g, b, e, h, x0, y0, 1]), bw, bh }; // colunas (formato do WebGL)
}

// Manda a imagem (ou o quadro atual do vídeo) pra placa de vídeo
function uploadTex(W) {
  const G = W.G;
  if (!G || !W.sw) return;
  const { gl } = G;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.texContent);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, W.src);
  if (W.video) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); // vídeo muda todo quadro: sem mipmap (seria pesado)
  else {
    // mipmaps = versões menores prontas da imagem: reduzida na janela, fica lisa (sem serrilhado nas linhas finas)
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  W.texDirty = false;
}

/* "Aquecimento": prepara cada janela (mapas de ruído + WebGL + imagem na placa de vídeo)
   enquanto o navegador está à toa, uma por vez. Sem isso, a PRIMEIRA vez que cada janela
   aparecia, esse trabalho todo acontecia no meio do scroll e dava uma travadinha. */
// (o timeout garante que acontece mesmo se o navegador nunca ficar 100% à toa)
let warmQ = Promise.resolve();
const idle = (f) => { warmQ = warmQ.then(() => new Promise((ok) => {
  const run = () => { f(); ok(); };
  window.requestIdleCallback ? requestIdleCallback(run, { timeout: 1500 }) : setTimeout(run, 80);
})); };
function prewarm(W) {
  idle(() => {
    ensureFields(W);                                   // a conta pesada de CPU fica pronta
    // no PC também já cria o WebGL e manda a imagem (no celular só na hora, pra não passar do limite)
    if (GL_MAX > 3 && wins.filter((o) => o.G).length < GL_MAX - 1) { ensureGL(W); if (W.texDirty && W.sw) uploadTex(W); }
  });
}

function render(W, dt, edgeOn, t) {
  ensureGL(W);
  const wa = .5 + .5 * Math.sin(t * .5);
  const G = W.G;
  if (G) {
    const { gl } = G;
    if (W.texDirty || (W.video && !W.video.paused)) uploadTex(W);
    // Imagem sem perspectiva: a janela continua inclinada (borda e fogo), mas a imagem é
    // desenhada "de frente" pra tela, como se a janela fosse um recorte olhando pra ela.
    const fl = flatMap(W);
    gl.uniformMatrix3fv(G.uH, false, fl.H);
    // "cover": quanto da imagem aparece, sem esticar (no tamanho que a janela ocupa na tela)
    const k = Math.max(fl.bw / (W.sw || CW), fl.bh / (W.sh || CH));
    const w = (W.sw || CW) * k, h = (W.sh || CH) * k;
    gl.uniform2f(G.uScale, fl.bw / w, fl.bh / h);
    gl.uniform2f(G.uOff, (w - fl.bw) / 2 / w, (h - fl.bh) / 2 / h);
    gl.uniform1f(G.uP, W.p);
    gl.uniform1f(G.uEdge, edgeOn ? 1 : 0);
    gl.uniform1f(G.uWa, wa);
    gl.uniform1f(G.uT, t);
    gl.uniform1f(G.uSeed, 7.0);
    gl.uniform1f(G.uEG, W.eg);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  // fagulhas num canvas 2D por cima
  const ctx = W.fx;
  ctx.clearRect(0, 0, CW, CH);
  if (!G) drawCover(ctx, W.src, W.sw, W.sh);  // sem WebGL2: mostra só a imagem
  if (G && (edgeOn || W.p > 0.001)) spawnSparks(W, edgeOn, wa);
  if (W.sparks.length) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    W.sparks = W.sparks.filter((s) => (s.life += dt) < s.max);
    for (const s of W.sparks) {
      s.vy -= 70 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      const f = 1 - s.life / s.max;
      ctx.strokeStyle = `rgba(255,${120 + f * 110},${40 + f * 80},${f})`;
      ctx.lineWidth = 2 + f * 2.5;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .05, s.y - s.vy * .05); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  W.cap.style.opacity = W.p > 0.001 ? Math.pow(1 - W.p, 3) : '';
}

const ease = (t) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
function animBurn(i, from, to, dur, delay, done) {
  const W = wins[i];
  W.p = from; W.dirty = true;
  W.anim = { from, to, dur, start: performance.now() + (delay || 0), done };
}

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Um passo das janelas (chamado pelo loop principal em principal.js).
   'desenhar' = false quando a tela cheia cobre tudo: as animações continuam andando
   (pra nada "pular" quando voltar), mas não gasta a placa de vídeo desenhando. */
let lastFrame = performance.now();
function stepWindows(now, desenhar) {
  const dt = Math.min(.05, (now - lastFrame) / 1000); lastFrame = now;
  wins.forEach((W, i) => {
    const a = W.anim;
    if (a && now >= a.start) {
      const t = Math.min(1, (now - a.start) / a.dur);
      W.p = a.from + (a.to - a.from) * ease(t);
      W.dirty = true;
      if (t >= 1) { W.anim = null; if (a.done) a.done(); }
    }
    if (W.eg < 1 && now > W.egFrom) { W.eg = Math.min(1, W.eg + dt / 1.1); W.dirty = true; }
    if (!desenhar || slots[i].classList.contains('off')) return;
    // só a janela da frente (e a que está queimando na troca) tem fogo na borda
    const edgeOn = i === active || slots[i].classList.contains('leaving');
    if (edgeOn) W.dirty = true;
    if (W.dirty || W.sparks.length) { render(W, dt, edgeOn, now / 1000); W.dirty = false; }
  });
}

// aquece todas as janelas logo depois de carregar (as que têm imagem/vídeo aquecem de novo quando ele chega)
wins.forEach((W) => prewarm(W));

/* Centraliza o conjunto (texto + janela da frente) na tela, mantendo a distância entre eles:
   mede onde o texto começa e onde a janela termina (sem inclinação), e empurra os dois
   juntos pela metade da diferença das sobras. No celular (um em cima do outro) não precisa. */
function centerLayout() {
  const root = document.documentElement;
  root.style.setProperty('--cx', '0px');
  if (innerWidth <= 720) return;
  const L = document.querySelector('.hero').getBoundingClientRect().left;
  const R = slots[0].getBoundingClientRect().right;   // a "caixa" da janela sem o balanço/inclinação do mouse
  root.style.setProperty('--cx', (((innerWidth - R) - L) / 2).toFixed(1) + 'px');
}
centerLayout();
addEventListener('resize', centerLayout);
