import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const fromNext = createRequire(require.resolve("next/package.json"));
const expected = require("../package.json").dependencies.postcss;
const actual = fromNext("postcss/package.json").version;
if (actual !== expected) {
  throw new Error("Next.js resolved PostCSS " + actual + "; expected " + expected);
}
console.log("Next.js resolves patched PostCSS " + actual);
