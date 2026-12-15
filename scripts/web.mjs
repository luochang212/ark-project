import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const licenses = [
  "@endfield-ui/react",
  "react",
  "react-dom",
  "lucide-react",
  "three",
  "meshoptimizer",
]
  .map(
    (name) =>
      name +
      "\n" +
      readFileSync(
        "node_modules/" + name + (name === "meshoptimizer" ? "/LICENSE.md" : "/LICENSE"),
        "utf8",
      ),
  )
  .join("\n");
// The single file is a copy of this project too, so it carries its own ISC notice.
const models = readFileSync("MODEL.md", "utf8");
const notice = readFileSync("LICENSE", "utf8");
let html = readFileSync("dist/index.html", "utf8");
// Keep the tab icon when index.html is copied without its asset directory.
const icon = readFileSync("dist/icon-192.png", "base64");
html = html.replace('href="./icon-192.png"', `href="data:image/png;base64,${icon}"`);
const revision = process.env.GITHUB_SHA;
if (/^[a-f0-9]{40}$/i.test(revision ?? ""))
  html = html.replace("</head>", `<meta name="build-revision" content="${revision}"></head>`);
writeFileSync(
  "dist/index.html",
  // A function replacement keeps "$&" patterns in a license text from rewriting the HTML.
  html.replace(
    "</body>",
    () => "<!-- " + licenses + "\n" + models + "-->\n<!-- ISC\n" + notice + "-->\n</body>",
  ),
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

// 决策档案独立发布，不增加应急应用的预缓存体积。
const atlas = execFileSync("adrkit", ["atlas", "--theme", "signal", "--lang", "zh"], {
  encoding: "utf8",
  maxBuffer: 16 * 1024 * 1024,
});
mkdirSync("dist/adr", { recursive: true });
writeFileSync(
  "dist/adr/index.html",
  atlas.replace(/(<title>|<h1>|<span class="page-brand">)ark-project/g, "$1方舟计划"),
);
