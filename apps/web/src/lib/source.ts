const KEY = "dr-source";
const PARAMS = ["ref", "utm_source", "utm_medium", "utm_campaign"];

/** Guarda de onde a pessoa veio (ex.: ?ref=diogo305) para atribuir a inscrição. */
export function captureSource() {
  const search = new URLSearchParams(window.location.search);
  const found = new URLSearchParams();
  for (const key of PARAMS) {
    const value = search.get(key);
    if (value) found.set(key, value.slice(0, 60));
  }
  if (!found.size) return;
  try {
    localStorage.setItem(KEY, found.toString());
  } catch {
    /* armazenamento bloqueado: segue sem atribuição */
  }
}

export function getSource() {
  try {
    return localStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}
