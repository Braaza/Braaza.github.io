/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   RECURSOS GRÁTIS (js/recursos.js)
   Monta as partes dos recursos (lista RESOURCES do dados.js) e cuida do botão que
   troca a página entre "Meus trabalhos" e "Recursos grátis".
   A troca é só uma classe no <body> (.modo-recursos): o CSS esconde uma lista e mostra a outra,
   e o scroll passa a contar só as partes visíveis. O endereço ganha #recursos, então dá pra
   mandar o link direto pra essa página: braaza.github.io/#recursos
   ============================================================================ */

/* Uma parte por recurso: tipo, título que queima, descrição e o botão de pegar */
const resBox = document.getElementById('recursos');
RESOURCES.forEach((r, k) => {
  const art = document.createElement('article');
  art.className = 'topic res';
  art.dataset.work = RES_BASE + k;                    // a janela desse recurso vem pra frente aqui
  const kind = document.createElement('span'); kind.className = 'res-kind'; kind.dataset.res = k; kind.dataset.field = 'kind';
  const h = document.createElement('h3'); h.className = 'burn'; h.dataset.res = k; h.dataset.field = 'title';
  const p = document.createElement('p'); p.dataset.res = k; p.dataset.field = 'desc';
  const a = document.createElement('a'); a.className = 'btn btn-sm res-get';
  const url = r.download || r.link;
  if (url) {
    a.href = url;
    if (r.download) a.setAttribute('download', '');   // baixa o arquivo direto
    else { a.target = '_blank'; a.rel = 'noopener'; } // link: abre em outra aba
  } else a.classList.add('soon');                     // sem nada ainda: "Em breve"
  a.dataset.resBtn = r.download ? 'resDownload' : url ? 'resGet' : 'resSoon';
  const terms = document.createElement('small'); terms.className = 'res-terms'; terms.dataset.res = k; terms.dataset.field = 'terms';
  art.append(kind, h, p, a, terms);
  resBox.appendChild(art);
});

/* Textos dos recursos (chamado pelo applyLang em contato.js, quando troca PT/EN) */
function renderResourceTexts() {
  for (const el of document.querySelectorAll('[data-res]')) {
    const v = RESOURCES[el.dataset.res][el.dataset.field];
    el.textContent = (v && (v[lang] ?? v.pt)) || (el.dataset.field === 'terms' ? TEXT[lang].resTerms : ''); // regra de uso: padrão se não tiver
  }
  const t = TEXT[lang];
  for (const a of document.querySelectorAll('[data-res-btn]')) a.textContent = t[a.dataset.resBtn];
}

/* O modo começa pelos recursos se o endereço tiver #recursos */
let resMode = location.hash === '#recursos';
document.body.classList.toggle('modo-recursos', resMode);

// o botão tem os dois textos (o CSS mostra um conforme o modo); aqui só avisa leitores de tela qual vale
function updateResButtons() {
  for (const b of document.querySelectorAll('.res-toggle')) {
    b.querySelector('.l-open').toggleAttribute('aria-hidden', resMode);
    b.querySelector('.l-back').toggleAttribute('aria-hidden', !resMode);
  }
}

function setResMode(on) {
  resMode = on;
  document.body.classList.toggle('modo-recursos', on);
  history.replaceState(null, '', on ? '#recursos' : location.pathname + location.search);
  updateResButtons();
  refreshSections();                                   // o scroll passa a contar só o que está visível
  currentSection = null;
  goToSection(Math.min(1, sections.length - 1));       // vai pro primeiro recurso (ou primeiro tópico)
}
for (const b of document.querySelectorAll('.res-toggle')) b.addEventListener('click', () => setResMode(!resMode));
