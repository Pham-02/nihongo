import { BASE_PATH } from "@/lib/utils";

/** Register the offline service worker (production builds only). */
export function registerServiceWorker() {
  if (process.env.NODE_ENV !== "production") return;
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker
    .register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` })
    .catch((err) => console.warn("Service worker registration failed", err));
}
