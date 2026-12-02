/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   TELA CHEIA + INCLINAÇÃO 3D + ÍCONE QUE SEGUE O MOUSE (js/telacheia.js)
   Abrir/fechar a janela ampliada, zoom e arrastar (mouse, dedo, pinça), a interface que some
   durante os gestos, a inclinação das janelas com o mouse e o ícone que segue o cursor.
   ============================================================================ */
/* =========== TELA CHEIA (com zoom e pan) =========== */
const view = document.getElementById('view');
const viewImg = document.getElementById('viewImg');
const pz = document.getElementById('pz');
const viewName = document.getElementById('viewName');
const viewTag = document.getElementById('viewTag');
const backBtn = document.getElementById('back');
let z = 1, tx = 0, ty = 0; // (isOpen fica em estado.js)

/* A tela cheia é preta e cobre tudo. Depois que ela terminou de aparecer (.35s),
   o que está atrás não precisa ser desenhado: principal.js pausa o desenho e o CSS
   esconde essas camadas (classe .cobrindo). Ao fechar, volta na hora. */
let openedAt = 0;
const telaCobrindo = () => isOpen && performance.now() - openedAt > 400;

function box() {
  const bw = Math.max(innerWidth, innerHeight * 16 / 9), bh = bw * 9 / 16;
  return { bw, bh, bx: (innerWidth - bw) / 2, by: (innerHeight - bh) / 2 };
}
function rectTransform(i) {
  const r = slots[i].querySelector('.screen').getBoundingClientRect();
  const { bw, bh, bx, by } = box();
  const k = r.width / bw;
  return `translate(${r.left - bx}px, ${r.top + (r.height - bh * k) / 2 - by}px) scale(${k})`;
}
// A imagem nunca deixa aparecer a borda dela: zoom mínimo 1 e o pan para nas margens
function applyPZ(animate) {
  const { bw, bh, bx, by } = box();
  const W = bw * z, H = bh * z;
  tx = Math.min(-bx, Math.max(innerWidth - bx - W, tx));
  ty = Math.min(-by, Math.max(innerHeight - by - H, ty));
  pz.classList.toggle('anim', !!animate);
  pz.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
}
function resetPZ(animate) { z = 1; tx = 0; ty = 0; applyPZ(animate); }
function zoomAt(f, px, py, animate) {
  const { bx, by } = box();
  const z2 = Math.min(4, Math.max(1, z * f));
  const u = (px - bx - tx) / z, v = (py - by - ty) / z;
  tx = px - bx - u * z2; ty = py - by - v * z2; z = z2;
  applyPZ(animate);
}

function openView(i) {
  const w = WORKS[i];
  pz.setAttribute('style', w.video || w.img ? '' : `background-image:url(${wins[i].fakeURL})`);
  pz.innerHTML = w.video ? `<video src="${w.video}" ${w.poster ? `poster="${w.poster}"` : ''} muted loop playsinline autoplay></video>` : w.img ? `<img src="${w.img}" alt="" draggable="false">` : '';
  viewName.textContent = w.title[lang]; viewName.dataset.text = viewName.textContent; // título da tela cheia também queima
  viewTag.textContent = w.tag[lang];
  resetPZ(false);
  viewImg.style.transition = 'none';
  viewImg.style.transform = rectTransform(i);
  view.classList.add('open');
  document.documentElement.style.overflow = 'hidden';
  viewImg.getBoundingClientRect();
  viewImg.style.transition = '';
  viewImg.style.transform = 'none';
  isOpen = true;
  openedAt = performance.now();
  backBtn.focus({ focusVisible: false }); // foco pro teclado (Esc/Enter), sem desenhar contorno
}
function closeView() {
  if (!isOpen) return;
  isOpen = false;
  document.documentElement.classList.remove('cobrindo'); // o fundo volta a aparecer na hora
  clearTimeout(uiTimer); view.classList.remove('busy');
  resetPZ(true);
  viewImg.style.transform = rectTransform(active);
  view.classList.remove('open');
  document.documentElement.style.overflow = '';
}

// clicar em qualquer janela da frente (mesmo a que está queimando na troca) abre a que está ativa
// clique na janela da frente: studio abre o link do studio/jogo; o resto abre a tela cheia
function openLink(url) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
slots.forEach((el) => el.querySelector('.win').addEventListener('click', () => {
  if (active < 0) return;
  const w = WORKS[active];
  if (w.studio) { if (w.link) openLink(w.link); return; }
  openView(active);
}));
backBtn.addEventListener('click', closeView);


/* Inclinação 3D com o mouse.
   - O alvo vem da posição do mouse dentro da caixa da janela (-0.5 a 0.5).
   - A caixa usada é a do "slot", que não muda quando a janela inclina:
     assim o mouse não entra e sai sozinho perto da borda (era isso que tremia).
   - A cada frame o ângulo anda 4,5% em direção ao alvo (igual um Lerp no RenderStepped). */
const tiltTgt = { x: 0, y: 0 }, tiltCur = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || active < 0 || isOpen) return;
  const r = slots[active].getBoundingClientRect();
  const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
  // quanto o mouse está pra fora da janela (0 = dentro). Até 25% pra fora a força vai caindo suave,
  // então ao se aproximar a janela já começa a inclinar de leve, sem tranco.
  const out = Math.max(Math.abs(px) - .5, Math.abs(py) - .5, 0);
  const f = 1 - smooth(0, .25, out);
  tiltTgt.x = Math.max(-.5, Math.min(.5, px)) * f;
  tiltTgt.y = Math.max(-.5, Math.min(.5, py)) * f;
});
document.addEventListener('pointerleave', () => { tiltTgt.x = 0; tiltTgt.y = 0; });

/* Celular: no lugar do mouse, a inclinação do próprio aparelho (giroscópio).
   - gamma = inclinar pros lados · beta = inclinar pra frente/trás (em graus).
   - Conta a partir de uma "posição neutra" (como você está segurando). Essa posição neutra
     acompanha bem devagar o jeito que você segura, então mudar de postura não deixa a janela torta.
   - ±20° de inclinação = o mesmo que o mouse na beirada da janela no PC.
   - iPhone exige permissão: ela é pedida no primeiro toque na tela (regra do iOS). */
if (matchMedia('(pointer: coarse)').matches && 'DeviceOrientationEvent' in window) {
  const RANGE = 40, DRIFT = .004;  // 40° de ponta a ponta · velocidade com que o "neutro" acompanha
  let base = null;
  const onTilt = (e) => {
    if (e.beta == null || e.gamma == null) return;
    // celular deitado (paisagem): troca os eixos
    const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    let sx = e.gamma, sy = e.beta;
    if (ang === 90) { sx = e.beta; sy = -e.gamma; } else if (ang === -90 || ang === 270) { sx = -e.beta; sy = e.gamma; }
    if (!base) base = { x: sx, y: sy };
    base.x += (sx - base.x) * DRIFT; base.y += (sy - base.y) * DRIFT;
    if (active < 0 || isOpen) { tiltTgt.x = 0; tiltTgt.y = 0; return; }
    // inclinou pra direita = lado direito afunda (igual o mouse do lado direito no PC)
    tiltTgt.x = Math.max(-.5, Math.min(.5, (sx - base.x) / RANGE));
    tiltTgt.y = Math.max(-.5, Math.min(.5, -(sy - base.y) / RANGE));
  };
  // Já escuta direto (Android manda os dados sem pedir). No iPhone os dados só chegam depois
  // da permissão, que só pode ser pedida num toque: então no primeiro toque pede (se existir).
  addEventListener('deviceorientation', onTilt);
  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    const ask = () => {
      removeEventListener('touchend', ask);
      DeviceOrientationEvent.requestPermission().catch(() => {});
    };
    addEventListener('touchend', ask);
  }
}
function updateTilt() {
  tiltCur.x += (tiltTgt.x - tiltCur.x) * .045;
  tiltCur.y += (tiltTgt.y - tiltCur.y) * .045;
  // o lado onde está o mouse afunda. A mesma inclinação vale pra janela que entra e pra que
  // está queimando, assim a nova assume exatamente a posição da anterior (sem tranco).
  const tf = `perspective(1000px) rotateX(${(tiltCur.y * 18).toFixed(2)}deg) rotateY(${(tiltCur.x * 24).toFixed(2)}deg)`;
  const cf = `translate(${(tiltCur.x * -8).toFixed(1)}px, ${(tiltCur.y * -5).toFixed(1)}px)`; // parallax da legenda (leve, pra nunca sair da janela)
  for (const el of slots) {
    const on = !el.classList.contains('off');
    el.querySelector('.tilt').style.transform = on ? tf : '';
    el.querySelector('.cap').style.transform = on ? cf : '';
  }
}

/* Interface some durante o gesto (arrastar, pinça, scroll/teclas de zoom) e volta sozinha
   quando para. É um "debounce": cada movimento reinicia o timer, igual cancelar e recriar
   um task.delay no Luau. Enquanto ainda tem dedo/botão apertado, não volta. */
let uiTimer;
function gestureUI() {
  view.classList.add('busy');
  clearTimeout(uiTimer);
  uiTimer = setTimeout(() => { if (!pts.size) view.classList.remove('busy'); }, 700);
}
function showUISoon() {
  clearTimeout(uiTimer);
  uiTimer = setTimeout(() => view.classList.remove('busy'), 500);
}

let drag = null, pinch = null;
const pts = new Map(); // dedos/ponteiros apertados agora: id -> posição
const mid = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
// Arrastar: botão esquerdo OU botão do meio (rodinha pressionada) OU um dedo.
// Dois dedos = pinça: afastar/aproximar dá zoom, e mover os dois junto arrasta.
// preventDefault impede o navegador de "pegar a imagem como arquivo" e de abrir a rolagem automática do botão do meio.
pz.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
  e.preventDefault();
  pz.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) { drag = null; pinch = mid(); }                      // começou a pinça
  else if (pts.size === 1) { drag = { x: e.clientX, y: e.clientY, tx, ty }; view.classList.add('dragging'); }
});
pz.addEventListener('pointermove', (e) => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size >= 2) {
    const m = mid();
    tx += m.x - pinch.x; ty += m.y - pinch.y;                               // mover os dois dedos = arrastar
    zoomAt(m.d / (pinch.d || 1), m.x, m.y, false);                          // abrir/fechar = zoom no meio dos dedos
    pinch = m;
    gestureUI();
  } else if (drag) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 3) gestureUI(); // só esconde se arrastou de verdade (clique simples não)
    tx = drag.tx + e.clientX - drag.x; ty = drag.ty + e.clientY - drag.y;
    applyPZ(false);
  }
});
const endDrag = (e) => {
  if (e) pts.delete(e.pointerId);
  if (pts.size < 2) pinch = null;
  if (pts.size === 1) { const [p] = pts.values(); drag = { x: p.x, y: p.y, tx, ty }; } // sobrou um dedo: continua arrastando
  else { drag = null; view.classList.remove('dragging'); }
  if (!pts.size && view.classList.contains('busy')) showUISoon(); // soltou tudo: interface volta
};
view.addEventListener('dragstart', (e) => e.preventDefault());           // nunca arrastar a imagem como arquivo
view.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); }); // clique do meio não abre nada
view.addEventListener('contextmenu', (e) => { if (e.target.closest('.pz')) e.preventDefault(); }); // sem "salvar imagem" no meio do arrasto
pz.addEventListener('pointerup', endDrag);
pz.addEventListener('pointercancel', endDrag);
pz.addEventListener('dblclick', () => resetPZ(true));
view.addEventListener('wheel', (e) => {
  if (!isOpen) return;
  e.preventDefault();
  zoomAt(Math.exp(-(e.deltaY || e.deltaX) * 0.0015), e.clientX, e.clientY, false); // scroll = zoom
  gestureUI();
}, { passive: false });
addEventListener('keydown', (e) => {
  if (!isOpen) return;
  if (e.key === 'Escape') return closeView();
  const inKey = ['+', '='].includes(e.key) || e.code === 'NumpadAdd';
  const outKey = ['-', '_'].includes(e.key) || e.code === 'NumpadSubtract';
  if (!(inKey || outKey)) return;
  e.preventDefault();
  zoomAt(inKey ? 1.25 : 0.8, innerWidth / 2, innerHeight / 2, true);
  gestureUI();
});
addEventListener('resize', () => { if (isOpen) applyPZ(false); });

/* =========== BOTÃO QUE SEGUE O MOUSE ===========
   Em cima da janela da frente, o cursor vira um circulozinho com ícone (ampliar ou abrir link).
   Ele segue o mouse com um pequeno atraso (lerp), igual os outros efeitos. */
const peek = document.getElementById('peek'), peekIc = document.getElementById('peekIc');
const ICON_EXPAND = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
const ICON_LINK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M8 7h9v9"/></svg>';
const peekPos = { x: 0, y: 0, tx: 0, ty: 0 };
let peekOn = false;
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const win = e.target.closest?.('.front .win');
  const w = active >= 0 ? WORKS[active] : null;
  // aparece só em cima da janela da frente, fora da tela cheia, e se tiver o que fazer ao clicar
  const can = !!win && !isOpen && w && (!w.studio || w.link);
  if (can) {
    peekIc.innerHTML = w.studio ? ICON_LINK : ICON_EXPAND;
    if (!peekOn) { peekPos.x = e.clientX; peekPos.y = e.clientY; } // aparece já no lugar do mouse
  }
  peekPos.tx = e.clientX; peekPos.ty = e.clientY;
  if (can !== peekOn) { peekOn = can; peek.classList.toggle('on', can); document.body.classList.toggle('peeking', can); }
});
document.addEventListener('pointerleave', () => { peekOn = false; peek.classList.remove('on'); document.body.classList.remove('peeking'); });
function stepPeek() { // chamado pelo loop principal
  peekPos.x += (peekPos.tx - peekPos.x) * .25;
  peekPos.y += (peekPos.ty - peekPos.y) * .25;
  peek.style.translate = `${peekPos.x.toFixed(1)}px ${peekPos.y.toFixed(1)}px`;
}
