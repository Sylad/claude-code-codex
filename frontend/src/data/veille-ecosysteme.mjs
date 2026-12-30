/**
 * L21 — actualités de l'écosystème Claude Code retenues par la veille, la plus récente en tête.
 * Chaque entrée est vérifiée sur sa source en ligne : `date` est la date de publication
 * (`nature: 'publie'`) ou, quand la source n'en donne pas, la date du relevé (`nature: 'releve'`).
 * `page` = clé de PAGES_REVUES (src/lib/revue-contenu.mjs) de la page mise à jour.
 * Point de départ : résumé de veille 2026-S47 (Human Coders, Korben, GeoServer), notes de version
 * de Claude Code (API GitHub releases), documentation Anthropic.
 */
import { jourParis } from '../lib/revue-contenu.mjs';

/**
 * @typedef {{ date: string, nature: 'publie' | 'releve', titre: string, texte: string,
 *   source: { label: string, href: string }, page: string }} Actualite
 */

/** @type {Actualite[]} */
export const actualites = [
  {
    date: '2026-12-30',
    nature: 'releve',
    titre: 'AINews paraît désormais chez Latent Space',
    texte: 'L’ancienne adresse news.smol.ai renvoie vers latent.space/news : la revue quotidienne de l’IA continue sous ce nom, avec cinq numéros du 22 au 30 décembre 2026.',
    source: { label: 'Latent Space — AINews', href: 'https://latent.space/news/' },
    page: 'learning',
  },
  {
    date: '2026-12-21',
    nature: 'publie',
    titre: 'Claude Opus 5.6 et Sonnet 5.6 remplacent les 5.5',
    texte: 'Un million de tokens de contexte pour les deux ; 4 $ et 20 $ par million de tokens en entrée et en sortie pour Opus 5.6, 2 $ et 10 $ pour Sonnet 5.6. Fable 5.2 et Haiku 5.5 restent les modèles courants de leur gamme.',
    source: { label: 'Anthropic — Introducing Claude Opus 5.6 and Claude Sonnet 5.6', href: 'https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6' },
    page: 'theory',
  },
  {
    date: '2026-12-21',
    nature: 'publie',
    titre: 'Claude Code 2.1.354 : Opus 5.6 et Sonnet 5.6 par défaut',
    texte: 'Sur la plupart des offres, un choix Opus 5.5 ou Sonnet 5.5 enregistré dans le compte passe en 5.6 ; un identifiant écrit dans les réglages ne bouge pas. L’effort démarre à medium et celui réglé pour les 5.5 n’est pas repris : le remettre avec /effort.',
    source: { label: 'GitHub — anthropics/claude-code v2.1.354', href: 'https://github.com/anthropics/claude-code/releases/tag/v2.1.354' },
    page: 'ecosystem',
  },
  {
    date: '2026-12-16',
    nature: 'publie',
    titre: 'Claude Code 2.1.349 : jusqu’à 64 sous-agents à la fois',
    texte: 'La limite par défaut des sous-agents simultanés d’une session passe de 20 à 64, ou 32 sur une machine de 4 Go de mémoire ou moins. Une variable d’environnement, nommée dans la note de version, fixe un autre plafond.',
    source: { label: 'GitHub — anthropics/claude-code v2.1.349', href: 'https://github.com/anthropics/claude-code/releases/tag/v2.1.349' },
    page: 'ecosystem',
  },
  {
    date: '2026-12-15',
    nature: 'publie',
    titre: 'Claude Code 2.1.348 : MEMORY.md n’est plus une consigne stricte',
    texte: 'La mémoire automatique n’est plus présentée à Claude comme des instructions à suivre à la lettre. Une règle à respecter toujours s’écrit dans CLAUDE.md.',
    source: { label: 'GitHub — anthropics/claude-code v2.1.348', href: 'https://github.com/anthropics/claude-code/releases/tag/v2.1.348' },
    page: 'theory',
  },
  {
    date: '2026-12-04',
    nature: 'publie',
    titre: 'Claude Code 2.1.337 : installer un plugin depuis une adresse git',
    texte: 'Dans le terminal, /plugin install accepte une adresse git@, https:// ou owner/repo, et le plugin sert tout de suite.',
    source: { label: 'GitHub — anthropics/claude-code v2.1.337', href: 'https://github.com/anthropics/claude-code/releases/tag/v2.1.337' },
    page: 'ecosystem',
  },
  {
    date: '2026-11-22',
    nature: 'releve',
    titre: 'Claude Fable 5.2 en tête des modèles de la documentation',
    texte: 'La page des modèles range Fable 5.2 (claude-fable-5-2) parmi les derniers modèles, à côté d’Opus 5.5, Sonnet 5.5 et Haiku 5.5, et conseille Opus 5.5 pour la plupart des usages. Ses lectures de cache coûtent 0,025 fois le prix d’entrée.',
    source: { label: 'platform.claude.com — Models overview', href: 'https://platform.claude.com/docs/en/models/overview' },
    page: 'theory',
  },
  {
    date: '2026-11-22',
    nature: 'releve',
    titre: 'Sur le radar : Omnara, alternative libre aux Managed Agents',
    texte: 'API sous licence Apache 2.0 pour déployer et faire tourner des agents en production, présentée comme l’alternative open source à Claude Managed Agents. Signalée par Human Coders le 12 novembre 2026 ; pas encore testée.',
    source: { label: 'GitHub — omnara-ai/omnara', href: 'https://github.com/omnara-ai/omnara' },
    page: 'outils',
  },
  {
    date: '2026-11-20',
    nature: 'publie',
    titre: 'Claude Code 2.1.330 : graphiques easel et /loop sur 30 jours',
    texte: 'Easel, un mod intégré, dessine des graphiques à la demande et sous les résultats de métriques MCP (désactivable dans /config). Les tâches planifiées récurrentes et /loop tournent jusqu’à 30 jours au lieu de 7, tant que leur session reste ouverte.',
    source: { label: 'GitHub — anthropics/claude-code v2.1.330', href: 'https://github.com/anthropics/claude-code/releases/tag/v2.1.330' },
    page: 'ecosystem',
  },
  {
    date: '2026-11-19',
    nature: 'publie',
    titre: 'Claude Code 2.1.329 : /tasks montre tâches planifiées, réveils et fourches',
    texte: '/tasks liste désormais les tâches planifiées de la session, les réveils de /loop, l’objectif et les fourches de la conversation. La boîte de confiance d’un dossier dit où ses hooks sont déclarés.',
    source: { label: 'GitHub — anthropics/claude-code v2.1.329', href: 'https://github.com/anthropics/claude-code/releases/tag/v2.1.329' },
    page: 'ecosystem',
  },
  {
    date: '2026-11-19',
    nature: 'publie',
    titre: 'Claude Code 2.1.328 : un hook mcp_tool en échec peut bloquer l’action',
    texte: 'Le réglage "onFailure": "block" s’applique aussi aux hooks mcp_tool, comme aux hooks commande et HTTP : un hook dont l’appel échoue bloque l’action.',
    source: { label: 'GitHub — anthropics/claude-code v2.1.328', href: 'https://github.com/anthropics/claude-code/releases/tag/v2.1.328' },
    page: 'ecosystem',
  },
  {
    date: '2026-11-17',
    nature: 'publie',
    titre: 'Claude Code 2.1.327 : claude mcp add-json lit le JSON sur l’entrée standard',
    texte: 'La commande claude mcp add-json <nom> - lit la configuration du serveur sur l’entrée standard, pour garder les jetons hors de la ligne de commande. /status liste les fichiers d’agents, skills et commandes cassés.',
    source: { label: 'GitHub — anthropics/claude-code v2.1.327', href: 'https://github.com/anthropics/claude-code/releases/tag/v2.1.327' },
    page: 'ecosystem',
  },
  {
    date: '2026-11-15',
    nature: 'publie',
    titre: 'Article : ce que coûtent vraiment les sous-agents en quota',
    texte: 'The Bearded Bear montre que sous-agents, équipes d’agents et sessions parallèles puisent dans le même quota : déléguer isole le contexte sans économiser le quota. En français.',
    source: { label: 'The Bearded Bear — Sous-agents Claude Code : leur coût réel en quota', href: 'https://the-bearded-bear.com/blog/sous-agents-claude-code-consommation-quota' },
    page: 'learning',
  },
  {
    date: '2026-11-12',
    nature: 'publie',
    titre: 'Article : un harness planificateur, générateur, évaluateur',
    texte: 'Construire un harness à trois rôles avec les sous-agents de Claude Code, et retirer chaque pièce quand un nouveau modèle n’en a plus besoin. En français.',
    source: { label: 'The Bearded Bear — Harness agentique Claude Code', href: 'https://the-bearded-bear.com/blog/harness-agentique-claude-code-planner-generateur-evaluateur' },
    page: 'learning',
  },

];

/** Garde du build : dates valides, aucune dans le futur (jour de Paris), ordre décroissant. @param {Date} maintenant */
export function verifierActualites(maintenant) {
  const aujourdhui = jourParis(maintenant);
  let avant = '9999-12-31';
  for (const a of actualites) {
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(a.date) && new Date(`${a.date}T12:00:00Z`).toISOString().slice(0, 10) === a.date;
    if (!ok) throw new Error(`actualité « ${a.titre} » : date invalide ${a.date}`);
    if (a.date > aujourdhui) throw new Error(`actualité « ${a.titre} » : date dans le futur (${a.date})`);
    if (a.date > avant) throw new Error(`actualité « ${a.titre} » : ordre non décroissant`);
    if (!a.source?.href?.startsWith('https://')) throw new Error(`actualité « ${a.titre} » : source absente`);
    avant = a.date;
  }
}
