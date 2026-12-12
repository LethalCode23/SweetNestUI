// Las URLs salen de variables VITE_* (ver .env.example); si no estan definidas se usa el backend local.
export const Environment = {
    production: import.meta.env.PROD,
    API_URL: import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api',
    API_URL_IMG: import.meta.env.VITE_API_URL_IMG ?? 'http://localhost:8080'
};