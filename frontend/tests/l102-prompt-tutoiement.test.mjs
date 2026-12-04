// L102 — les résumés de /learning sont écrits par le batch hebdo (scripts/lib/claude.ts) et publiés tels quels :
// c'est le site qui parle, et le site tutoie (L18). Le prompt envoyé au modèle doit donc DEMANDER le tutoiement
// (et proscrire le vouvoiement), pas seulement se taire ou réclamer un texte impersonnel. Le SDK d'Anthropic est
// remplacé par un module vide : ni clé, ni réseau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { withViteSsr } from './lib/vite-ssr.mjs';

const MODULE = fileURLToPath(new URL('../../scripts/lib/claude.ts', import.meta.url));

const sdkFactice = {
  name: 'sdk-anthropic-factice',
  enforce: 'pre',
  resolveId: (id) => (id === '@anthropic-ai/sdk' ? '\0sdk-factice' : null),
  load: (id) => (id === '\0sdk-factice' ? 'export default class Anthropic {}' : null),
};

test('L102 — le prompt du batch Learning demande le tutoiement et proscrit le vouvoiement', async () => {
  const { SYSTEM, PROMPT_TEMPLATE } = await withViteSsr([sdkFactice], (load) => load(MODULE));
  const prompt = `${SYSTEM}\n${PROMPT_TEMPLATE('Titre', 'source', 'Contenu')}`;
  assert.match(prompt, /tutoi/i, 'le prompt ne demande pas le tutoiement');
  assert.match(prompt, /jamais[^.\n]*vous/i, 'le prompt ne proscrit pas le vouvoiement');
  assert.doesNotMatch(prompt, /impersonnel/i, 'le prompt réclame un texte impersonnel');
  // Exemples donnés au modèle : les formes tutoyées attendues.
  for (const forme of ['tes données', 'Utilise']) assert.ok(prompt.includes(forme), `exemple « ${forme} » absent`);
});
