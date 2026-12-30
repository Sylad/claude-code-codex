import type { BookEntry } from "@/lib/livre-de-bord";
import { CADENCE, CHANGELOG, TOOLS_TESTED } from "./livre-de-bord-sources.ts";

/** Livre de bord, semaines 45 à 51 de 2026 (L144) : à part pour garder chaque fichier sous 400 lignes. */
export const ENTRIES_W45_W51: BookEntry[] = [
  {
    semaine: "2026-W51",
    date: "2026-12-19",
    resume:
      "cadence publie sa version 3.3.0. La semaine a surtout servi à régler nos propres contrôles : des revues devenues trop sévères, une question restée sans réponse, un plan trop gros pour nos outils. Un seul outil tiers testé.",
    appris: [
      {
        titre: "Revues devenues trop sévères : 8 % de travaux jugés conformes, contre 72 % avant",
        texte:
          "Depuis le 10 décembre, 8 % des revues automatiques jugeaient le travail conforme, contre 72 % avant. L'écart a été vu le 16 à 17 h 47.\n\nLa 3.3.0 change la règle de la revue : un défaut y est majeur s'il est introduit par le travail relu, visible en usage normal et prouvé. Elle suit aussi les défauts majeurs d'une passe à la suivante.",
        liens: [CHANGELOG],
      },
      {
        titre: "Une question de l'agent a attendu 1 h 50 sans réponse",
        texte:
          "Le 16 décembre, une question posée pendant un travail est restée 1 h 50 sans réponse. Dans la 3.3.0, la page de suivi de cadence porte une icône grise à côté de son titre. Elle compte les travaux qui attendent une réponse ou un quota. Sa bulle liste ces travaux et donne la commande pour répondre à une question.",
        liens: [{ label: "La page de suivi de cadence", href: `${CADENCE}/blob/main/docs/salle.md` }],
      },
      {
        titre: "Un plan de plus de 1 Mo a fait tomber nos commandes",
        texte:
          "La commande npm run service de cadence s'est arrêtée le 17 décembre à 15 h 05 sur l'erreur « spawnSync git ENOBUFS ». Dans un appel synchrone, Node garde par défaut 1 Mio de la sortie du programme lancé : c'est son tampon. Le plan avait dépassé cette taille. La 3.3.0 ajoute une fonction qui lance git avec un tampon de 1 Gio. Son journal des versions annonce un test qui échoue si un appel à git sans taille de tampon revient.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Un signe de vie toutes les 10 minutes pour les travaux en arrière-plan",
        texte:
          "Dans la 3.3.0, un travail lancé en arrière-plan écrit une ligne dans son journal au départ, puis toutes les 10 minutes. La ligne donne l'état, le dernier commit et la commande en cours avec sa durée.",
        liens: [CHANGELOG],
      },
      {
        titre: "La revue d'écran mesure la place donnée à la figure principale",
        texte:
          "Un schéma d'environ 350 px de haut, dans un panneau de 2 000 px de large, avait été jugé lisible. Dans la 3.3.0, la revue demande que la figure principale couvre au moins la moitié de son cadre, à la plus grande largeur. Ses largeurs par défaut passent de deux à trois : 390, 1 440 et 1 920 px.",
        liens: [CHANGELOG],
      },
    ],
    teste: [
      {
        titre: "Modern Web Guidance : à surveiller, rien à installer",
        texte:
          "Ce skill donne à l'agent 214 guides de bonnes pratiques pour le Web. Son éditeur annonce, sur son propre banc, 54 % de réussite sans guide et 94 % avec. Nous l'avons essayé sur deux tâches : l'agent ne l'a appelé sur aucune des deux. Sur la première, notre test passe avec comme sans lui. Seul coût mesuré : 696 jetons par session.",
        liens: [{ label: "Modern Web Guidance", href: "/case-studies#outil-modern-web-guidance" }],
      },
    ],
  },
  {
    semaine: "2026-W50",
    date: "2026-12-13",
    resume:
      "cadence passe de 3.1.0 à 3.2.1, avec une page locale qui montre les travaux en cours. Trois faits sur nos contrôles : un test qui dépendait de la machine, un banc complet rouge après 5 h 26, une liste écrasée à 8 px derrière un contrôle vert.",
    appris: [
      {
        titre: "Une version jamais publiée, à cause d'un test qui dépendait de la machine",
        texte:
          "La 3.2.0 n'est pas arrivée sur npm. Sur GitHub, l'outil de test Vitest, lancé par l'un de nos tests, ajoute un rapport à sa sortie. La publication de la 3.2.0 a échoué sur ce texte. La 3.2.1 contient le même code. Elle corrige ce test, qui dépendait de la variable GITHUB_ACTIONS.",
        liens: [CHANGELOG],
      },
      {
        titre: "Le banc d'essai complet a fini rouge après 5 h 26 et environ 26 $",
        texte:
          "Lancé le 13 décembre à 17 h 19, il s'est terminé rouge à 22 h 45. Les 26 $ environ sont des crédits payants.",
      },
      {
        titre: "Avec des barres de défilement classiques, une liste tombait à 8 px",
        texte:
          "Le 4 décembre, un contrôle d'écran était vert, 52 points sur 52. Dans une fenêtre de 780 px sur 320, avec des barres classiques, la liste était écrasée à 8 px. Le navigateur du contrôle n'affichait pas ces barres. La 3.1.0 ajoute l'option --barres à la commande cadence sondes. Ses deux agents de revue font une passe avec ces barres et une sans.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Une page locale qui montre les travaux en cours",
        texte:
          "La 3.2.0 ajoute la commande cadence salle. Elle sert une page sur la machine où on la lance, avec ses polices dans le paquet. La page montre les travaux en vol, machine par machine. Sans réglage, elle montre la machine locale. Une machine distante se déclare : la page la lit alors par ssh, par un fichier ou par une commande.",
        liens: [{ label: "La page de suivi de cadence", href: `${CADENCE}/blob/main/docs/salle.md` }],
      },
      {
        titre: "Dire aussi ce qui ne doit pas arriver",
        texte:
          "Depuis la 3.1.0, la commande cadence spec check refuse une fiche neuve qui n'a pas de critère négatif. Elle avertit seulement si la fiche a été enregistrée avant le 7 décembre, ou si la copie du dépôt n'a pas l'historique qui le dirait. Sur six défauts passés entre les mailles, deux auraient été arrêtés ainsi. La base est étroite, et la mesure le dit.",
        liens: [{ label: "Les fiches de cadence", href: `${CADENCE}/blob/main/docs/spec.md` }],
      },
      {
        titre: "Les refus de revue restent dans le plan",
        texte:
          "Le 11 décembre, un travail refusé trois fois en revue est reparti avec le modèle par défaut, au lieu de passer à un modèle plus fort. Le plan avait gardé une revue sur trois : la dernière remplaçait les autres. Depuis la 3.2.0, un refus remplacé par un nouveau verdict reste dans le plan.",
        liens: [CHANGELOG],
      },
    ],
    teste: [
      {
        titre: "Pas de nouveau verdict cette semaine",
        texte: "Aucun outil tiers n'a passé le protocole /test-tool entre le 7 et le 13 décembre.",
        liens: [TOOLS_TESTED],
      },
    ],
  },
  {
    semaine: "2026-W49",
    date: "2026-12-06",
    resume:
      "cadence passe en 3.0.0 et retire son ancien mode de travail par vagues. Sur ce site, les liens du haut de page restent accessibles avec un texte agrandi. Dix outils tiers ont reçu un verdict.",
    appris: [
      {
        titre: "Un verrou oublié a fait attendre 29 minutes de travail déjà payé",
        texte:
          "Le 30 novembre, un fichier de verrou de git était resté, vide, sans git vivant. L'intégration d'un travail terminé a été refusée : 0,94 $ et 29 minutes de travail sont restés en attente. Depuis la 3.0.0, sous Linux, cadence retire ce verrou s'il est vide, vieux de plus de 2 minutes et tenu par aucun git vivant. Sur un système sans la liste des processus de Linux, comme macOS, la 3.0.0 le laisse en place.",
        liens: [CHANGELOG],
      },
      {
        titre: "Avec le texte agrandi à 200 %, des liens du haut de page sortaient de l'écran",
        texte:
          "Sur un écran de 1 440 px, « Guides », « Ressources » et « Nouveautés » devenaient impossibles à atteindre. La barre mesure maintenant sa place et cède au bouton du menu quand ses liens ne tiennent pas sur une ligne.",
        liens: [{ label: "Nouveautés du site", href: "/nouveautes" }],
      },
    ],
    fabrique: [
      {
        titre: "cadence 3.0.0 : l'ancien mode par vagues est retiré",
        texte:
          "La 3.0.0 retire le mode par vagues ; la commande cadence run reste. Le plan du retrait comptait 892 cas de test à réécrire. Un réglage change de nom, et la commande cadence migrate le convertit. La 3.0.0 lit encore l'ancien nom, avec un avertissement ; la 3.1.0 le refuse.",
        liens: [CHANGELOG],
      },
      {
        titre: "Un essai d'environ 20 minutes avant le banc complet",
        texte:
          "Dans la 3.0.0, un essai court précède le banc complet. Il cherche seulement les échecs qui touchent tout le banc.",
        liens: [CHANGELOG],
      },
    ],
    teste: [
      {
        titre: "Superpowers adopté ; vercel-labs/skills adopté sous conditions",
        texte:
          "Les deux ont une télémétrie active par défaut, à couper avant usage. Autre piège du second : sa commande d'ajout ignore l'option d'essai à blanc.",
        liens: [
          { label: "Superpowers", href: "/case-studies#outil-superpowers" },
          { label: "vercel-labs/skills", href: "/case-studies#outil-vercel-skills" },
        ],
      },
      {
        titre: "Deux idées reprises, sans installer l'outil",
        texte:
          "Elephant-Goldfish fait relire un document par une session qui n'a rien vu du travail : quatre décisions manquantes trouvées en 21 secondes, pour 0,51 $. Ponytail pousse l'agent à écrire moins : 29 % de code en moins dans notre essai, pour 53 % annoncés, mais aussi quatre tests au lieu de huit.",
        liens: [
          { label: "Elephant-Goldfish", href: "/case-studies#outil-elephant-goldfish-model" },
          { label: "Ponytail", href: "/case-studies#outil-ponytail" },
        ],
      },
      {
        titre: "Six outils écartés, dont trois à surveiller",
        texte:
          "À surveiller : la bibliothèque d'interface de Vercel, son pilote d'applications de bureau, et SkillSpector, dont les 27 alertes hautes ou moyennes ne cachaient aucune vraie faille. Écartés : Native, claude-code-setup et Harness, dont nous n'avons pas vérifié le gain annoncé de 60 %.",
        liens: [
          { label: "Vercel UI", href: "/case-studies#outil-vercel-ui" },
          { label: "agent-desktop", href: "/case-studies#outil-vercel-agent-desktop" },
          { label: "SkillSpector", href: "/case-studies#outil-skillspector" },
          { label: "Native", href: "/case-studies#outil-vercel-native" },
          { label: "claude-code-setup", href: "/case-studies#outil-claude-code-setup" },
          { label: "Harness", href: "/case-studies#outil-revfactory-harness" },
        ],
      },
    ],
  },
  {
    semaine: "2026-W48",
    date: "2026-11-29",
    resume:
      "Trois versions de cadence, de 2.0.19 à 2.0.21, pour des sessions plus légères et des phrases plus courtes. Ce site ouvre un guide pour démarrer un projet et sa première page en anglais. Sept outils tiers ont reçu un verdict.",
    appris: [
      {
        titre: "Sur la branche principale, un contrôle de qualité se comparait à lui-même",
        texte:
          "Dans l'intégration continue de cadence, un envoi sur la branche principale était comparé à lui-même. Une mesure dégradée, commitée avec sa base relevée à la main, passait. Depuis la 2.0.20, le contrôle compare au dernier commit de la branche dont les tests ont réussi.",
        liens: [CHANGELOG],
      },
      {
        titre: "Un banc d'essai a refusé de partir, sans le dire",
        texte:
          "Le samedi 21 novembre, le code compilé était plus ancien que ses sources et le banc complet a été refusé, sans message. Depuis la 2.0.19, le banc complet recompile ce code lui-même. S'il ne mesure rien, il écrit la cause dans un fichier, et la commande d'état du banc l'affiche en avertissement.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Des sessions qui partent avec 25 000 jetons au lieu de 70 000",
        texte:
          "Dans la 2.0.20, le contexte de départ d'une session de cadence run passe d'environ 70 000 à 25 000 jetons, au premier appel. La mesure vient de sessions réelles, avec le modèle Opus. La session écarte les consignes des dossiers placés au-dessus du dépôt, et les skills de l'utilisateur que ne nomment ni la demande, ni la consigne du travail, ni un fichier CLAUDE.md gardé.",
        liens: [CHANGELOG],
      },
      {
        titre: "Un contrôle des phrases trop longues",
        texte:
          "Le 23 novembre, les vingt Nouveautés de cadence comptaient en moyenne 24,9 mots par phrase. La 2.0.19 ajoute la commande cadence ecriture. Elle signale une phrase de plus de 25 mots et le passif, y compris le passif nié avec élision, comme « n'est pas livré ».",
        liens: [CHANGELOG],
      },
      {
        titre: "Un guide pour bien commencer un projet, et une première page en anglais",
        texte:
          "Le guide donne la liste du premier jour et six habitudes pour ménager les jetons. L'étude de cas cadence est la première page traduite. Les autres pages sont servies sous une adresse anglaise avec leur texte français et un bandeau qui le dit.",
        liens: [
          { label: "Nouveau projet : bien commencer", href: "/nouveau-projet" },
          { label: "Étude de cas cadence", href: "/case-studies/cadence" },
        ],
      },
    ],
    teste: [
      {
        titre: "Unslop et Hallmark : l'idée reprise, l'outil laissé de côté",
        texte:
          "Unslop liste les signes d'une interface faite sans soin par une IA, avec le correctif de chacun : nous gardons l'idée de la liste. Hallmark a refusé 22 points sur l'une de nos études, presque tous affaire de goût. Nous en gardons l'inventaire d'une page avant et après sa refonte.",
        liens: [
          { label: "Unslop", href: "/case-studies#outil-unslop" },
          { label: "Hallmark", href: "/case-studies#outil-hallmark" },
        ],
      },
      {
        titre: "Quatre outils à surveiller, un écarté",
        texte:
          "ECC réunit 72 agents et 328 skills : son noyau coûte environ 21 000 jetons par session. Impeccable applique 62 règles de design, dont la moitié relève du goût. agent-browser et OpenJarvis attendent un besoin ou une mesure. treg est écarté sans installation : il envoie des statistiques dès l'installation et demande un compte prépayé.",
        liens: [
          { label: "ECC", href: "/case-studies#outil-ecc" },
          { label: "Impeccable", href: "/case-studies#outil-impeccable" },
          { label: "agent-browser", href: "/case-studies#outil-agent-browser" },
          { label: "OpenJarvis", href: "/case-studies#outil-openjarvis" },
          { label: "treg", href: "/case-studies#outil-treg" },
        ],
      },
    ],
  },
  {
    semaine: "2026-W47",
    date: "2026-11-22",
    resume:
      "Huit versions de cadence, de 2.0.11 à 2.0.18. Le fil de la semaine : voir un défaut plus tôt, et savoir exactement ce qu'on a mesuré. Ce site gagne une page « Pourquoi cadence » et des textes orange enfin lisibles.",
    appris: [
      {
        titre: "Une phrase de documentation a fait baisser une note, vue 7 heures trop tard",
        texte:
          "L'évaluation est tombée à 0,83, puis à 0,67, et a arrêté la publication de la 2.0.12 le 16 novembre. Le travail en cause était clos depuis 7 heures. Depuis la 2.0.13, la clôture refuse un travail qui touche un fichier couvert par une évaluation, tant que ses cas n'ont pas de verdict vert.",
        liens: [CHANGELOG],
      },
      {
        titre: "Deux travaux bloqués 21 et 55 minutes par une commande en arrière-plan",
        texte:
          "Le 17 novembre, la commande était finie et la session, lancée sans écran, l'attendait encore. Depuis la 2.0.14, cadence refuse l'arrière-plan dans les sessions de ses travaux. Le refus demande de lancer la commande au premier plan, avec un délai limite.",
        liens: [CHANGELOG],
      },
      {
        titre: "Le nom court « fable » a changé de modèle le 9 novembre",
        texte:
          "Le changement est venu avec la version 2.1.321 de Claude Code. Depuis la 2.0.13, le banc d'essai et la commande cadence run notent l'identifiant exact du modèle, lu dans la sortie des sessions.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Une page « Pourquoi cadence »",
        texte:
          "Elle part de cinq besoins, avec des preuves datées. Elle dit aussi ce que les mesures ne prouvent pas.",
        liens: [{ label: "Pourquoi cadence", href: "/case-studies/pourquoi-cadence" }],
      },
      {
        titre: "Les textes orange du site sont redevenus lisibles",
        texte:
          "Au pire endroit, là où l'image de fond est la plus claire, le contraste tombait à 2,5 contre 1. Le minimum recommandé est de 4,5. Un voile plus dense en haut de l'écran le porte à 5,2, et un test mesure maintenant ce contraste.",
        liens: [{ label: "Nouveautés du site", href: "/nouveautes" }],
      },
    ],
    teste: [
      {
        titre: "L'audit de sécurité de Cloudflare : adopté, à la demande",
        texte:
          "Il a trouvé sur ce site une vraie faille moyenne, encore sans effet, avec deux agents et environ 210 000 jetons. Nous le gardons projet par projet, pour examiner une surface précise.",
        liens: [{ label: "Cloudflare security-audit", href: "/case-studies#outil-cloudflare-security-audit" }],
      },
      {
        titre: "Kodza : à surveiller, rien à installer",
        texte:
          "Ce catalogue de 271 composants d'interface se branche sur l'agent. Sa recherche ne comprend que l'anglais, et ses consignes ajoutent environ 5 400 caractères à chaque session. Pour un composant précis, sa page suffit.",
        liens: [{ label: "Kodza", href: "/case-studies#outil-kodza" }],
      },
    ],
  },
  {
    semaine: "2026-W46",
    date: "2026-11-15",
    resume:
      "cadence passe en 2.0 : onze versions, de 2.0.0 à 2.0.10. Les deux premières étaient cassées. La semaine a servi à essayer le paquet avant de le publier et à rendre les mesures plus justes.",
    appris: [
      {
        titre: "Dix versions cassées du 28 octobre au 10 novembre, dont 2.0.0 et 2.0.1",
        texte:
          "Depuis la 2.0.3, la commande cadence release fabrique le paquet, l'installe dans un dossier vide et lance quelques commandes. Rejoué sur la 2.0.1, ce contrôle la refuse. Sur la 2.0.2, il passe en 10 secondes environ. Sept des dix versions ont cassé dans l'intégration continue de la publication, que cet essai ne voit pas : la 2.0.3 la rejoue aussi avant l'étiquette de version.",
        liens: [{ label: "Publier une version de cadence", href: `${CADENCE}/blob/main/docs/releasing.md` }],
      },
      {
        titre: "Un journal des versions partagé a coûté 80 minutes sur 970",
        texte:
          "Le 7 novembre, une série de travaux a perdu ces 80 minutes : sept conflits, treize contrôles rejoués. Les travaux ajoutaient leur ligne au même endroit du même fichier. Depuis la 2.0.4, un travail écrit son entrée dans un fichier à part, et la commande de publication assemble ces fichiers.",
        liens: [{ label: "Publier une version de cadence", href: `${CADENCE}/blob/main/docs/releasing.md` }],
      },
      {
        titre: "Notre règle de temps signalait en rouge quatre passages sur neuf, à tort",
        texte:
          "Dans ces quatre passages, les deux côtés comparés étaient identiques. Depuis la 2.0.10, la règle de temps tient compte du bruit propre à un banc : la médiane de ses trois dernières comparaisons entre deux côtés identiques. Une comparaison compte pendant 14 jours.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Trois niveaux de banc d'essai, selon l'enjeu",
        texte:
          "La 2.0.5 ajoute deux bancs sans juge IA : l'un d'environ 8 minutes, l'autre d'environ 30 minutes. Dans cette version, ils n'autorisent ni ne bloquent une publication. Le banc complet, avec juges, reste le garde de la publication.",
        liens: [CHANGELOG],
      },
      {
        titre: "La branche principale est protégée pendant qu'un agent y travaille",
        texte:
          "Un commit posé sur la branche pendant un travail le faisait échouer à la fin : au moins douze fois entre le 26 octobre et le 6 novembre. Depuis la 2.0.3, un tel commit est refusé avec la marche à suivre. Les ajouts, les notes et les clôtures de lots (raf add, raf note et raf done) vont dans un fichier d'attente, appliqué quand le travail rend le dépôt.",
        liens: [CHANGELOG],
      },
    ],
    teste: [
      {
        titre: "Pas de nouveau verdict cette semaine",
        texte: "Aucun outil tiers n'a passé le protocole /test-tool entre le 9 et le 15 novembre.",
        liens: [TOOLS_TESTED],
      },
    ],
  },
  {
    semaine: "2026-W45",
    date: "2026-11-07",
    resume:
      "Trente versions de cadence, de 1.37 à 1.62. La semaine a surtout chassé les attentes : contrôles joués deux fois, files muettes, travaux qui se bloquent l'un l'autre. Deux skills de design testés, un seul adopté.",
    appris: [
      {
        titre: "Le même contrôle joué deux fois : 33 minutes perdues sur cinq travaux",
        texte:
          "Dans une série de cinq travaux, la recherche de cas limites avait modifié le code, et le contrôle était reparti. Depuis la 1.62.1, cette recherche passe juste après l'écriture. Le contrôle se joue ensuite une fois, entre l'écriture et la revue.",
        liens: [CHANGELOG],
      },
      {
        titre: "Deux attentes de plus de 18 minutes, sans une ligne au journal",
        texte:
          "Le travail attendait une place de session : 18,6 puis 18,7 minutes. Depuis la 1.62.0, une attente de plus de 10 secondes écrit une ligne qui nomme ce qui la retient.",
        liens: [CHANGELOG],
      },
      {
        titre: "Une limite de temps dans un test a fait échouer la publication de la 1.62.0",
        texte:
          "Le test bornait la durée d'une fonction, et la machine de publication a dépassé la borne. La 1.62.1 rend cette fonction plus rapide et retire la borne. Son journal des versions dit qu'il n'en reste pas d'autre dans la suite de tests.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Un guide des notions de cadence, écrit pour une personne",
        texte:
          "Plan, session, contrôle, revue, livraison : le guide présente ces notions dans l'ordre où on les rencontre, avec quatre figures et un glossaire.",
        liens: [{ label: "Les notions de cadence", href: `${CADENCE}/blob/main/docs/concepts.md` }],
      },
      {
        titre: "Un bouton Pause qui ne figeait rien, retiré de 1 468 pages",
        texte:
          "Sur evatosorus, notre encyclopédie des espèces du Mésozoïque, le bouton s'affichait sur 1 468 des 1 511 fiches d'espèces sans rien à mettre en pause. Il n'apparaît plus que sur les fiches qui ont une vidéo.",
        liens: [{ label: "Étude de cas evatosorus", href: "/case-studies/evatosorus" }],
      },
    ],
    teste: [
      {
        titre: "Apple Design d'Emil Kowalski : adopté pour les gestes et les animations",
        texte:
          "Essayé sur un tiroir et un curseur, il a signalé un curseur qui ne suit pas le pointeur et l'absence de réglage pour les animations réduites. Quatre échanges, environ 0,30 $. Il complète une revue centrée sur l'accessibilité, muette sur le mouvement.",
        liens: [{ label: "Apple Design (Emil Kowalski)", href: "/case-studies#outil-emilkowalski-apple-design" }],
      },
      {
        titre: "L'autre skill Apple Design : écarté",
        texte:
          "Il recopie 123 pages des règles d'Apple, sans licence, et a reconnu ne pas avoir ouvert ses propres pages de référence. Sa revue était pourtant juste, avec deux contrastes trop faibles bien relevés.",
        liens: [{ label: "Apple Design (dickwu)", href: "/case-studies#outil-apple-design-skill" }],
      },
    ],
  },
];
