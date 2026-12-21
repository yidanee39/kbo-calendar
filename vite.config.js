import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves this repo at https://yidanee39.github.io/kbo-calendar/
export default defineConfig({
  plugins: [react()],
  base: "/kbo-calendar/",
});
