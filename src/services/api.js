import axios from "axios";
import { Environment } from "../Environments/Environment";

const api = axios.create({
  baseURL: Environment.API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// DT-036: si una petición con token guardado recibe 401 (fuera del login), el token venció o es inválido.
// Se limpia de localStorage para no seguir enviándolo; si era un GET público y aún no se reintentó, reintenta sin token.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { config, response } = error || {};
    const isAuthLogin = config?.url?.includes("/auth/login");

    if (response?.status === 401 && !isAuthLogin && config?.headers?.Authorization) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("modules");

      if (config.method?.toLowerCase() === "get" && !config._retriedWithoutToken) {
        const retryConfig = { ...config, _retriedWithoutToken: true, headers: { ...config.headers } };
        delete retryConfig.headers.Authorization;
        return api.request(retryConfig);
      }
    }

    return Promise.reject(error);
  }
);

export default api;