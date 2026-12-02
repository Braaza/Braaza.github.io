// © 2025-2026 Braaza. Todos os direitos reservados / All rights reserved (ver LICENSE).
// Atualiza o stats.json: visitas dos jogos (placeId) e membros dos grupos (groupId) do Roblox.
// Roda sozinho todo dia pelo GitHub (ver .github/workflows/stats.yml), ou à mão: node scripts/stats.mjs
// Ele lê os placeId e groupId que estão em dados.js: pra adicionar, é só pôr lá.
import { readFileSync, writeFileSync } from 'node:fs';

const dados = readFileSync('dados.js', 'utf8');
const ids = (k) => [...new Set([...dados.matchAll(new RegExp(k + ':\\s*(\\d+)', 'g'))].map((m) => m[1]))];
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); };

let old = {};
try { old = JSON.parse(readFileSync('stats.json', 'utf8')); } catch {}
const out = {};
const tryKey = async (key, fn) => {
  try { out[key] = await fn(); console.log(key, out[key]); }
  catch (e) { console.log('falhou', key, e.message); if (old[key]) out[key] = old[key]; } // Roblox falhou: mantém o de antes
};
for (const id of ids('placeId')) await tryKey('place:' + id, async () => {
  const { universeId } = await get(`https://apis.roblox.com/universes/v1/places/${id}/universe`);
  const g = (await get(`https://games.roblox.com/v1/games?universeIds=${universeId}`)).data[0];
  return { visits: g.visits, playing: g.playing };
});
for (const id of ids('groupId')) await tryKey('group:' + id, async () => ({ members: (await get(`https://groups.roblox.com/v1/groups/${id}`)).memberCount }));
writeFileSync('stats.json', JSON.stringify(out, null, 2) + '\n');
