// src/environments/environment.prod.ts
export const environment = {
  production: true,
  // GitHub Pages serves static files only, so the hosted site runs on sample data.
  // Once the Laravel API is deployed, set apiUrl to it and turn demo off.
  demo: true,
  apiUrl: 'https://api.citrus.example/api',
};
