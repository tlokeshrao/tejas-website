// Splits part of the Prop lab's data out of the public site.
//
//   EXPERIMENTS_KEY=<base64 32 bytes> node scripts/protect-experiments.mjs <dir with full games.csv, fd.csv, picks.csv>
//
// Writes into public/data/experiments/:
//   games.csv, picks.csv  copies with some columns blanked
//   ticks.csv             without the rows built from the blanked columns (first column "line")
//   fd.csv                header only
//   extra.enc             the full three files, gzipped then AES-256-GCM encrypted (12-byte IV first)
// The key never goes in the repo: it lives in Firestore at private/experiments, readable only by listed uids.
import { createCipheriv, randomBytes } from "node:crypto";
import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync } from "node:fs";

const [src] = process.argv.slice(2);
const key = Buffer.from(process.env.EXPERIMENTS_KEY ?? "", "base64");
if (!src || key.length !== 32) { console.error("usage: EXPERIMENTS_KEY=<base64 32 bytes> node scripts/protect-experiments.mjs <dir>"); process.exit(1); }
const out = new URL("../public/data/experiments/", import.meta.url).pathname;
const BLANK = { games: ["line", "ls", "lconf", "over", "under"], picks: ["line", "over", "under"] };

function split(line) { const r = []; let c = "", q = false; for (const ch of line) { if (ch === '"') { q = !q; c += ch; } else if (ch === "," && !q) { r.push(c); c = ""; } else c += ch; } r.push(c); return r; }
function strip(text, cols) {
  const lines = text.split("\n"), head = split(lines[0]), idx = cols.map((c) => head.indexOf(c));
  if (idx.some((i) => i < 0)) throw new Error("missing column in " + lines[0]);
  return lines.map((l, n) => { if (n === 0 || !l) return l; const f = split(l); if (f.length !== head.length) throw new Error("bad row " + n); idx.forEach((i) => (f[i] = "")); return f.join(","); }).join("\n");
}

const full = Object.fromEntries(["games", "fd", "picks", "ticks"].map((n) => [n, readFileSync(`${src}/${n}.csv`, "utf8")]));
writeFileSync(out + "games.csv", strip(full.games, BLANK.games));
writeFileSync(out + "picks.csv", strip(full.picks, BLANK.picks));
writeFileSync(out + "ticks.csv", full.ticks.split("\n").filter((l, n) => n === 0 || !l.startsWith("line,")).join("\n"));
writeFileSync(out + "fd.csv", full.fd.split("\n")[0] + "\n");
const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv);
const body = Buffer.concat([c.update(gzipSync(JSON.stringify(full))), c.final()]);
writeFileSync(out + "extra.enc", Buffer.concat([iv, body, c.getAuthTag()]));
console.log("wrote trimmed games/picks/fd and extra.enc");
