import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

// Cloudflare can serve the last version of the HTML during rollout. Keep its
// hashed Next.js assets for one more release, without retaining old pages.
const cache = ".wrangler/last-public-assets.json";
const root = "out/_next/static";
const allowed = /^(chunks|media)\/[a-zA-Z0-9_.-]+\.(js|css|woff2|svg)$/;
const current = {};
for (const dir of ["chunks", "media"]) {
  for (const file of readdirSync(join(root, dir), { withFileTypes: true })) {
    const name = dir + "/" + file.name;
    if (file.isFile() && allowed.test(name))
      current[name] = readFileSync(join(root, name), "base64");
  }
}

let restored = 0;
if (existsSync(cache)) {
  const previous = JSON.parse(readFileSync(cache, "utf8"));
  for (const [name, bytes] of Object.entries(previous)) {
    if (allowed.test(name) && !(name in current)) {
      writeFileSync(join(root, name), bytes, {
        encoding: "base64",
        flag: "wx",
      });
      restored++;
    }
  }
}
console.log("Retained", restored, "assets from the previous deployment.");
const dry = process.argv.includes("--dry-run");
execFileSync(
  process.execPath,
  [
    "node_modules/wrangler/bin/wrangler.js",
    "deploy",
    "--env",
    "production",
    ...(dry ? ["--dry-run"] : []),
  ],
  { stdio: "inherit" },
);

if (!dry) {
  mkdirSync(".wrangler", { recursive: true });
  writeFileSync(cache, JSON.stringify(current));
}
