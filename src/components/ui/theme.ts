export type ThemeChoice = "light" | "dark" | "auto";
export const THEME_KEY = "flipos-theme";

/** Script que roda antes da pintura para não piscar o tema errado. */
export const themeBootScript = `(()=>{try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}})()`;

export function applyTheme(t: ThemeChoice) {
  const el = document.documentElement;
  if (t === "auto") delete el.dataset.theme;
  else el.dataset.theme = t;
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {}
}
