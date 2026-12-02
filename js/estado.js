/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   ESTADO E DADOS PREPARADOS (js/estado.js)
   Variáveis que vários arquivos usam. Carrega primeiro.
   Como os arquivos são scripts comuns (não módulos), o que é declarado no "topo" de um
   arquivo é visto pelos outros que carregam depois (parecido com _G no Luau).
   ============================================================================ */
/* Estado do widget do Discord (preenchido sozinho) */
let widgetData = null;

/* Data da última atualização (mostrada no rodapé) */
let updatedAt = (() => { const [y, m, d] = LAST_UPDATE.split('-').map(Number); return new Date(y, m - 1, d); })();

/* Estado de cada texto que queima (igual um dicionário [Instance] = estado no Luau) */
const burns = new Map();

/* Cada tópico pode ter várias mídias (media: [...]). Cada mídia vira uma janela própria,
   e GROUPS[t] guarda as janelas do tópico t. No tópico, elas trocam sozinhas
   (imagem a cada 7s, vídeo quando termina). WORKS passa a ser a lista de JANELAS. */
const TOPICS = WORKS.splice(0, WORKS.length);
const GROUPS = TOPICS.map((t) => {
  const items = Array.isArray(t.media) && t.media.length ? t.media : [t];
  return items.map((m) => {
    WORKS.push({ title: m.title || t.title, tag: m.tag || t.tag, img: m.img, video: m.video, poster: m.poster,
      hue: m.hue ?? t.hue ?? 0, rotating: items.length > 1 });
    return WORKS.length - 1;
  });
});

/* Os studios viram janelas também, depois das dos tópicos */
const STUDIO_BASE = WORKS.length;
const STUDIO_GROUP = STUDIOS.map((_, k) => STUDIO_BASE + k);
for (const st of STUDIOS) WORKS.push({ rotating: STUDIOS.length > 1, title: { pt: st.name, en: st.name },
  tag: { pt: [].concat(st.role?.pt || []).map((r) => r.text || r).join(' · '), en: [].concat(st.role?.en || []).map((r) => r.text || r).join(' · ') },
  video: st.video, img: st.img, hue: st.hue, link: st.link, studio: true });

/* Os recursos grátis também viram janelas, cada um com o seu grupo (como um tópico a mais).
   RES_BASE = número do primeiro grupo de recurso (é o data-work das partes de recurso). */
const RES_BASE = GROUPS.length;
for (const r of RESOURCES) {
  WORKS.push({ title: r.title, tag: r.kind, img: r.img, video: r.video, poster: r.poster, hue: r.hue ?? 20, rotating: false });
  GROUPS.push([WORKS.length - 1]);
}

let lang = 'pt';
try { lang = localStorage.getItem('braaza-lang') || 'pt'; } catch (e) {}

/* Tela cheia aberta? (fica aqui porque o scroll, as janelas e o loop principal também olham) */
let isOpen = false;

