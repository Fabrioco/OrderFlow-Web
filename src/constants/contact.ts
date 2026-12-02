export const WHATSAPP_NUMBER = "5511960168159"; // TODO: substituir pelo número real no formato 55DDDNUMERO

export const WHATSAPP_MESSAGE = "Oi! Quero conhecer o The Order Flow.";

export const CONTACT_EMAIL = "theorderflow.contato@gmail.com";

export const INSTAGRAM_HANDLE = "@theorderflow.app";

export const INSTAGRAM_URL = "https://instagram.com/theorderflow.app";

export function getWhatsAppUrl(message: string = WHATSAPP_MESSAGE) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
