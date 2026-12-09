import { copyFile, cp, mkdir, rm, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { renderPublicPage } from "../src/public-page.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

await import("./compile-exercises.mjs");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const entry of ["index.html", "src", "public"]) {
  await cp(join(root, entry), join(dist, entry), { recursive: true });
}

const template = await readFile(join(dist, "index.html"), "utf8");
const publicHtml = template.replace(/<!-- QADAM_PUBLIC_START -->[\s\S]*?<!-- QADAM_PUBLIC_END -->/, `<!-- QADAM_PUBLIC_START -->${renderPublicPage({language:"kk"})}<!-- QADAM_PUBLIC_END -->`);
await writeFile(join(dist, "index.html"), publicHtml);
const appHtml = template.replace(/<!-- QADAM_PUBLIC_START -->[\s\S]*?<!-- QADAM_PUBLIC_END -->/, '<div class="boot"><strong>Qadam</strong><p>Кабинет жүктелуде / Загружаем кабинет…</p></div>');

await mkdir(join(dist, "public", "vendor", "pdfjs"), { recursive: true });
await copyFile(join(root, "node_modules", "pdfjs-dist", "legacy", "build", "pdf.mjs"), join(dist, "public", "vendor", "pdfjs", "pdf.mjs"));
await copyFile(join(root, "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.mjs"), join(dist, "public", "vendor", "pdfjs", "pdf.worker.mjs"));
await mkdir(join(dist, "public", "vendor", "zxing"), { recursive: true });
await copyFile(join(root, "node_modules", "@zxing", "browser", "umd", "zxing-browser.min.js"), join(dist, "public", "vendor", "zxing", "zxing-browser.min.js"));

const appRoutes = [
  "login", "register", "forgot-password", "reset-password", "account-mode", "admin", "center", "family", "language", "onboarding", "today", "skill-check", "plan-ready", "daily-summary", "library", "progress", "profile", "subscription",
  ...Array.from({ length: 16 }, (_, index) => `skill-check/${index + 1}`),
  ...Array.from({ length: 3 }, (_, index) => `daily/${index + 1}`),
  ...Array.from({ length: 3 }, (_, index) => `daily-results/${index + 1}`),
  ...Array.from({ length: 8 }, (_, index) => `recheck/${index + 1}`),
  ...["joint_attention", "understanding", "imitation", "communication", "play_thinking", "fine_motor", "regulation", "daily_social"].flatMap((category) => Array.from({ length: 15 }, (_, index) => `library/${category}-${String(index + 1).padStart(2, "0")}`)),
];

for (const route of appRoutes) {
  const routeDirectory = join(dist, route);
  await mkdir(routeDirectory, { recursive: true });
  await writeFile(join(routeDirectory, "index.html"), appHtml);
}

console.log("Qadam build complete: dist/");
