/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   LOOP PRINCIPAL (js/principal.js)
   Carrega por último. Um único requestAnimationFrame chama cada sistema, na ordem.
   No Luau seria UMA conexão no RenderStepped chamando cada módulo, em vez de várias conexões.
   ============================================================================ */

function frame(now) {
  const cobrindo = telaCobrindo();                     // tela cheia aberta e já opaca?
  document.documentElement.classList.toggle('cobrindo', cobrindo);
  stepWindows(now, !cobrindo);                         // janelas: anima sempre, desenha só se aparecem
  if (!cobrindo && !reduceMotion) {
    updateTilt();                                      // inclinação 3D com o mouse
    stepOrbs(now);                                     // luzes do fundo
    stepEmbers(now);                                   // brasas
  }
  stepPeek();                                          // ícone que segue o mouse
  stepBurnText(now, cobrindo);                         // textos queimando
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
