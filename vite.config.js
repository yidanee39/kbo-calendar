import { copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages에는 /kbo-calendar/{그룹코드} 같은 파일이 없어서 404.html을 보여 줘요.
// 404.html을 index.html과 똑같이 만들어 두면, 어떤 주소로 들어와도 앱이 열리고 주소는 앱(router.jsx)이 읽어요.
const spaFallback = () => ({
  name: "spa-404-fallback",
  apply: "build",
  closeBundle() {
    const dist = (file) => fileURLToPath(new URL(`./dist/${file}`, import.meta.url));
    copyFileSync(dist("index.html"), dist("404.html"));
  },
});

// GitHub Pages serves this repo at https://yidanee39.github.io/kbo-calendar/
export default defineConfig({
  plugins: [react(), spaFallback()],
  base: "/kbo-calendar/",
});
