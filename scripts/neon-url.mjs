import { readFileSync, existsSync } from "node:fs";
const fail = message => { console.error(message); process.exit(1); };
let raw;
if (process.argv.includes("--stdin")) {
  raw = readFileSync(0,"utf8").trim();
} else if (existsSync(".env.neon")) {
  const matches = readFileSync(".env.neon","utf8").split(/\r?\n/).map(line => line.match(/^\s*(?:export\s+)?DATABASE_URL\s*=\s*(.*?)\s*$/)).filter(Boolean);
  if (matches.length !== 1) fail("Add exactly one DATABASE_URL= line to .env.neon.");
  raw = matches[0][1];
} else {
  raw = process.env.DATABASE_URL || "";
}
raw = raw.trim();
if (!raw) fail("Missing DATABASE_URL. Copy your Neon connection string into .env.neon.");
raw = raw.replace(/^psql\s+/, "").trim();
if ((raw.startsWith("'") && raw.endsWith("'")) || (raw.startsWith('"') && raw.endsWith('"'))) raw = raw.slice(1,-1);
raw = raw.replace(/^psql\s+/, "").trim();
if ((raw.startsWith("'") && raw.endsWith("'")) || (raw.startsWith('"') && raw.endsWith('"'))) raw = raw.slice(1,-1);
let url;
try { url = new URL(raw); } catch { fail("Invalid DATABASE_URL format. Copy the PostgreSQL connection string from Neon."); }
if (!["postgres:","postgresql:"].includes(url.protocol)) fail("DATABASE_URL must be a PostgreSQL URI.");
if (!url.hostname.endsWith(".neon.tech")) fail("DATABASE_URL must point to a Neon endpoint.");
if (url.pathname !== "/borrower") fail("Select the borrower database in Neon Connect (not neondb).");
if (!url.username || !url.password) fail("The Neon URI is missing its username or password.");
if (url.username !== "borrower_owner") fail("Select borrower_owner as the role in Neon Connect.");
url.protocol = "postgresql:";
url.hostname = url.hostname.replace(/-pooler(?=\.)/, "");
url.searchParams.set("sslmode","require");
process.stdout.write(url.href);
