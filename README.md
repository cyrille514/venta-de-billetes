# Ease-Viaje

Application web fullstack de recherche, comparaison et réservation de billets de **bus et de train**. Elle permet aux utilisateurs de consulter les trajets, horaires et places disponibles, de réserver en quelques minutes avec **Stripe Checkout**, et de télécharger ou imprimer leur billet immédiatement.

🔗 **Production :** [https://venta-de-billetes-web.vercel.app](https://venta-de-billetes-web.vercel.app)  
🔗 **API Backend :** [https://venta-de-billetes.vercel.app/api/trips](https://venta-de-billetes.vercel.app/api/trips)

---

## Stack technique et technologies

### Frontend (`client/`)

- **React 18.3.1** — Interface modulaire par composants (`src/components/`, `src/components/ui/`)
- **Vite 5.4.6** — Serveur de développement et build optimisé (`vite.config.js`)
- **Tailwind CSS v3** — Design responsive mobile-first et thème sombre (`tailwind.config.js`, `postcss.config.js`)
- **Internationalisation (i18n)** — Support multilingue intégré **ES / FR / EN** (`src/utils/translations.js`)
- **Hooks & Services** — Gestion d'état via `useTicketApp.js` et appels API centralisés dans `src/services/api.js`

### Backend (`server/`)

- **Node.js & Express** — API REST en architecture en couches (`routes/`, `controllers/`, `services/`, `middlewares/`, `schemas/`)
- **MySQL (TiDB Cloud)** — Base de données relationnelle (`src/config/db.js`, `src/db/schema.sql`)
- **JWT (JSON Web Tokens)** — Authentification et protection des routes privées (`src/middlewares/auth.middleware.js`)
- **Validation des données** — Schémas de validation côté serveur (`src/schemas/auth.schema.js`, `src/middlewares/validate.middleware.js`)
- **Stripe Checkout & Webhooks** — Paiement en ligne et confirmation asynchrone via `POST /api/webhooks/stripe` (`express.raw`)
- **CORS dynamique** — Gestion des origines autorisées (localhost, production et previews Vercel)

### Déploiement & Outils

- **Vercel** — Hébergement séparé du frontend (`client/vercel.json`) et du backend (`server/vercel.json`)
- **Git & GitHub** — Versioning et déploiement continu sur la branche `main`
- **pnpm** — Gestionnaire de paquets (`pnpm-lock.yaml`, `pnpm-workspace.yaml`)

---

## Architecture du projet

```text
Venta_de_Billetes/
├── client/                          # Application frontend (React + Vite + Tailwind)
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                  # Composants UI réutilisables
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Card.jsx
│   │   │   │   ├── Feedback.jsx
│   │   │   │   ├── Field.jsx
│   │   │   │   └── Icon.jsx
│   │   │   ├── BookingForm.jsx
│   │   │   ├── BookingsManager.jsx
│   │   │   ├── DashboardView.jsx
│   │   │   ├── HeroBanner.jsx
│   │   │   ├── LanguageSelector.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── PaymentMethodSelector.jsx
│   │   │   ├── SearchForm.jsx
│   │   │   ├── SearchSection.jsx
│   │   │   ├── SocialFooter.jsx
│   │   │   └── TripCard.jsx
│   │   ├── hooks/
│   │   │   └── useTicketApp.js      # Logique métier et état global frontend
│   │   ├── services/
│   │   │   └── api.js               # Client HTTP vers l'API backend
│   │   ├── utils/
│   │   │   ├── formatters.js        # Formatage des prix, dates, etc.
│   │   │   └── translations.js      # Traductions ES / FR / EN
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env                         # Variables locales (non versionné)
│   ├── index.html                   # Métadonnées Open Graph et thème global
│   ├── package.json
│   ├── pnpm-lock.yaml
│   ├── pnpm-workspace.yaml
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── vite.config.js
├── server/                          # API REST backend (Node.js + Express)
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                # Connexion MySQL / TiDB Cloud
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── bookings.controller.js
│   │   │   ├── dashboard.controller.js
│   │   │   ├── payments.controller.js
│   │   │   ├── trips.controller.js
│   │   │   └── webhooks.controller.js
│   │   ├── db/
│   │   │   └── schema.sql           # Schéma SQL de la base de données
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.js
│   │   │   ├── error.middleware.js
│   │   │   └── validate.middleware.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── bookings.routes.js
│   │   │   ├── dashboard.routes.js
│   │   │   ├── payments.routes.js
│   │   │   └── trips.routes.js
│   │   ├── schemas/
│   │   │   └── auth.schema.js
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── bookings.service.js
│   │   │   └── dashboard.service.js
│   │   └── app.js                   # Point d'entrée Express, CORS, Webhooks et routes
│   ├── .env                         # Variables locales (non versionné)
│   ├── .env.example                 # Modèle des variables d'environnement
│   ├── package.json
│   ├── pnpm-lock.yaml
│   └── vercel.json
├── .gitignore
└── README.md

```
