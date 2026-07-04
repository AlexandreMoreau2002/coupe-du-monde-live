# Refonte du bracket radial — Design

## Objectif

Recréer fidèlement dans l'application Next.js le bracket radial fourni dans le handoff `Site suivi Coupe du monde.zip`, sans copier ses résultats statiques. La page d'accueil doit devenir un véritable arbre de tournoi circulaire : 32 équipes à la périphérie, des branches qui convergent tour après tour et une finale au centre.

La refonte concerne la page `/` et ses composants visuels. Les pages `/live` et `/calendrier`, la route API, le cache et le fournisseur de données ne changent pas.

## Structure de la page

La home occupe la hauteur disponible en trois zones :

1. un header partagé compact avec le titre, le contexte du tournoi et les liens `Bracket`, `Live`, `Calendrier` ;
2. une zone centrale qui contient le bracket SVG zoomable et déplaçable ;
3. un footer compact avec la légende des connexions et les dates des tours.

Le fond général est `#070706`. Les bordures du header et du footer utilisent l'or `#C9A484` à faible opacité.

## Bracket SVG

Le SVG utilise un `viewBox="0 0 900 900"` et un centre `(450, 450)`. Les 32 slots extérieurs sont répartis tous les `11,25°`. Les rayons sont : équipes `408`, Round of 32 `330`, Round of 16 `258`, quarts `192`, demies `128`, puis finale au centre.

Chaque branche suit d'abord l'arc de son anneau jusqu'à l'angle médian de la paire, puis descend radialement vers l'anneau suivant. Cette construction est répétée pour les 32 équipes, 16 matchs de Round of 32, 8 huitièmes, 4 quarts et 2 demies. Elle remplace les courbes directes actuelles qui ne représentent pas un arbre de tournoi.

Les anneaux de référence sont visibles mais discrets. Le centre utilise deux cercles, un halo chaud, une étoile et le libellé `FINALE`.

## Données dynamiques

Le tableau `TEAMS_R32` du handoff n'est pas intégré : il contient une photographie statique et ne doit jamais devenir une source de vérité.

Le bracket est construit depuis les `ApiFixture[]` déjà reçues par `useFixtures`. Un adaptateur pur extrait les 16 fixtures `Round of 32` puis les rattache aux affiches `Round of 16` publiées : chaque équipe d'un huitième permet de retrouver le R32 qu'elle a remporté. Ce lien reconstruit l'ordre réel des branches même si le fournisseur renvoie les R32 dans un ordre non arborescent. Tant que le tour suivant n'est pas publié, l'ordre stable de la source sert de repli. Le logo vient de `ApiTeam.logo` ; aucun appel à `flagcdn` n'est ajouté.

L'état d'une équipe est dérivé du match :

- match terminé et équipe gagnante : `qualified` ;
- match terminé et équipe perdante : `eliminated` ;
- match non terminé ou résultat indéterminé : `pending`.

Les tours intérieurs utilisent les fixtures réellement disponibles pour déterminer si une branche est active, en attente ou éliminée. L'absence de fixtures futures produit des connexions en attente, jamais des résultats inventés.

Limite conservée : l'API ne fournit pas de lien explicite entre les matchs. Les participants du tour suivant deviennent donc le lien de rattachement dès qu'ils sont connus ; avant cela, l'ordre stable retourné par la source reste l'heuristique de repli.

## Style

Palette principale : fond `#070706`, fond radial `#0d0c0a`, halo central `#16100a`, or `#C9A484`, pending `#2b2b28`, inactive `#181816`, textes blanc cassé à faible opacité.

Une connexion qualifiée est dorée, nette et doublée d'un halo léger. Une connexion future est graphite et pointillée. Une connexion éliminée est très sombre et pleine. Les équipes qualifiées ont un anneau doré ; les équipes éliminées sont atténuées ; les équipes en attente restent lisibles en gris.

Les titres utilisent `Josefin Sans`, les informations d'interface `Inter`, chargées via `next/font/google` afin d'éviter une feuille Google Fonts ajoutée manuellement au document.

## Responsive et interactions

Le bracket conserve `react-zoom-pan-pinch`. Le conteneur de transformation remplit uniquement la zone centrale, pas le header ni le footer.

Le SVG mesure `min(87vw, hauteur disponible)` sur desktop et jusqu'à `96vw` sur mobile. Sous 600 px, les informations secondaires du header et du footer sont masquées, les liens restent accessibles, les espaces sont réduits et le SVG conserve son ratio carré. Le pinch, le zoom molette et le pan restent disponibles.

Les dimensions seront vérifiées au minimum à 1440×900, 1024×768, 390×844 et 360×640. Aucun texte ou nœud d'équipe ne doit être coupé à l'échelle initiale.

## Composants et responsabilités

- `lib/bracket/radialGeometry.ts` : géométrie polaire, chemins arc-radial, construction des slots et classification des connexions ; aucune dépendance React.
- `components/Bracket/Bracket.tsx` : rendu SVG du fond, des anneaux, des connexions, des équipes et du centre.
- `components/Bracket/BracketSlot.tsx` : rendu d'un nœud équipe et de son label selon son état.
- `components/SiteHeader.tsx` : header partagé, titre et navigation des trois routes.
- `app/page.tsx` : structure main/footer, état de la phase et intégration zoom/pan.
- `app/globals.css` : animation de pulsation et styles globaux minimaux.
- `app/layout.tsx` : chargement des polices et remplacement de l'ancienne navigation globale par `SiteHeader`, sans modifier le contenu fonctionnel des autres pages.

## Tests et validation

Les tests unitaires couvrent les angles des cinq niveaux, la conversion polaire, les chemins arc-radial, le nombre de connexions générées, leur classification, l'ordre des slots et les états issus des résultats.

La suite complète, le lint et le build doivent passer. La home est ensuite comparée visuellement au screenshot de référence dans le navigateur Codex aux quatre dimensions prévues, avec contrôle du zoom, du pan et des liens de navigation.
