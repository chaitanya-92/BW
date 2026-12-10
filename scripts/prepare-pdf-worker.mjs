import { mkdirSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
const target = new URL("public/", root);
mkdirSync(fileURLToPath(target), { recursive: true });
copyFileSync(fileURLToPath(new URL("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", root)), fileURLToPath(new URL("pdf.worker.min.mjs", target)));
