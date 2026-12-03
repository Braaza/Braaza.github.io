/* © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved. Cópia e reuso proibidos sem autorização (ver LICENSE). */
/* ============================================================================
   DADOS DO SITE — tudo que você vai querer trocar fica AQUI.
   Os outros arquivos (pasta js/, estilo.css, index.html) são o "motor" e quase
   nunca precisam ser mexidos.

   Dicas rápidas (vindo do Luau):
   - Isto é JavaScript. Uma "tabela" do Luau aqui é { chave: valor } (objeto)
     ou [ a, b, c ] (lista). Separe itens com vírgula.
   - Texto vai entre aspas simples: 'assim'.
   - Os textos têm duas versões: { pt: 'Português', en: 'English' }.
   - Arquivos (imagens, vídeos, ícones) ficam nas pastas img/ e videos/ e
     são escritos com o caminho a partir do site: 'img/carro.jpg'.
   ============================================================================ */


/* ---------------------------------------------------------------------------
   1. PERFIL
   --------------------------------------------------------------------------- */

// Quando você começou a desenvolver (ano-mês-dia). O site calcula sozinho
// "Desenvolvedor há X anos e Y meses".
const START_DATE = '2025-02-02';


/* ---------------------------------------------------------------------------
   2. DISCORD
   --------------------------------------------------------------------------- */

// ID do servidor (usado pelo widget no fim da página).
// No Discord: Configurações do servidor → Widget (ative o widget e escolha um canal de convite).
const DISCORD_ID = '1438714490702004319';

// Link de convite. Pode deixar vazio: o site usa o convite do widget automaticamente.
const DISCORD_SERVER = 'https://discord.gg/dUtrau7Rq7';

// Nome que aparece no widget se o Discord não responder (ex: na prévia do Claude).
const DISCORD_NAME = '🔥 Braaza | Portfolio';


// Data da última atualização (ano-mês-dia). O site tenta descobrir sozinho pela data do
// arquivo dados.js; se o servidor não informar, usa esta.
const LAST_UPDATE = '2026-12-02';

// Contador de visitas (usa o serviço gratuito Abacus). "namespace" + "key" formam o nome
// do seu contador: deixe algo único seu. Pra zerar, é só trocar o key.
const VISIT_COUNTER = { namespace: 'braaza-portfolio', key: 'visitas' };


/* ---------------------------------------------------------------------------
   3. REDES SOCIAIS (lista do Contato, de cima pra baixo)
   name: nome que aparece · url: link (vazio = aparece apagado)
   icon: ícone ao lado do nome (ex: 'img/icones/x.svg'). Vazio = sem ícone.
   E-mail: use 'mailto:seu@email.com' como url.
   --------------------------------------------------------------------------- */
const LINKS = [
  { name: 'Discord', url: DISCORD_SERVER, icon: '' },
  { name: 'Roblox',  url: 'https://www.roblox.com/users/330443467/profile', icon: '' },
  { name: 'YouTube', url: 'https://www.youtube.com/@Braaza', icon: '' },
  { name: 'TikTok',  url: 'https://www.tiktok.com/@braazavesta', icon: '' },
  { name: 'X',       url: 'https://x.com/BraazaVesta', icon: '' },
  { name: 'GitHub',  url: 'https://github.com/Braaza', icon: '' },
  { name: 'braaza2013@gmail.com', url: 'mailto:braaza2013@gmail.com', icon: '' },
];


/* ---------------------------------------------------------------------------
   4. JANELAS DOS TÓPICOS
   A ordem importa: cada uma aparece quando o tópico correspondente está na tela.
     0 = topo (nome)   1 = Sistemas   2 = Building   3 = Modelagem 3D   4 = Do zero ao fim
   title: título da janela · tag: subtítulo
   img: imagem ('img/...')  ou  video: vídeo ('videos/...', toca mudo e em loop)
   poster: um quadro do vídeo (usado no cartão desfocado do fundo)
   hue: cor do fundo de exemplo, usada só quando não tem img nem video (0 a 360)

   VÁRIAS IMAGENS/VÍDEOS NUMA JANELA: use "media" com uma lista. Elas trocam sozinhas
   (imagem a cada 7 segundos, vídeo quando termina) com o efeito de queimar. Ex.:

     { title: { pt: 'Modelos 3D', en: '3D models' },
       tag:   { pt: 'Modelagem 3D', en: '3D modeling' },
       media: [
         { img: 'img/modelo1.jpg' },
         { img: 'img/modelo2.jpg', title: { pt: 'Carro', en: 'Car' } },   // título próprio (opcional)
         { video: 'videos/modelo3.mp4', poster: 'videos/modelo3.jpg' },
       ] },
   --------------------------------------------------------------------------- */
const WORKS = [
  { title: { pt: 'Toyota AE86', en: 'Toyota AE86' },
    tag:   { pt: 'Destaques', en: 'Highlights' },
    img: 'img/showreel.jpg?v=202612032125' },

  { title: { pt: 'Sistema de combate', en: 'Combat system' },   // EXEMPLO: troque
    tag:   { pt: 'Sistemas', en: 'Systems' },
    hue: 352 },

  { title: { pt: 'Mapa do lobby', en: 'Lobby map' },            // EXEMPLO: troque
    tag:   { pt: 'Building', en: 'Building' },
    hue: 18 },

  { title: { pt: 'Esteiras customizadas', en: 'Custom treadmills' },
    tag:   { pt: 'Modelagem 3D · Simulator', en: '3D modeling · Simulator' },
    video: 'videos/esteiras.mp4', poster: 'videos/esteiras.jpg' },

  { title: { pt: 'Inventário e loja', en: 'Inventory and shop' }, // EXEMPLO: troque
    tag:   { pt: 'Full-stack', en: 'Full-stack' },
    hue: 26 },
];


/* ---------------------------------------------------------------------------
   5. STUDIOS (seção "Minhas Participações")
   As janelas trocam sozinhas: imagem a cada 7 segundos, vídeo quando termina.
   Clicar na janela, no ícone ou no nome abre o link.
     name:     nome do studio ou jogo
     link:     página do studio/jogo
     icon:     ícone redondo (imagem quadrada, ex: 'img/studios/nome.png')
     img ou video: o que aparece na janela (vídeo aqui NÃO fica em loop)
     role:     seu cargo. Um texto, ou uma lista pra vários.
               Cada cargo pode ter cor: { text: 'UI', color: '#3b82f6' }
     feedback: o que o cliente disse (aparece como mensagem). Vazio = a caixa some.
     type:     o que é, e o que aparece no subtítulo da janela:
               'game'    jogo do Roblox  → "+60,9M Visitas"   (precisa do placeId)
               'studio'  grupo do Roblox → "+260,2K Membros"  (precisa do groupId)
               'profile' canal/perfil/servidor (YouTube, TikTok, X, Discord...) → o texto de "stat"
     placeId:  (game) número do link do jogo: roblox.com/games/ESTE_NÚMERO/...
     groupId:  (studio) número do link do grupo: roblox.com/communities/ESTE_NÚMERO/...
     stat:     (profile) texto do subtítulo, ex: { pt: '+12K Inscritos', en: '+12K Subscribers' }
               Pra perfil, peça o ícone (foto de perfil) pra pessoa e ponha em img/studios/.
     Visitas e membros vêm do arquivo stats.json, que o GitHub atualiza sozinho todo dia
     (ver .github/workflows/stats.yml). Sem número, o subtítulo mostra o cargo.
   Pra adicionar outro: copie o bloco { ... }, cole embaixo e troque os dados.
   --------------------------------------------------------------------------- */
const STUDIOS = [
  { name: 'Garden Voice', link: 'https://www.roblox.com/games/126739807681209/Garden-Voice',
    icon: 'img/studios/garden-voice-icon.png', img: 'img/studios/garden-voice.jpg', video: '', hue: 0,
    type: 'game', placeId: 126739807681209,
    role: { pt: 'Modelador', en: '3D Modeler' },
    feedback: { pt: '', en: '' } },    // sem feedback ainda: a caixa de mensagem some sozinha

  { name: 'MushYO!', link: 'https://www.roblox.com/games/17274762379/MushYO',
    icon: 'img/studios/mushyo-icon.png', img: 'img/studios/mushyo.png', video: '', hue: 0,
    type: 'game', placeId: 17274762379,
    role: { pt: 'Programador', en: 'Programmer' },
    feedback: { pt: 'Trabalha muito bem, se dedica, e está disposto a aprender e a se desenvolver cada vez mais, tem muito potencial como desenvolvedor!',
                en: 'Works really well, is dedicated, and is willing to learn and keep growing as a developer. Has a lot of potential!' } },
];


/* ---------------------------------------------------------------------------
   5b. RECURSOS GRÁTIS (o botão "Recursos grátis" troca os trabalhos por esta lista)
   Cada recurso vira uma parte da página com a sua janela, igual os tópicos.
     title / desc: nome e descrição (pt e en)
     kind:     tipo, aparece no subtítulo da janela e em cima do título (ex: Modelo, Código, Guia)
     img ou video: o que aparece na janela (vazio = arte gerada)
     download: arquivo pra baixar, coloque na pasta recursos/ (ex: 'recursos/porta.rbxm')
     link:     OU um link pra pegar (Toolbox, GitHub, Google Drive...). Abre em outra aba.
     Sem download nem link: o botão aparece como "Em breve".
     terms:    (opcional) regra de uso desse recurso, ex: { pt: 'Pode usar e editar à vontade.', en: '...' }
               Sem terms, vale a regra padrão (resTerms nos textos abaixo).
   No fim da lista sempre aparece o "Obter mais", que leva pro seu Discord.
   AS ENTRADAS ABAIXO SÃO EXEMPLOS: troque pelos seus recursos.
   --------------------------------------------------------------------------- */
const RESOURCES = [
  { title: { pt: 'Modelo da Toolbox', en: 'Toolbox model' },              // EXEMPLO: troque
    desc:  { pt: 'Exemplo: um modelo pronto pra usar no seu jogo, direto da Toolbox.',
             en: 'Example: a ready-to-use model for your game, straight from the Toolbox.' },
    kind:  { pt: 'Modelo', en: 'Model' }, img: '', video: '', hue: 20,
    link: '' },

  { title: { pt: 'Sistema de exemplo', en: 'Example system' },             // EXEMPLO: troque
    desc:  { pt: 'Exemplo: um código em Luau comentado, pra baixar e colocar no Studio.',
             en: 'Example: a commented Luau script to download and drop into Studio.' },
    kind:  { pt: 'Código', en: 'Code' }, img: '', video: '', hue: 350,
    download: '' },

  { title: { pt: 'Guia de exemplo', en: 'Example guide' },                 // EXEMPLO: troque
    desc:  { pt: 'Exemplo: um arquivo de ajuda explicando um assunto passo a passo.',
             en: 'Example: a help file explaining a topic step by step.' },
    kind:  { pt: 'Guia', en: 'Guide' }, img: '', video: '', hue: 35,
    link: '' },
];


/* ---------------------------------------------------------------------------
   6. TEXTOS DO SITE (português e inglês)
   Troque à vontade, só mantenha as chaves (a parte antes dos dois pontos).
   --------------------------------------------------------------------------- */
const TEXT = {
  pt: {
    cta: 'Falar no Discord',
    t1: 'Sistemas',       t1d: 'Código organizado em módulos, servidor com autoridade e dados salvos com segurança.',
    t2: 'Building',       t2d: 'Mapas e cenários montados no Studio, pensados para o jogador e para rodar leve.',
    t3: 'Modelagem 3D',   t3d: 'Modelos feitos para rodar bem dentro do jogo.',
    t4: 'Do zero ao fim', t4d: 'Modelo, interface e sistema da mesma feature, feitos por uma pessoa só.',
    workTitle: 'Trabalhos', work1: 'Minhas Participações', prev: 'Anterior', next: 'Próximo',
    navContact: 'Estou aqui', visits: 'Visitas nessa página:',
    join: 'Entrar no servidor', online: (n) => `${n} online agora`, members: 'membros', onlineL: 'online', onlineNow: 'Online agora',
    foot: '© 2026 Braaza · UTC-3, São Paulo, Brasil', updated: 'Atualizado em',
    helpDrag: 'Arrastar', helpMove: 'mover', helpPinch: 'Pinça', back: 'Voltar', open: 'Ampliar', visit: 'Visitar',
    // frase de baixo do "Seguindo carreira": 5 pedaços, o 2 e o 4 aparecem destacados
    pitch1: 'Trabalho ', pitch2: 'exclusivo', pitch3: ', preço ', pitch4: 'acessível', pitch5: '.',
    resOpen: 'Recursos grátis', resOpenShort: 'Recursos', resBack: 'Meus trabalhos', resDownload: 'Baixar', resGet: 'Pegar', resSoon: 'Em breve',
    resTerms: 'Uso livre. Proibida a revenda.',
    moreTitle: 'Quer mais?', moreText: 'Tem muito mais recursos lá no meu Discord.', moreBtn: 'Obter mais',
    statVisits: 'Visitas', statMembers: 'Membros',
    dev: 'Seguindo carreira há ', and: ' e ', year: ['ano', 'anos'], month: ['mês', 'meses'],
  },
  en: {
    cta: 'Talk on Discord',
    t1: 'Systems',         t1d: 'Modular code, server authority and safely saved data.',
    t2: 'Building',        t2d: 'Maps and environments built in Studio, designed around the player and built to run light.',
    t3: '3D modeling',     t3d: 'Models made to run well inside the game.',
    t4: 'Start to finish', t4d: 'Model, UI and system for the same feature, made by one person.',
    workTitle: 'Work', work1: 'My Contributions', prev: 'Previous', next: 'Next',
    navContact: 'Find me here', visits: 'Visits to this page:',
    join: 'Join the server', online: (n) => `${n} online now`, members: 'members', onlineL: 'online', onlineNow: 'Online now',
    foot: '© 2026 Braaza · UTC-3, São Paulo, Brazil', updated: 'Updated',
    helpDrag: 'Drag', helpMove: 'move', helpPinch: 'Pinch', back: 'Back', open: 'Expand', visit: 'Visit',
    pitch1: '', pitch2: 'Exclusive', pitch3: ' work, ', pitch4: 'accessible', pitch5: ' pricing.',
    resOpen: 'Free resources', resOpenShort: 'Resources', resBack: 'My work', resDownload: 'Download', resGet: 'Get it', resSoon: 'Coming soon',
    resTerms: 'Free for use only. No reselling.',
    moreTitle: 'Want more?', moreText: 'There are lots more resources on my Discord.', moreBtn: 'Get more',
    statVisits: 'Visits', statMembers: 'Members',
    dev: 'Building my career for ', and: ' and ', year: ['year', 'years'], month: ['month', 'months'],
  },
};
