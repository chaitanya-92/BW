export function notify(message, kind = "success") {
  if (typeof window !== "undefined" && message) {
    window.dispatchEvent(
      new CustomEvent("bc:toast", { detail: { message: String(message), kind } }),
    );
  }
}
