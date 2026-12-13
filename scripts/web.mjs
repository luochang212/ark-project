import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const assets = ["index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon.svg"];
const hash = createHash("sha256");
for (const path of assets) hash.update(readFileSync("dist/" + path));
const worker = readFileSync("scripts/worker.js", "utf8");
writeFileSync(
  "dist/sw.js",
  'const version="' +
    hash.update(worker).digest("hex").slice(0, 16) +
    '";\nconst assets=' +
    JSON.stringify(assets) +
    ";\n" +
    worker,
);
