import api from "../api";

// Controlador: ContactController (ApiResponse → los datos están en .data). Público: no exige sesión.
// { whatsappNumber: "573001234567" | null, displayName, hours, email }
// whatsappNumber llega solo con dígitos (internacional, sin "+"); null = no hay un número válido configurado.

let cached = null; // el número casi nunca cambia: una sola llamada por carga de la app

export const getContactInfo = async () => {
  if (cached) return cached;
  const res = await api.get("/contact");
  cached = res.data.data;
  return cached;
};
