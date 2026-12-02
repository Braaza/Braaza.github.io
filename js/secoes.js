/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   TROCA DE JANELA + SEÇÕES + STUDIOS (js/secoes.js)
   Qual janela fica na frente, a rotação de mídias, o carrossel dos studios
   e o scroll parte por parte (rodinha, touchpad, teclado).
   ============================================================================ */
/* =========== TROCA =========== 
   A antiga queima por cima e some; a nova já está inteira atrás dela.
   No fundo nada se mexe: só os cartões do trabalho ativo somem devagar. */
let active = -1;
let started = false;
function setActive(n) {
  if (n === active) return;
  const prev = active;
  active = n;
  document.getElementById('dw').classList.toggle('show', n === -1); // fim da página: mostra o widget
  slots.forEach((el, i) => {
    const W = wins[i];
    if (i === n) {
      el.className = 'slot front s0' + (WORKS[i].studio && WORKS[i].link ? ' link' : '');
      W.anim = null; W.p = 0; W.dirty = true;
      W.eg = prev < 0 ? 1 : 0; W.egFrom = performance.now() + 700; // acende depois que a antiga já queimou boa parte
      if (prev === -1 && started) animBurn(i, 1, 0, 1400, 0);     // voltando do fim: "desqueima" no lugar
      if (W.video) { if (WORKS[i].rotating) W.video.currentTime = 0; W.video.play().catch(() => {}); }
    } else if (i === prev) {
      el.className = 'slot front s0 leaving';
      animBurn(i, W.p, 1, 1800, 0, () => {
        if (i === active) return;
        el.className = 'slot front s0 off';
        W.p = 0; W.sparks = [];
      });
      if (W.video) W.video.pause();
    } else if (!el.classList.contains('leaving')) {
      el.className = 'slot front s0 off';
    }
  });
  backEls.forEach((el, k) => el.classList.toggle('hide', backCards[k].work === n));
  started = true;
}

/* Quem decide a janela da frente é a parte que está ocupando a tela (60% ou mais visível).
   IntersectionObserver = um evento que dispara quando um elemento entra/sai de uma área. */
/* Ativa uma parte da página: troca a janela e libera o texto dela pra aparecer.
   É chamado NA HORA do scroll (a gente já sabe pra onde vai), assim a imagem começa a trocar
   antes do texto chegar. O IntersectionObserver abaixo é o "plano B" (celular, arrastar a barra). */
let currentSection = null;
function activateSection(el) {
  if (el === currentSection) return;
  currentSection = el;
  for (const s of document.querySelectorAll('.hero, .topic, .block')) s.classList.toggle('shown', s === el);
  if (el.dataset.work === 'studios') startRotation('studios', STUDIO_GROUP, (k, changed) => { studioIdx = k; renderStudioInfo(changed); updateDots(k); });
  else if (+el.dataset.work < 0) { rot = null; clearTimeout(rotTimer); setActive(-1); } // fim da página: só o widget do Discord
  else startRotation('t' + el.dataset.work, GROUPS[+el.dataset.work] || [0]);
}
const topicObs = new IntersectionObserver((entries) => {
  // durante uma rolagem que o próprio site mandou fazer, ignora: senão as partes do meio do caminho
  // (scroll rápido pulando várias) também trocavam a janela e acumulavam queimas
  if (performance.now() < autoScrollUntil) return;
  for (const e of entries) if (e.intersectionRatio >= .6) activateSection(e.target);
}, { threshold: [.6] });
let autoScrollUntil = 0;

/* =========== CARROSSEL DOS STUDIOS =========== */
/* =========== ROTAÇÃO (várias mídias numa janela) ===========
   Uma "rotação" é a lista de janelas de uma parte da página. Mostra uma, e:
   imagem -> passa pra próxima depois de 7s · vídeo -> passa quando o vídeo termina.
   Cada parte lembra onde parou (rotations[chave].i). */
const rotations = {};
let rot = null, rotTimer = 0;
function startRotation(key, list, onChange) {
  rot = rotations[key] || (rotations[key] = { list, i: 0, onChange });
  showRot(rot.i, true);
}
function showRot(k, first) {
  if (!rot) return;
  const n = rot.list.length, j = ((k % n) + n) % n, changed = j !== rot.i;
  rot.i = j;
  if (rot.onChange) rot.onChange(j, changed && !first);
  setActive(rot.list[j]);
  clearTimeout(rotTimer);
  if (n > 1 && !WORKS[rot.list[j]].video) rotTimer = setTimeout(() => showRot(rot.i + 1), 7000);
}

let studioIdx = 0;
function renderStudioInfo(anim) {
  const st = STUDIOS[studioIdx], box = document.getElementById('stInfo');
  const fill = () => {
    const icon = document.getElementById('stIcon');
    icon.textContent = '';
    if (st.icon) { const im = document.createElement('img'); im.src = st.icon; im.alt = ''; icon.appendChild(im); }
    else icon.textContent = st.name.trim().charAt(0).toUpperCase();
    const name = document.getElementById('stName');
    name.textContent = st.name;
    // nome e ícone levam pro mesmo link da janela
    for (const a of [name, icon]) { if (st.link) a.href = st.link; else a.removeAttribute('href'); }
    // cargos: pode ser um ou vários (array). Cada um vira uma caixinha
    const roles = document.getElementById('stRole'); roles.textContent = '';
    const list = [].concat(st.role?.[lang] || []).filter(Boolean); // sem cargo = sem caixinha
    for (const r of list) {
      // cada cargo pode ser só o texto, ou { text, color } pra ter cor própria
      const t = document.createElement('span'); t.className = 'st-tag';
      const txt = typeof r === 'string' ? r : r.text, col = typeof r === 'string' ? '' : r.color;
      t.textContent = txt;
      if (col && CSS.supports('color', col)) { t.classList.add('c'); t.style.setProperty('--c', col); }
      roles.appendChild(t);
    }
    document.getElementById('stQuote').textContent = st.feedback?.[lang] || ''; // vazio: o CSS esconde a caixa
  };
  if (!anim) return fill();
  box.classList.add('swap');                       // some, troca o conteúdo, aparece
  setTimeout(() => { fill(); box.classList.remove('swap'); }, 300);
}
// pontinhos dos studios: um por studio; clicar num pula direto pra ele
const stDots = document.getElementById('stDots');
stDots.innerHTML = STUDIOS.map((st, k) => `<button type="button" aria-label="${k + 1}"></button>`).join('');
function updateDots(k) { [...stDots.children].forEach((d, j) => d.setAttribute('aria-current', j === k)); }
[...stDots.children].forEach((d, k) => d.addEventListener('click', () => { if (rot === rotations.studios) showRot(k); }));
updateDots(0);

// Deslizar o dedo pro lado (celular) troca de studio, sem precisar das setas.
// O texto acompanha o dedo um pouco; soltando depois de 50px, troca.
{
  const stBox = document.querySelector('.st'), info = document.getElementById('stInfo');
  let sw = null;
  stBox.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') sw = { x: e.clientX, y: e.clientY, dx: 0 }; });
  stBox.addEventListener('pointermove', (e) => {
    if (!sw) return;
    sw.dx = e.clientX - sw.x;
    if (Math.abs(sw.dx) > Math.abs(e.clientY - sw.y)) {
      info.style.transition = 'none';
      info.style.transform = `translateX(${sw.dx * .35}px)`;
      info.style.opacity = String(1 - Math.min(.6, Math.abs(sw.dx) / 300));
    }
  });
  const end = () => {
    if (!sw) return;
    const dx = sw.dx; sw = null;
    info.style.transition = ''; info.style.transform = ''; info.style.opacity = '';
    if (Math.abs(dx) > 50 && rot === rotations.studios) showRot(rot.i + (dx < 0 ? 1 : -1)); // pra esquerda = próximo
  };
  stBox.addEventListener('pointerup', end);
  stBox.addEventListener('pointercancel', () => { sw = null; info.style.transition = ''; info.style.transform = ''; info.style.opacity = ''; });
}

// setas dos studios: só funcionam quando a rotação ativa é a dos studios
document.getElementById('stPrev').addEventListener('click', () => { if (rot === rotations.studios) showRot(rot.i - 1); });
document.getElementById('stNext').addEventListener('click', () => { if (rot === rotations.studios) showRot(rot.i + 1); });
renderStudioInfo(false);
document.querySelectorAll('[data-work]').forEach((el) => topicObs.observe(el));

/* Controle do scroll: cada "puxada" da rodinha/touchpad vai pra próxima parte inteira.
   Depois de mover, ignora o resto do gesto (o touchpad continua mandando eventos por inércia)
   até ele acabar; um gesto novo (ou um clique da rodinha) já pode ir pra próxima. No celular quem cuida é o scroll-snap do CSS. */
// só as partes visíveis (no modo "Recursos grátis" os tópicos e os trabalhos ficam escondidos, e vice-versa)
let sections = [];
function refreshSections() { sections = [...document.querySelectorAll('.hero, .topic, .block')].filter((el) => el.offsetParent !== null); }
refreshSections();
/* A troca da janela começa NA HORA; a página só começa a descer/subir um instante depois,
   pra queima aparecer antes do movimento. Scroll rápido: cada nova ordem cancela a anterior. */
const SCROLL_DELAY = 140; // ms entre começar a queima e começar a rolar
let scrollTimer = 0;
function goToSection(i) {
  activateSection(sections[i]);                    // a janela já começa a trocar aqui
  autoScrollUntil = performance.now() + SCROLL_DELAY + 900;
  clearTimeout(scrollTimer);
  const go = () => sections[i].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  if (reduceMotion) go(); else scrollTimer = setTimeout(go, SCROLL_DELAY);
}
// teclado também vai parte por parte (e também já começa a troca na hora)
addEventListener('keydown', (e) => {
  if (isOpen || e.target.closest?.('input, textarea')) return;
  const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
  if (!dir) return;
  e.preventDefault();
  const cur = performance.now() - movedAt < 1000 ? target : sections.indexOf(currentSection);
  const next = Math.max(0, Math.min(sections.length - 1, cur + dir));
  if (next === cur) return;
  target = next; movedAt = performance.now();
  goToSection(next);
});
let lockUntil = 0, lastWheel = 0, lastAbs = 0, burstMoved = false, target = 0, movedAt = -9999;
// Mouse em cima de uma caixa que rola sozinha (ex: lista de membros do Discord) e que ainda tem
// pra onde rolar nessa direção? Então a rodinha rola a caixa, e não a página.
function scrollsInside(el, dy) {
  for (; el && el !== document.body; el = el.parentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
      if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
  }
  return false;
}
addEventListener('wheel', (e) => {
  if (isOpen || e.ctrlKey) return;               // tela cheia e zoom do navegador ficam de fora
  if (scrollsInside(e.target, e.deltaY)) { burstMoved = true; return; } // rola a caixa; o resto do mesmo gesto não troca de parte
  e.preventDefault();
  const now = performance.now(), gap = now - lastWheel, abs = Math.abs(e.deltaY);
  lastWheel = now;
  // É um gesto novo quando: a rodinha ficou parada um instante, OU é um "clique" de rodinha de mouse
  // (valor grande), OU a força aumentou de novo (a inércia do touchpad só diminui; se aumentou, é o dedo)
  if (gap >= 300 || abs >= 100 || abs > lastAbs * 1.5 + 4) burstMoved = false;
  lastAbs = abs;
  if (now < lockUntil || burstMoved || abs < 4) return;
  // enquanto a rolagem anterior ainda está andando, conta a partir de onde ela vai parar
  const cur = now - movedAt < 1000 ? target : sections.reduce((best, el, i) =>
    Math.abs(el.offsetTop - scrollY) < Math.abs(sections[best].offsetTop - scrollY) ? i : best, 0);
  const next = Math.max(0, Math.min(sections.length - 1, cur + Math.sign(e.deltaY)));
  if (next === cur) return;
  burstMoved = true; lockUntil = now + 550; target = next; movedAt = now;
  goToSection(next);
}, { passive: false });
setActive(0);

/* =========== NÚMEROS NO SUBTÍTULO (visitas / membros / texto do perfil) =========== */
/* Visitas e membros vêm do stats.json, atualizado todo dia pelo GitHub (.github/workflows/stats.yml),
   porque o navegador não pode perguntar direto pro Roblox (bloqueio de CORS).
   game → "+60,9M Visitas" · studio → "+260,2K Membros" · profile → o texto "stat" do dados.js */
let stats = null;
// 60876451 → "60,9M" (pt) / "60.9M" (en). Arredonda pra BAIXO, então o "+" é sempre verdade.
function shortNum(n, L) {
  const [d, s] = n >= 1e9 ? [1e9, 'B'] : n >= 1e6 ? [1e6, 'M'] : n >= 1e3 ? [1e3, 'K'] : [1, ''];
  const v = Math.floor((n / d) * 10) / 10;
  return v.toLocaleString(L === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: 1 }) + s;
}
function applyStats() {
  STUDIOS.forEach((st, k) => {
    const W = WORKS[STUDIO_BASE + k];
    for (const L of ['pt', 'en']) {
      let txt = '';
      if (st.type === 'profile' && st.stat) txt = st.stat[L] || st.stat.pt || '';
      else if (stats && st.type === 'game' && stats['place:' + st.placeId]?.visits) txt = `+${shortNum(stats['place:' + st.placeId].visits, L)} ${TEXT[L].statVisits}`;
      else if (stats && st.type === 'studio' && stats['group:' + st.groupId]?.members) txt = `+${shortNum(stats['group:' + st.groupId].members, L)} ${TEXT[L].statMembers}`;
      if (txt) W.tag[L] = txt;
    }
    const cap = slots[STUDIO_BASE + k] && slots[STUDIO_BASE + k].querySelector('.cap span');
    if (cap) cap.textContent = W.tag[lang];
  });
}
applyStats(); // perfis já aparecem na hora
fetch('stats.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((j) => { stats = j; applyStats(); }).catch(() => {});

// só um studio: setas e bolinhas não fazem sentido, então somem (voltam sozinhas quando tiver 2+)
if (STUDIOS.length < 2) for (const id of ['stPrev', 'stNext', 'stDots']) document.getElementById(id).style.visibility = 'hidden';
