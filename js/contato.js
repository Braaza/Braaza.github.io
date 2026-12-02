/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   IDIOMA + DISCORD + LINKS + RODAPÉ + VISITAS (js/contato.js)
   Troca PT/EN, o widget do Discord, os links das redes, a data de atualização
   e o contador de visitas.
   ============================================================================ */
/* =========== IDIOMA =========== */
function experience() {
  const t = TEXT[lang];
  const [sy, sm, sd] = START_DATE.split('-').map(Number);
  const START = new Date(sy, sm - 1, sd); // no JS os meses começam do 0, por isso o "- 1"
  const now = new Date();
  let months = (now.getFullYear() - START.getFullYear()) * 12 + now.getMonth() - START.getMonth();
  if (now.getDate() < START.getDate()) months -= 1;
  const y = Math.floor(months / 12), m = months % 12, parts = [];
  if (y > 0) parts.push(y + ' ' + t.year[y === 1 ? 0 : 1]);
  if (m > 0) parts.push(m + ' ' + t.month[m === 1 ? 0 : 1]);
  return t.dev + parts.join(t.and);
}
function applyLang() {
  const t = TEXT[lang];
  // trocar o texto apaga o desenho do fogo de dentro do elemento; então antes de trocar,
  // devolve todo texto queimando ao normal (senão ele ficava invisível)
  for (const B of burns.values()) {
    B.hover = false; B.sparks = []; B.key = '';
    B.cv.style.display = 'none'; B.el.style.color = '';
    B.heat.getContext('2d').clearRect(0, 0, B.heat.width, B.heat.height);
  }
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t[el.dataset.i18n];
  renderResourceTexts(); updateResButtons();          // recursos grátis (js/recursos.js)
  if (widgetData) renderWidget();
  if (typeof renderUpdated === 'function' && document.getElementById('updated')) renderUpdated();
  if (typeof renderStudioInfo === 'function' && STUDIOS.length) renderStudioInfo(false);
  document.getElementById('stPrev').setAttribute('aria-label', t.prev); document.getElementById('stNext').setAttribute('aria-label', t.next);
  document.getElementById('lang').dataset.on = lang;
  for (const el of document.querySelectorAll('.burn')) el.dataset.text = el.textContent; // texto do efeito de fogo
  document.getElementById('since').textContent = experience();
  backBtn.setAttribute('aria-label', t.back);
  slots.forEach((el, i) => {
    const capT = el.querySelector('.cap strong');
    capT.textContent = WORKS[i].title[lang]; capT.dataset.text = capT.textContent;
    el.querySelector('.cap span').textContent = WORKS[i].tag[lang];
  });
}
document.getElementById('lang').addEventListener('click', () => { // toggle: PT <-> EN
  lang = lang === 'pt' ? 'en' : 'pt';
  try { localStorage.setItem('braaza-lang', lang); } catch (e) {}
  applyLang();
});
applyLang();

/* =========== WIDGET DO DISCORD ===========
   Lê https://discord.com/api/guilds/<id>/widget.json (precisa do "Widget do servidor" ativado
   nas configurações do servidor). Tudo que vem de lá é colocado com textContent (nunca como HTML).
   Obs.: no link de prévia do Claude conexões externas são bloqueadas; no seu domínio funciona. */
const fmt = (n) => Number(n || 0).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US');
let inviteData = null;
function renderWidget() {
  const t = TEXT[lang], d = widgetData;
  document.getElementById('dwName').textContent = d.name || 'Discord';
  document.getElementById('dwOnline').textContent = t.online(fmt(inviteData?.approximate_presence_count ?? d.presence_count));
  // ícone do servidor (vem do convite); sem ícone fica a inicial
  const icon = document.getElementById('dwIcon');
  const g = inviteData?.guild;
  if (g?.icon && /^\d+$/.test(g.id) && /^[a-z0-9_]+$/i.test(g.icon)) {
    icon.textContent = '';
    const im = document.createElement('img'); im.alt = ''; im.src = `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=96`;
    icon.appendChild(im);
  } else icon.textContent = (d.name || 'B').trim().charAt(0).toUpperCase();
  // números: total de membros só vem pelo convite; online vem do widget
  const stats = document.getElementById('dwStats');
  stats.textContent = '';
  const stat = (num, label) => { const box = document.createElement('div'); const b = document.createElement('b'); b.textContent = fmt(num); const sp = document.createElement('span'); sp.textContent = label; box.append(b, sp); stats.appendChild(box); };
  if (inviteData?.approximate_member_count) stat(inviteData.approximate_member_count, t.members);
  stat(inviteData?.approximate_presence_count ?? d.presence_count, t.onlineL);
  document.getElementById('dwSub').textContent = (d.members || []).length ? t.onlineNow : '';
  // lista de quem está online (o Discord só manda os online, até 100)
  const list = document.getElementById('dwList');
  list.textContent = '';
  for (const m of (d.members || []).slice(0, 50)) {
    const li = document.createElement('li');
    const av = document.createElement('div'); av.className = 'dw-av';
    if (m.avatar_url) { const im = document.createElement('img'); im.src = m.avatar_url; im.alt = ''; av.appendChild(im); }
    const dot = document.createElement('i'); dot.className = m.status === 'idle' ? 'idle' : m.status === 'dnd' ? 'dnd' : ''; av.appendChild(dot);
    const who = document.createElement('div'); who.className = 'dw-who';
    const name = document.createElement('span'); name.textContent = m.username || '';
    who.appendChild(name);
    if (m.game?.name) { const g2 = document.createElement('small'); g2.textContent = m.game.name; who.appendChild(g2); } // o que está jogando
    li.append(av, who); list.appendChild(li);
  }
}
async function loadWidget() {
  const list = document.getElementById('dwList');
  try {
    const r = await fetch(`https://discord.com/api/guilds/${DISCORD_ID}/widget.json`);
    if (!r.ok) throw 0;
    widgetData = await r.json();
    const inv = widgetData.instant_invite;
    if (inv && /^https:\/\/discord\.(com|gg)\//.test(inv)) {
      discordLink = DISCORD_SERVER || inv;
      renderSocials();
      if (!DISCORD_SERVER) for (const id of ['dwJoin', 'ctaDiscord', 'navDiscord', 'moreDiscord']) document.getElementById(id).href = inv;
      // o convite também diz o total de membros e o ícone do servidor
      try {
        const code = (DISCORD_SERVER || inv).split('/').pop(); // o seu convite (ou o do widget) diz os números
        const r2 = await fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true`);
        if (r2.ok) inviteData = await r2.json();
      } catch (e) {}
    }
    renderWidget();
  } catch (e) {
    list.textContent = ''; // sem conexão ou bloqueado: fica só o nome e o botão
  }
}

document.getElementById('dwName').textContent = DISCORD_NAME;

/* =========== LINKS =========== */
let discordLink = DISCORD_SERVER;
for (const id of ['ctaDiscord', 'navDiscord', 'dwJoin', 'moreDiscord']) {
  const a = document.getElementById(id);
  if (DISCORD_SERVER) a.href = DISCORD_SERVER;
  a.addEventListener('click', (e) => { if (!discordLink) e.preventDefault(); }); // sem link ainda: não faz nada
}
loadWidget();

/* =========== ÚLTIMA ATUALIZAÇÃO (rodapé) ===========
   Pergunta ao servidor quando o dados.js foi modificado (cabeçalho Last-Modified).
   Se não vier, usa LAST_UPDATE do dados.js. */
function renderUpdated() {
  const fmt = updatedAt.toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  document.getElementById('updated').textContent = `${TEXT[lang].updated} ${fmt}`;
}
renderUpdated();
fetch('dados.js', { method: 'HEAD', cache: 'no-store' }).then((r) => {
  const lm = r.headers.get('last-modified');
  const d = lm ? new Date(lm) : null;
  if (d && !isNaN(d) && d > updatedAt) { updatedAt = d; renderUpdated(); }
}).catch(() => {});

/* =========== CONTADOR DE VISITAS ===========
   Usa o Abacus (abacus.jasoncameron.dev), um contador gratuito e público:
   /hit soma 1 e devolve o total · /get só lê. Cada visita conta uma vez por aba aberta
   (recarregar a página não conta de novo). Se o serviço não responder, a linha não aparece. */
(async () => {
  try {
    const base = 'https://abacus.jasoncameron.dev';
    const path = `${encodeURIComponent(VISIT_COUNTER.namespace)}/${encodeURIComponent(VISIT_COUNTER.key)}`;
    let counted = false;
    try { counted = sessionStorage.getItem('braaza-visit') === '1'; } catch (e) {}
    const r = await fetch(`${base}/${counted ? 'get' : 'hit'}/${path}`);
    if (!r.ok) return;
    const { value } = await r.json();
    if (typeof value !== 'number') return;
    try { sessionStorage.setItem('braaza-visit', '1'); } catch (e) {}
    document.getElementById('visitsN').textContent = value.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US');
    document.getElementById('visits').hidden = false;
  } catch (e) { /* bloqueado ou sem internet: fica escondido */ }
})();
const iconHTML = (l) => l.icon ? `<span class="ic"><img src="${l.icon}" alt=""></span>` : '';
function renderSocials() {
  document.getElementById('socials').innerHTML = LINKS.map((l) => {
    const url = l.url || (l.name === 'Discord' ? discordLink : ''); // o Discord usa o convite do widget se não tiver link
    return url ? `<a href="${url}" target="_blank" rel="noopener">${iconHTML(l)}<span class="burn" data-text="${l.name}">${l.name}</span></a>`
               : `<span class="off">${iconHTML(l)}${l.name}</span>`;
  }).join('');
}
renderSocials();
