import { readLocal, writeLocal } from "./storage.js";

// 화면 테마: "auto"(기기 설정을 따름) · "light" · "dark". kbo-calendar:theme에 저장해요.
// 첫 화면이 깜빡이지 않게 index.html 안의 짧은 스크립트가 먼저 같은 방식으로 적용해 둬요.
export const THEMES = [
  { id: "auto", label: "자동" },
  { id: "light", label: "밝게" },
  { id: "dark", label: "어둡게" },
];

const media = () => globalThis.matchMedia?.("(prefers-color-scheme: dark)");

export function loadTheme() {
  const t = readLocal("theme");
  return THEMES.some((x) => x.id === t) ? t : "auto";
}

export function applyTheme(theme) {
  const dark = theme === "dark" || (theme === "auto" && !!media()?.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export function saveTheme(theme) {
  writeLocal("theme", theme);
  applyTheme(theme);
}

// 자동일 때 기기 설정이 바뀌면 바로 따라가요.
export function watchSystemTheme(getTheme) {
  const m = media();
  if (!m) return () => {};
  const onChange = () => getTheme() === "auto" && applyTheme("auto");
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}
