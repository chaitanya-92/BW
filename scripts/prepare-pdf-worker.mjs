import { mkdirSync, copyFileSync, cpSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
const source = new URL("node_modules/pdfjs-dist/", root);
const target = new URL("public/pdf-engine/", root);
mkdirSync(fileURLToPath(target), { recursive: true });
// Keep the matching reader and worker unbundled, avoiding nested webpack runtime errors.
for (const name of ["pdf.min.mjs", "pdf.worker.min.mjs"]) {
  copyFileSync(fileURLToPath(new URL("legacy/build/" + name, source)), fileURLToPath(new URL(name, target)));
}
for (const name of ["cmaps","standard_fonts","wasm"]) {
  cpSync(fileURLToPath(new URL(name,source)),fileURLToPath(new URL(name,target)),{recursive:true});
}
