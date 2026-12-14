import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const license = readFileSync("node_modules/@endfield-ui/react/LICENSE", "utf8");
let html = readFileSync("dist/index.html", "utf8");
// Keep the tab icon when index.html is copied without its asset directory.
const icon = readFileSync("dist/icon-192.png", "base64");
html = html.replace('href="./icon-192.png"', `href="data:image/png;base64,${icon}"`);
const revision = process.env.GITHUB_SHA;
if (/^[a-f0-9]{40}$/i.test(revision ?? ""))
  html = html.replace("</head>", `<meta name="build-revision" content="${revision}"></head>`);
writeFileSync(
  "dist/index.html",
  html.replace("</body>", "<!-- @endfield-ui/react\n" + license + "-->\n</body>"),
);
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
