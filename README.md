# Coupe du Monde Live

Site responsive de suivi de la Coupe du Monde FIFA 2026 : bracket radial dynamique, matchs en direct et calendrier des rencontres à venir.

## Stack

- Next.js 16 — App Router et TypeScript
- Tailwind CSS
- football-data.org pour les fixtures 2026
- Vitest

## Installation

```bash
npm install
cp .env.local.example .env.local
npm run dev -- -p 3002
```

Renseigner `FOOTBALL_DATA_API_KEY` dans `.env.local`. Le mode de démonstration reste disponible avec `USE_MOCK_DATA=true`.

## Pages

- `/` — bracket radial zoomable et déplaçable
- `/live` — matchs en cours
- `/calendrier` — prochaines rencontres groupées par date

## Vérification

```bash
npm test
npm run lint
npm run build
```

La documentation de conception et d'implémentation se trouve dans `docs/superpowers/`.

## Git Flow

- `main` contient les versions déployables et taguées.
- `develop` reste la branche d'intégration des prochaines évolutions.
