// L92 — la transformation de la construction (src/lib/ponctuation-haute.mjs) : insécable devant « : »,
// fine insécable devant « ; ? ! », hors code et hors source de schéma. Le rendu (aucun signe seul en tête de
// ligne) est jugé à part, sans cette règle : tests/l92-ponctuation-haute.e2e.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lierPonctuationHaute, lierPonctuationHauteHtml } from '../src/lib/ponctuation-haute.mjs';

const NBSP = '\u00A0';
const FINE = '\u202F';

test('l\'espace devant « : » devient une insécable, devant « ; ? ! » une fine insécable', () => {
  assert.equal(lierPonctuationHaute('Note : oui ; non ? si !'), `Note${NBSP}: oui${FINE}; non${FINE}? si${FINE}!`);
  // Plusieurs espaces ou un passage à la ligne du source : une seule insécable.
  assert.equal(lierPonctuationHaute('Pourquoi  \n  ?'), `Pourquoi${FINE}?`);
  // Sans espace, rien ne change (anglais, adresses, heures).
  for (const t of ['Why? Because: it works!', 'https://x.dev/?q=1', '12:30', 'a;b']) assert.equal(lierPonctuationHaute(t), t);
  // Déjà insécable : inchangé ; la transformation est idempotente.
  const fait = lierPonctuationHaute('A : b ? c');
  assert.equal(lierPonctuationHaute(fait), fait);
});

test('dans une page : texte et attributs, jamais le code, les scripts, les styles ni les commentaires', () => {
  const html = [
    '<p title="Tableau : coûts">Coût : 3 € ; <strong>vraiment</strong> ?</p>',
    '<pre>a ? b : c</pre><code>cmd ; autre</code><kbd>Ctrl ;</kbd><samp>x :</samp>',
    '<script>const a = b ? c : d;</script><style>a :hover { }</style><!-- note : rien --><textarea>x ?</textarea>',
  ].join('');
  const out = lierPonctuationHauteHtml(html);
  assert.ok(out.includes(`title="Tableau${NBSP}: coûts"`), out);
  assert.ok(out.includes(`Coût${NBSP}: 3 €${FINE}; <strong>vraiment</strong>${FINE}?`), out);
  for (const intact of ['<pre>a ? b : c</pre>', '<code>cmd ; autre</code>', '<kbd>Ctrl ;</kbd>', '<samp>x :</samp>',
    '<script>const a = b ? c : d;</script>', '<style>a :hover { }</style>', '<!-- note : rien -->', '<textarea>x ?</textarea>']) {
    assert.ok(out.includes(intact), `${intact} modifié : ${out}`);
  }
});

test('le signe qui suit un élément en ligne s\'y lie ; une espace en tête de bloc reste ordinaire', () => {
  assert.equal(lierPonctuationHauteHtml('<p><code>npm test</code> : vert</p>'), `<p><code>npm test</code>${NBSP}: vert</p>`);
  assert.equal(lierPonctuationHauteHtml('<p><a href="/x">lien</a> ?</p>'), `<p><a href="/x">lien</a>${FINE}?</p>`);
  // En tête d'un bloc ou après un <br>, une insécable s'afficherait : rien ne change.
  for (const t of ['<td> ?</td>', '<p>\n  : suite</p>', '<p>a<br> : b</p>', '</li>\n<li> ! x</li>']) {
    assert.equal(lierPonctuationHauteHtml(t), t);
  }
});

test('propriétés d\'un îlot : le texte reçoit l\'insécable, la source d\'un schéma Mermaid reste intacte', () => {
  const props = '{&quot;definition&quot;:[0,&quot;sequenceDiagram\\n  A-&gt;&gt;B: ok ?\\n  Note over B: \\&quot;x : y\\&quot;&quot;],&quot;caption&quot;:[0,&quot;Flux : A puis B&quot;]}';
  const out = lierPonctuationHauteHtml(`<astro-island props="${props}"></astro-island>`);
  assert.ok(out.includes('A-&gt;&gt;B: ok ?\\n  Note over B: \\&quot;x : y\\&quot;&quot;]'), out);
  assert.ok(out.includes(`Flux${NBSP}: A puis B`), out);
});

test('le middleware de la construction applique la transformation à toute page HTML', () => {
  const src = readFileSync(new URL('../src/middleware.ts', import.meta.url), 'utf8');
  assert.match(src, /lierPonctuationHauteHtml\(lierJourMoisHtml\(/);
});

// ── L132 (revue Codex du 03-12 sur L92) ──────────────────────────────────────────────────────────────────

test('L132 : une URL d\'attribut (href, src, srcset, action) garde son espace avant « : » et sa cible', () => {
  const html = '<p><a href="/plan : étape/">Plan : étape</a><img src="/captures/Plan : étape.png" alt="Plan : étape">'
    + '<img srcset="/a : b.png 1x, /a : b@2x.png 2x"><form action="/envoi ?x"></form></p>';
  const out = lierPonctuationHauteHtml(html);
  for (const intact of ['href="/plan : étape/"', 'src="/captures/Plan : étape.png"', 'srcset="/a : b.png 1x, /a : b@2x.png 2x"',
    'action="/envoi ?x"']) {
    assert.ok(out.includes(intact), `${intact} modifié : ${out}`);
  }
  // Le texte et le alt, eux, prennent l'insécable.
  assert.ok(out.includes(`>Plan${NBSP}: étape</a>`), out);
  assert.ok(out.includes(`alt="Plan${NBSP}: étape"`), out);
  // La cible demandée au navigateur est celle de la source (%20, jamais %C2%A0).
  const src = /src="([^"]+)"/.exec(out)[1];
  assert.equal(new URL(src, 'https://x.dev').pathname, '/captures/Plan%20:%20%C3%A9tape.png');
});

test('L132 : la commande copiable d\'EcosystemCatalog (propriété install d\'un îlot) reste telle quelle', () => {
  const props = '{&quot;entries&quot;:[1,[[0,{&quot;name&quot;:[0,&quot;Claude Code : CLI&quot;],'
    + '&quot;install&quot;:[0,&quot;npm install -g @anthropic-ai/claude-code ; claude --version&quot;]}]]]}';
  const out = lierPonctuationHauteHtml(`<astro-island props="${props}"></astro-island>`);
  assert.ok(out.includes('&quot;npm install -g @anthropic-ai/claude-code ; claude --version&quot;'), out);
  // Le texte affiché à côté reste lié.
  assert.ok(out.includes(`Claude Code${NBSP}: CLI`), out);
  // Le composant copie bien entry.install, la valeur que l'on protège.
  const vue = readFileSync(new URL('../src/components/site/EcosystemCatalog.vue', import.meta.url), 'utf8');
  assert.match(vue, /clipboard\.writeText\(entry\.install\)/);
});

test('L132 : un <code> imbriqué ne ferme pas la partie protégée avant la vraie fin', () => {
  const html = '<p><code>a <code>b</code> ?? c : d</code> suite : oui</p><pre><code>x</code> ; y ?</pre> fin ?';
  const out = lierPonctuationHauteHtml(html);
  assert.ok(out.includes('<code>a <code>b</code> ?? c : d</code>'), out);
  assert.ok(out.includes('<pre><code>x</code> ; y ?</pre>'), out);
  // Après la vraie fermeture, le texte est traité.
  assert.ok(out.includes(`suite${NBSP}: oui`), out);
  assert.ok(out.includes(`fin${FINE}?`), out);
});

test('L132 : un commentaire HTML entre le mot et le signe n\'empêche pas la liaison', () => {
  assert.equal(lierPonctuationHauteHtml('<p>Pourquoi<!-- repère --> ?</p>'), `<p>Pourquoi<!-- repère -->${FINE}?</p>`);
  assert.equal(lierPonctuationHauteHtml('<p><em>Note</em><!-- x --> : oui</p>'), `<p><em>Note</em><!-- x -->${NBSP}: oui</p>`);
  // En tête de bloc, le commentaire ne crée pas de mot : l'espace reste ordinaire.
  for (const t of ['<p><!-- x --> ?</p>', '<td>\n<!-- x -->\n : b</td>']) assert.equal(lierPonctuationHauteHtml(t), t);
});
