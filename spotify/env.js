// Tiny .env.local reader for the local scripts (no dotenv dependency).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const NEW_PATH = path.join(dir, ".env.local");
// Older location, from when this folder was called functions/. Still read if it exists.
const OLD_PATH = path.join(dir, "..", "functions", ".env.local");

export const ENV_PATH = !fs.existsSync(NEW_PATH) && fs.existsSync(OLD_PATH) ? OLD_PATH : NEW_PATH;

export function readEnv() {
  if (!fs.existsSync(ENV_PATH)) return {};
  const env = {};
  for (const line of fs.readFileSync(ENV_PATH, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

export function writeEnvValue(key, value) {
  const lines = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, "utf8").split(/\r?\n/) : [];
  const idx = lines.findIndex((l) => l.startsWith(`${key}=`));
  if (idx >= 0) lines[idx] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
  fs.writeFileSync(ENV_PATH, lines.filter((l, i) => l || i < lines.length - 1).join("\n") + "\n");
}
