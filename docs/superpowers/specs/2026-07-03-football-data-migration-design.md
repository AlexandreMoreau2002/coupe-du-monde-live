# Migration vers football-data.org — Design

## Objectif

Remplacer API-Football par football-data.org pour obtenir les données de la Coupe du Monde 2026 avec le forfait gratuit, puis permettre le passage au direct sans nouvelle modification de code avec le forfait « Free w/ Livescores ».

La migration ne doit pas modifier les pages existantes, le rendu du bracket, le polling navigateur, le cache à la demande ni le mode mock.

## Architecture retenue

L'application conserve son modèle interne `ApiFixture`, actuellement consommé par le bracket, `/live`, `/calendrier` et le cache. Un nouveau module serveur `lib/football-data/` devient l'unique frontière avec le fournisseur :

1. le client appelle `GET https://api.football-data.org/v4/competitions/WC/matches?season=2026` avec l'en-tête privé `X-Auth-Token` ;
2. il valide les éléments indispensables de la réponse ;
3. il convertit chaque match football-data.org vers `ApiFixture` ;
4. `/api/fixtures` met en cache cette liste normalisée comme aujourd'hui.

Cette couche d'adaptation évite de propager le schéma d'un fournisseur dans les composants. Le nom `ApiFixture` est conservé dans cette migration pour limiter le changement ; un renommage générique serait purement cosmétique et hors scope.

## Conversion des données

### Phases

Les phases football-data.org sont converties vers les noms déjà compris par le bracket :

- `LAST_32` → `Round of 32`
- `LAST_16` → `Round of 16`
- `QUARTER_FINALS` → `Quarter-finals`
- `SEMI_FINALS` → `Semi-finals`
- `FINAL` → `Final`

Les autres phases reçoivent un libellé non reconnu par `ringIndexForRound`, afin qu'elles restent disponibles pour le calendrier et le direct sans apparaître dans le bracket. Le match pour la troisième place est explicitement exclu du bracket.

### Statuts

Les statuts sont normalisés vers l'union actuelle :

- `TIMED` et `SCHEDULED` → `NS`
- `IN_PLAY` → une phase live compatible, `1H` par défaut
- `PAUSED` → `HT`
- `FINISHED` → `FT`
- `POSTPONED` → `PST`
- `CANCELLED` → `CANC`
- `SUSPENDED` → `SUSP`

La minute fournie par football-data.org est conservée lorsqu'elle existe. Un statut inconnu provoque une erreur explicite plutôt qu'une classification silencieuse erronée.

### Équipes et scores

`homeTeam` et `awayTeam` alimentent les identifiants, noms et blasons. `score.fullTime` alimente les buts ; les valeurs absentes restent `null`. Le champ `winner` est calculé depuis `score.winner`, avec `null` pour un nul ou un match non terminé.

Si une équipe n'est pas encore connue, l'adaptateur fournit une équipe temporaire au nom `TBD`, sans inventer d'identifiant réel ni de blason. Cela permet d'afficher un calendrier incomplet sans faire échouer toute la réponse.

## Configuration et sécurité

La variable serveur devient `FOOTBALL_DATA_API_KEY`. Elle reste non préfixée par `NEXT_PUBLIC_`, n'est jamais envoyée au navigateur et n'est documentée que dans `.env.local.example`.

`USE_MOCK_DATA=true` continue à court-circuiter entièrement le fournisseur. La vraie clé locale n'est jamais commitée.

## Cache et quota

Le cache existant reste inchangé : dix minutes lorsqu'une donnée en cache contient un match live, une heure sinon. Ces valeurs sont prudentes par rapport aux limites par minute de football-data.org et évitent une modification architecturale sans nécessité.

Le polling toutes les trente secondes continue de cibler uniquement `/api/fixtures` ; il ne multiplie donc pas les appels au fournisseur.

## Gestion des erreurs

Le client échoue explicitement lorsque la clé manque, lorsque football-data.org renvoie un statut HTTP non réussi, lorsque le corps de réponse n'a pas de tableau `matches`, ou lorsqu'un statut ne peut pas être normalisé.

La route conserve le comportement actuel : servir la dernière donnée en cache comme périmée en cas d'échec, ou une liste vide marquée périmée si aucun cache n'existe.

## Tests et vérification

Les tests unitaires couvriront :

- l'URL 2026 et l'en-tête `X-Auth-Token` ;
- la clé absente et les erreurs HTTP ;
- la conversion des phases, statuts, équipes, scores et vainqueurs ;
- le rejet d'un statut inconnu et d'une réponse mal formée ;
- l'utilisation du nouveau client par `/api/fixtures` ;
- la non-régression de la suite complète.

La vérification manuelle finale se fera dans un navigateur réel avec `USE_MOCK_DATA=false` et une clé football-data.org : home, live, calendrier, polling et interactions mobiles du bracket. Sans clé fournie, l'implémentation et le mode mock pourront être vérifiés, mais la Task 15 restera incomplète.

## Documentation impactée

La spec et le plan initiaux seront mis à jour avec une note datée expliquant le remplacement du fournisseur, ses raisons et le nouveau contrat d'environnement. Les livrables de fin de plan devront décrire football-data.org, pas API-Football.
