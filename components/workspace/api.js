/** @param {string} path @param {{ method?: string, data?: unknown }} [options] */
export async function api(path, { method = "GET", data } = {}) {
  if (typeof window !== "undefined")
    window.dispatchEvent(new CustomEvent("bc:request", { detail: 1 }));
  try {
    const headers = { Accept: "application/json" };
    if (method !== "GET") {
      const csrf = await fetch("/api/csrf", { credentials: "same-origin", cache: "no-store" });
      if (!csrf.ok) throw new Error("Django backend is unavailable.");
      headers["X-CSRFToken"] = (await csrf.json()).csrfToken;
      if (!(data instanceof FormData)) headers["Content-Type"] = "application/json";
    }
    const response = await fetch("/api/" + path, {
      method,
      headers,
      credentials: "same-origin",
      cache: "no-store",
      body: data === undefined ? undefined : data instanceof FormData ? data : JSON.stringify(data),
    });
    if (response.status === 204) return null;
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail =
        payload.detail ||
        Object.entries(payload)
          .map(([k, v]) => k + ": " + v)
          .join("; ");
      const error = new Error(typeof detail === "string" && detail ? detail : "Request failed.");
      error.status = response.status;
      if (
        response.status === 401 &&
        typeof window !== "undefined" &&
        !["me", "login", "register", "logout"].includes(path) &&
        !path.startsWith("auth/") &&
        !["/login", "/register", "/"].includes(window.location.pathname)
      )
        window.dispatchEvent(new CustomEvent("bc:session-expired"));
      throw error;
    }
    return payload;
  } finally {
    if (typeof window !== "undefined")
      window.dispatchEvent(new CustomEvent("bc:request", { detail: -1 }));
  }
}
export const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
export function storeGuestResult(record) {
  try {
    sessionStorage.setItem("bc-current-result", JSON.stringify(record));
  } catch {}
}
export function guestResult() {
  try {
    return JSON.parse(sessionStorage.getItem("bc-current-result") || "null");
  } catch {
    return null;
  }
}
export function clearGuestResult() {
  try {
    sessionStorage.removeItem("bc-current-result");
    sessionStorage.removeItem("bc-verified-offers");
  } catch {}
}
