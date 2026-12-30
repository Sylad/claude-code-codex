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
        titre: "Des revues trop sévères ne protègent plus : 8 % de travaux jugés conformes, contre 72 % avant",
        texte:
          "Depuis le 10 décembre, presque chaque revue automatique renvoyait le travail en correction. L'écart a été vu le 16.\n\nUn défaut n'est désormais majeur que s'il est introduit par le travail relu, visible en usage normal et prouvé. Les défauts majeurs sont suivis d'une passe à l'autre.",
        liens: [CHANGELOG],
      },
      {
        titre: "Une question de l'agent a attendu 1 h 50 sans réponse",
        texte:
          "Un agent qui travaille seul s'arrête quand il a besoin d'une décision, et il attend. La même semaine, la page de suivi de cadence a changé sa façon de montrer ces questions : une icône à côté du titre les compte. Sa bulle donne le texte de chacune et la commande pour y répondre.",
        liens: [{ label: "La page de suivi de cadence", href: `${CADENCE}/blob/main/docs/salle.md` }],
      },
      {
        titre: "Un plan de plus de 1 Mo a fait tomber nos commandes",
        texte:
          "Par défaut, Node ne garde que 1 Mio de la sortie d'un programme qu'il lance. Le plan a dépassé cette taille et la lecture par git a échoué. Tous les appels à git passent maintenant par une seule fonction, avec une limite de 1 Gio. Un test échoue si un appel sans limite explicite revient.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Un signe de vie toutes les 10 minutes pour les travaux en arrière-plan",
        texte:
          "Le journal d'un travail lancé en arrière-plan ne disait plus rien après le départ. Il note maintenant toutes les 10 minutes l'état, le dernier commit et la commande en cours avec sa durée.",
        liens: [CHANGELOG],
      },
      {
        titre: "La revue d'écran mesure la place donnée à la figure principale",
        texte:
          "Un schéma d'environ 350 px de haut, dans un panneau de 2 000 px de large, avait été jugé lisible. La figure principale d'un panneau doit maintenant couvrir au moins la moitié de son cadre. La revue regarde aussi trois largeurs au lieu de deux : 390, 1 440 et 1 920 px.",
        liens: [CHANGELOG],
      },
    ],
    teste: [
      {
        titre: "Modern Web Guidance : à surveiller, rien à installer",
        texte:
          "Ce skill donne à l'agent 214 guides de bonnes pratiques pour le Web. Son éditeur annonce, sur son propre banc, 54 % de réussite sans guide et 94 % avec. Nous l'avons essayé sur deux tâches : l'agent ne l'a jamais appelé. Sur la première, notre test passe avec comme sans lui. Seul coût mesuré : 696 jetons par session.",
        liens: [{ label: "Modern Web Guidance", href: "/case-studies#outil-modern-web-guidance" }],
      },
    ],
  },
  {
    semaine: "2026-W50",
    date: "2026-12-13",
    resume:
      "cadence passe de 3.1.0 à 3.2.1, avec une page locale qui montre les travaux en cours. Trois leçons sur nos contrôles : un test peut dépendre de la machine, un banc complet peut coûter cher pour finir rouge, un navigateur de test peut cacher un défaut.",
    appris: [
      {
        titre: "Une version jamais publiée, à cause d'un test qui dépendait de la machine",
        texte:
          "La 3.2.0 passait tous ses tests chez nous. Sur GitHub, l'outil de test ajoute de lui-même un rapport à sa sortie, et l'un de nos tests n'attendait pas ce texte. La publication s'est arrêtée. La 3.2.1 contient le même code, avec un test qui ne dépend plus de l'endroit où il tourne.",
        liens: [CHANGELOG],
      },
      {
        titre: "Le banc d'essai complet a fini rouge après 5 h 26 et environ 26 $",
        texte:
          "Lancé le 13 décembre à 17 h 19, il s'est terminé à 22 h 45. C'est le prix d'un contrôle joué en entier pour apprendre qu'il échoue.",
      },
      {
        titre: "Avec des barres de défilement classiques, une liste tombait à 8 px",
        texte:
          "Un contrôle d'écran était vert, 52 points sur 52. Le navigateur de test cache les barres de défilement, et avec elles les défauts qu'elles causent. Les contrôles et les revues passent maintenant aussi avec les barres visibles.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Une page locale qui montre les travaux en cours",
        texte:
          "La commande cadence salle ouvre une page sur la machine, sans rien envoyer sur le réseau. Chaque mouvement à l'écran correspond à un événement réel.",
        liens: [{ label: "La page de suivi de cadence", href: `${CADENCE}/blob/main/docs/salle.md` }],
      },
      {
        titre: "Dire aussi ce qui ne doit pas arriver",
        texte:
          "Une fiche de travail doit maintenant porter au moins un critère négatif, avec un test qui vérifie que la chose n'arrive pas. Sur six défauts passés entre les mailles, deux auraient été arrêtés ainsi. La base est étroite, et la mesure le dit.",
        liens: [{ label: "Les fiches de cadence", href: `${CADENCE}/blob/main/docs/spec.md` }],
      },
      {
        titre: "Les verdicts de revue ne s'effacent plus",
        texte:
          "Chaque nouvelle revue remplaçait la précédente dans le plan. Un travail refusé trois fois est ainsi reparti avec le modèle par défaut, au lieu de passer à un modèle plus fort. Les refus passés sont maintenant conservés.",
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
          "Un git interrompu avait laissé son fichier de verrou, vide. L'intégration d'un travail terminé a été refusée. cadence retire maintenant un tel verrou s'il est vide, vieux de plus de 2 minutes et tenu par aucun git vivant.",
        liens: [CHANGELOG],
      },
      {
        titre: "Avec le texte agrandi à 200 %, des liens du haut de page sortaient de l'écran",
        texte:
          "Sur un écran de 1 440 px, « Guides », « Ressources » et « Nouveautés » devenaient impossibles à atteindre. La barre passe maintenant au bouton du menu dès que ses liens ne tiennent plus sur une ligne.",
        liens: [{ label: "Nouveautés du site", href: "/nouveautes" }],
      },
    ],
    fabrique: [
      {
        titre: "cadence 3.0.0 : l'ancien mode par vagues est retiré",
        texte:
          "Deux façons de lancer les agents cohabitaient. Une seule reste. Le retrait touchait 892 cas de test, à réécrire. Un réglage change de nom : la commande cadence migrate le convertit, et l'ancien nom reste lu avec un avertissement.",
        liens: [CHANGELOG],
      },
      {
        titre: "Un banc d'essai qui s'arrête au premier échec général",
        texte:
          "Un essai court d'environ 20 minutes précède désormais le banc complet. Si un défaut touche tout, le banc s'arrête là au lieu d'aller au bout.",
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
        titre: "Un contrôle de qualité qui se comparait à lui-même ne pouvait pas échouer",
        texte:
          "Sur la branche principale, le contrôle comparait le code à cette même branche. Une mesure dégradée passait donc sans bruit. Il compare maintenant au dernier commit dont les tests ont réussi.",
        liens: [CHANGELOG],
      },
      {
        titre: "Un banc d'essai a refusé de partir, sans le dire",
        texte:
          "Le samedi 21 novembre, le code compilé était plus ancien que les sources et le banc n'a rien mesuré. Le code est maintenant recompilé avant le banc, et un banc sans mesure écrit sa cause et s'affiche en avertissement.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Des sessions qui partent avec 25 000 jetons au lieu de 70 000",
        texte:
          "Chaque session lancée par cadence chargeait des consignes, des skills et des serveurs sans rapport avec sa tâche. Elle ne garde plus que l'utile. La mesure vient de sessions réelles, au premier appel.",
        liens: [CHANGELOG],
      },
      {
        titre: "Un contrôle des phrases trop longues",
        texte:
          "Le 23 novembre, les vingt Nouveautés de cadence comptaient en moyenne 24,9 mots par phrase. La commande cadence ecriture signale maintenant les phrases de plus de 25 mots, le passif et les points-virgules.",
        liens: [CHANGELOG],
      },
      {
        titre: "Un guide pour bien commencer un projet, et une première page en anglais",
        texte:
          "Le guide donne la liste du premier jour et six habitudes pour ménager les jetons. L'étude de cas cadence est la première page traduite, et chaque page du site a maintenant une adresse en anglais.",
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
      "Huit versions de cadence, de 2.0.11 à 2.0.18. Le fil de la semaine : voir un défaut plus tôt, et savoir exactement ce qu'on a mesuré. Ce site gagne une page « Pourquoi cadence » et des textes orange enfin lisibles.",
    appris: [
      {
        titre: "Une phrase de documentation a fait baisser une note, vue 7 heures trop tard",
        texte:
          "L'évaluation est tombée à 0,83, puis à 0,67, et a bloqué la publication de la 2.0.12. Le travail en cause était clos depuis 7 heures. Un travail qui touche un fichier couvert par une évaluation la rejoue maintenant avant d'être clos.",
        liens: [CHANGELOG],
      },
      {
        titre: "Une commande en arrière-plan ne réveille pas une session sans écran",
        texte:
          "Deux travaux sont restés bloqués 21 et 55 minutes le 17 novembre : la commande était finie, la session l'attendait toujours. cadence refuse maintenant l'arrière-plan dans ces sessions et demande une commande au premier plan, avec un délai limite.",
        liens: [CHANGELOG],
      },
      {
        titre: "Un nom de modèle peut changer de sens du jour au lendemain",
        texte:
          "Un nom court comme « fable » désigne le modèle du moment. Il a changé le 9 novembre avec une mise à jour de Claude Code. Chaque mesure note désormais l'identifiant exact du modèle utilisé, lu dans la sortie de la session.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Une page « Pourquoi cadence »",
        texte:
          "Elle part de cinq besoins et donne pour chacun des preuves datées. Elle dit aussi ce que les mesures ne prouvent pas.",
        liens: [{ label: "Pourquoi cadence", href: "/case-studies/pourquoi-cadence" }],
      },
      {
        titre: "Les textes orange du site sont redevenus lisibles",
        texte:
          "Au pire endroit, là où l'image de fond est la plus claire, le contraste tombait à 2,5 contre 1. Le minimum recommandé est de 4,5. Un voile plus dense en haut de l'écran le porte à 5,2, et un test mesure maintenant toutes les pages.",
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
        titre: "Dix versions cassées, dont 2.0.0 et 2.0.1 : le paquet n'était pas essayé",
        texte:
          "Avant chaque publication, cadence fabrique maintenant le paquet, l'installe dans un dossier vide et lance quelques commandes. Rejoué sur la 2.0.1, ce contrôle la refuse. Sur la 2.0.2, il passe en 10 secondes environ.",
        liens: [{ label: "Publier une version de cadence", href: `${CADENCE}/blob/main/docs/releasing.md` }],
      },
      {
        titre: "Un journal des versions partagé a coûté 80 minutes sur 970",
        texte:
          "Chaque travail ajoutait sa ligne au même endroit du même fichier : sept conflits, treize contrôles rejoués. Chacun écrit maintenant son propre fragment, et la publication les assemble.",
        liens: [{ label: "Publier une version de cadence", href: `${CADENCE}/blob/main/docs/releasing.md` }],
      },
      {
        titre: "Un banc d'essai a son propre bruit",
        texte:
          "Notre règle de temps signalait en rouge quatre passages sur neuf où les deux côtés comparés étaient identiques. Le seuil tient maintenant compte de l'écart que chaque banc montre entre deux côtés identiques.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Trois niveaux de banc d'essai, selon l'enjeu",
        texte:
          "Un banc court d'environ 8 minutes, un banc sans juge IA d'environ 30 minutes, et le banc complet avec juges. On ne paie le plus long que lorsqu'il apporte quelque chose.",
        liens: [CHANGELOG],
      },
      {
        titre: "La branche principale est protégée pendant qu'un agent y travaille",
        texte:
          "Un commit posé sur la branche pendant un travail le faisait échouer à la fin : au moins douze fois entre le 26 octobre et le 6 novembre. Un tel commit est maintenant refusé avec une explication, et les écritures du plan attendent leur tour.",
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
          "Quand la recherche de cas limites modifiait le code, tout le contrôle repartait. Elle passe maintenant juste après l'écriture, et le contrôle complet n'est joué qu'une fois, avant la revue.",
        liens: [CHANGELOG],
      },
      {
        titre: "Une attente sans message ressemble à une panne",
        texte:
          "Deux fois, un travail est resté plus de 18 minutes sans une ligne : il attendait une place. Toute attente de plus de 10 secondes dit maintenant ce qu'elle attend.",
        liens: [CHANGELOG],
      },
      {
        titre: "Un test qui chronomètre échoue sur une machine plus lente",
        texte:
          "Une limite de temps écrite dans un test a fait échouer la publication de la 1.62.0. La fonction mesurée est devenue plus rapide, et la suite de tests ne contient plus aucune limite de ce genre.",
        liens: [CHANGELOG],
      },
    ],
    fabrique: [
      {
        titre: "Un guide des notions de cadence, écrit pour une personne",
        texte:
          "Plan, session, contrôle, revue, livraison : chaque notion tient en quelques phrases, dans l'ordre où on la rencontre, avec quatre figures et un glossaire.",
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
