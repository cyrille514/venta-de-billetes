# Ease-Viaje

Application web fullstack de recherche, comparaison et réservation de billets de **bus et de train**. Elle permet aux utilisateurs de consulter les trajets, horaires et places disponibles, d'effectuer un paiement sécurisé via Stripe Checkout et de télécharger ou imprimer leur billet immédiatement.

🔗 **Production :** [https://venta-de-billetes-web.vercel.app](https://venta-de-billetes-web.vercel.app)

---

## Stack technique et technologies

### Frontend (`client/`)

- **React 18.3.1** — Interface utilisateur modulaire par composants
- **Vite 5.4.6** — Serveur de développement et bundling rapide
- **Tailwind CSS v3** — Design responsive (mobile-first) et thème sombre (`bg-slate-950` / `bg-slate-900`)
- **Internationalisation (i18n)** — Support multilingue intégré (**ES / FR / EN**)

### Backend (`server/`)

- **Node.js & Express** — API REST modulaire (routes, contrôleurs et middlewares)
- **MySQL (TiDB Cloud)** — Base de données relationnelle pour les trajets, réservations et utilisateurs
- **JWT (JSON Web Tokens)** — Authentification et sécurisation des routes privées
- **Stripe Checkout & Webhooks** — Paiement en ligne et confirmation asynchrone via `POST /api/webhooks/stripe` (`express.raw`)
- **CORS dynamique** — Gestion des origines autorisées (localhost, production et previews Vercel)
- **dotenv** — Gestion des variables d'environnement

### Déploiement & Outils

- **Vercel** — Hébergement du frontend (`venta-de-billetes-web.vercel.app`) et de l'API backend (`venta-de-billetes.vercel.app`)
- **Git & GitHub** — Versioning et déploiement continu sur la branche `main`
- **pnpm / npm** — Gestion des dépendances

---

## Architecture du projet

```text
Venta_de_Billetes/
├── client/                  # Application frontend (React + Vite + Tailwind)
│   ├── index.html           # Métadonnées Open Graph et configuration globale
│   ├── package.json
│   └── src/
│       └── components/
│           ├── HeroBanner.jsx
│           └── ui/
└── server/                  # API REST backend (Node.js + Express)
    └── src/
        ├── app.js           # Point d'entrée Express, CORS, Webhooks et routes
        ├── controllers/
        ├── middlewares/
        └── routes/




```
