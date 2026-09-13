// src/environments/environment.ts
//
// This file is swapped out for environment.prod.ts on production builds
// (see angular.json fileReplacements), so pointing this at a local backend
// is safe — it never ships. `ng serve` now talks to a locally-run Laravel
// instance (`php artisan serve --port=8000` in citrus-backend-app/backend)
// instead of the deployed API, so local dev reflects real DB state instead
// of silently falling back to the offline fixture (FALLBACK_CATEGORIES/
// FALLBACK_PRODUCTS in fallback-data.ts) whenever the deployed API's CORS
// policy blocked localhost.
//
//   frontend (prod)  https://citrus.com        -> environment.prod.ts
//   backend  (prod)  https://citrus-api.ntilearnbd.com
//   backend  (local) http://localhost:8000         (php artisan serve)
//
// The local backend's .env already allows this origin
// (FRONTEND_URL=http://localhost:4203) via config/cors.php's comma-separated
// allow-list, so no further CORS setup is needed to run both together.
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000/api',
  emailjs: {
    serviceId: 'service_40gqqrb',
    templateId: 'template_ng49mod',
    publicKey: 'tYf0j6BdSFqvLAIgE',
  },
};
