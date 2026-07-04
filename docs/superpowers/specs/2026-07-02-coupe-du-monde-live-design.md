# Coupe du Monde Live — Design

> **Mise à jour du 4 juillet 2026 — bracket radial.** La home utilise désormais un arbre radial SVG `900×900` : 32 équipes en périphérie, connexions arc-puis-radiale jusqu'à la finale, palette graphite/or `#C9A484`, halo central, états qualifié/à venir/éliminé et header/footer responsive. Le rendu reste alimenté exclusivement par les fixtures ; les équipes statiques du prototype de design ne sont pas utilisées. Voir `docs/superpowers/specs/2026-07-04-radial-bracket-redesign.md`.

> **Mise à jour du 4 juillet 2026 — fournisseur.** football-data.org remplace API-Football, dont le forfait gratuit exclut la saison 2026. Le serveur appelle `/v4/competitions/WC/matches?season=2026` avec `X-Auth-Token`, normalise les phases/statuts vers `ApiFixture` et conserve exactement le cache 10 min/1 h. La variable privée est `FOOTBALL_DATA_API_KEY`. Voir `docs/superpowers/specs/2026-07-03-football-data-migration-design.md`.

## Contexte et objectif

Site public pour suivre en direct la Coupe du Monde 2026 : une home page reprenant le style d'un bracket circulaire (fond sombre, anneaux concentriques, drapeaux des équipes, trophée doré au centre, lignes colorées tracant le chemin vers la finale), plus des pages dédiées aux matchs en cours et à venir.

Le visuel de référence (partagé par l'utilisateur) est un graphique prédictif fait à la main, pas une capture d'un vrai outil de suivi — les équipes et résultats affichés ne correspondent pas au tournoi réel. **Ce qu'on reproduit "exactement" est le style visuel** (mise en page, palette, ambiance), pas les données de cette image précise. Le contenu réel (équipes, scores, positions dans le bracket) vient de l'API de données sportives, mis à jour au fil du tournoi.

## Source de données

**API-Football (api-sports.io), tier gratuit.**

Comparé à football-data.org (gratuit mais scores retardés, pas de vrai direct), API-Football fournit un vrai direct (rafraîchi côté fournisseur toutes les ~15s) mais plafonne le tier gratuit à 100 requêtes/jour.

Ce quota est géré côté serveur uniquement, via un seul cache ("fixtures") à durée de vie **dynamique** plutôt qu'un job cron séparé (Vercel Hobby limite les Cron Jobs à 1x/jour, incompatible avec un rafraîchissement rapide) :

- Chaque requête vers notre route `/api/fixtures` vérifie si les données en cache contiennent un match actuellement en cours.
- Si oui : le cache est considéré périmé après 10 minutes (prochain visiteur qui arrive après ce délai déclenche un nouvel appel à l'API externe).
- Si non : le cache est considéré périmé après 1 heure.

C'est un cache "stale-while-revalidate" à la demande, pas un poll planifié — s'il n'y a aucun visiteur, aucun appel n'est fait à l'API externe, ce qui est à la fois plus simple (pas de scheduler à surveiller) et plus économe en quota.

Les visiteurs du site ne consomment jamais directement ce quota — ils lisent le cache (voir polling client ci-dessous). Ce découplage (un cache partagé, plusieurs lecteurs) permet de servir un nombre illimité de visiteurs sans jamais dépasser le quota gratuit.

**Pourquoi 10 minutes et pas plus court** : avec un rafraîchissement de 90s initialement envisagé, un seul match de ~2h génère déjà ~80 appels — largement suffisant pour épuiser le quota de 100/jour à lui seul. Or `/api/fixtures` rafraîchit *toutes* les données du tournoi (pas seulement les matchs du bracket à élimination directe), donc en phase de poules, avec plusieurs matchs qui se chevauchent sur une journée, un TTL de 90s dépasserait le quota gratuit en une seule journée chargée. À 10 minutes, un match ne coûte plus qu'environ 12 appels, et même une journée avec 4 matchs qui se chevauchent reste largement sous la barre des 100 requêtes. Compromis assumé : moins réactif qu'un vrai direct seconde par seconde, mais un score de foot ne change pas si souvent que ça — 10 minutes reste largement "en direct" à l'échelle d'un match.

**Limite acceptée** : au moment où un match démarre, le cache contient encore l'ancien état ("pas de match en cours") jusqu'à l'expiration naturelle du TTL idle (1h). Dans le pire cas, il peut donc s'écouler jusqu'à ~1h entre le coup d'envoi réel d'un match et le moment où le site détecte qu'un match est en cours et bascule sur le rafraîchissement 10 minutes. C'est un compromis assumé pour rester sans cron/scheduler ; réduire ce délai (ex: comparer l'heure de coup d'envoi programmée à l'heure actuelle plutôt que de se fier uniquement au TTL) est une amélioration possible mais hors scope de cette itération.

## Stack technique

- **Next.js (App Router, TypeScript)**, déployé sur Vercel (tier hobby/gratuit).
- Pas de base de données au lancement — un cache en mémoire (ou KV Vercel si besoin de survivre aux redémarrages de fonction serverless) suffit, les données étant éphémères par nature (le tournoi a une durée limitée).
- Une petite étude de marché / faisabilité de mise en prod sera faite séparément avant un déploiement public définitif (hors scope de ce plan d'implémentation — concerne la stack de hosting, pas le code).

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Navigateur (client)                                      │
│  - Home (/): bracket circulaire SVG, zoom/pan tactile      │
│  - /live: matchs en cours (score + minute)                 │
│  - /calendrier: prochains matchs, groupés par date          │
│  - polling léger (30s) sur nos propres routes API              │
└───────────────────────┬─────────────────────────────────┘
                         │ lit le cache
┌───────────────────────▼─────────────────────────────────┐
│  Backend Next.js (API routes)                              │
│  - cache "fixtures" (bracket + live + calendrier partagent   │
│    la même donnée en cache)                                  │
│  - cache "stale-while-revalidate" : périmé après 10min si un │
│    match est en cours, sinon après 1h (pas de cron)          │
└───────────────────────┬─────────────────────────────────┘
                         │ ~100 req/jour max (quota gratuit)
┌───────────────────────▼─────────────────────────────────┐
│  API-Football (api-sports.io) — free tier                   │
└─────────────────────────────────────────────────────────┘
```

Le polling client (20-30s) frappe uniquement notre propre cache (lecture gratuite et illimitée côté API-Football), donc peut être aussi fréquent qu'on veut sans risque de dépassement de quota. Une architecture push (WebSocket/SSE via Ably ou Pusher) a été envisagée mais écartée : pour du football (buts rares), l'écart perçu avec un polling de 20-30s est imperceptible, et ça évite d'ajouter un service tiers supplémentaire à configurer et surveiller pour un projet de cette taille.

## Pages

### Home (`/`)

Reproduction du style de l'image de référence :

- Fond sombre.
- Cercle concentrique à 5 anneaux, un par round de phase à élimination directe : 32e de finale (32 slots), 8e de finale (16), quarts (8), demies (4), finale (2) + trophée doré au centre.
- Icônes de drapeau/blason par équipe.
- Lignes colorées tracées par quart de tableau (top-gauche / top-droit / bas-gauche / bas-droit), comme dans l'image de référence.
- Slots dont le résultat n'est pas encore connu ("TBD") affichés en grisé/pointillé, visuellement distincts des slots remplis.
- Clic sur un match ouvre son détail (score, date, stade si disponible).
- **Desktop** : cercle affiché à taille fixe.
- **Mobile** : même cercle, zoom/pan tactile (pincer pour zoomer, glisser pour naviguer) — pas de bracket vertical alternatif, pour rester fidèle au design sur tous les écrans.

### `/live`

Liste des matchs en cours : équipes, score, minute de jeu, statut (mi-temps, prolongation, tirs au but). Score + minute uniquement — pas de fil d'événements (buts/cartons horodatés), pour rester dans le budget API et la complexité d'affichage. État vide explicite si aucun match n'est en cours.

### `/calendrier`

Matchs à venir, groupés par date.

## Composant bracket circulaire

Pas de lib de charts standard adaptée (Recharts, Chart.js pensent en axes X/Y, pas en anneaux concentriques) — implémentation SVG directe :

- Position de chaque équipe calculée par trigonométrie : `angle = index / total × 360°`, `x = cos(angle) × rayon`, `y = sin(angle) × rayon`, un rayon différent par round.
- Connexions entre un slot et son vainqueur au round suivant tracées en courbes de Bézier.
- Mapping entre les noms de round retournés par l'API (`Round of 32`, `Round of 16`, `Quarter-finals`, `Semi-finals`, `Final`) et les 5 anneaux du cercle.

## Gestion des erreurs

- Si l'API externe est indisponible ou le quota est dépassé : on sert les dernières données en cache, avec un indicateur discret ("dernière mise à jour il y a Xmin") plutôt qu'une erreur bloquante pour le visiteur.
- Aucune donnée mockée/inventée en prod. Si aucune donnée n'a jamais pu être récupérée (ex: tout premier démarrage), état vide explicite plutôt qu'un faux contenu.

## Tests

- Tests unitaires sur la logique de calcul du bracket (angles, mapping round → anneau) — c'est la partie la plus sujette à des bugs silencieux (décalages visuels difficiles à repérer autrement qu'en testant les calculs).
- Pas de suite E2E lourde pour un projet de cette taille — vérification manuelle en navigateur via le guide de test manuel livré à la fin du plan.

## Hors scope (pour cette itération)

- Fil d'événements détaillé par match (buts, cartons, remplacements).
- Authentification / comptes utilisateurs.
- Notifications push aux utilisateurs.
- Choix définitif d'hébergement de production (dépend d'une étude de marché séparée).
