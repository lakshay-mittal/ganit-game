// Build script: runs tests, bundles & hashes JS/CSS into opaque /assets/b.<hash>.* files in dist/
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const DIST_ASSETS = path.join(DIST, "assets");

function ensureCleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function shortHash(content) {
  return crypto.createHash("sha256").update(content).digest("hex").slice(0, 10);
}

function resolveConfigJs() {
  const envUrl = process.env.SUPABASE_URL;
  const envKey = process.env.SUPABASE_ANON_KEY;
  const envGoogleId = process.env.GOOGLE_CLIENT_ID || "";
  if (envUrl && envKey) {
    return `window.GPL_CONFIG = ${JSON.stringify({
      SUPABASE_URL: envUrl,
      SUPABASE_ANON_KEY: envKey,
      GOOGLE_CLIENT_ID: envGoogleId,
    })};\n`;
  }
  const localPath = path.join(ROOT, "backend", "config", "config.js");
  if (fs.existsSync(localPath)) {
    return fs.readFileSync(localPath, "utf8") + "\n";
  }
  return "window.GPL_CONFIG = {};\n";
}

function stripJsLineComments(js) {
  return js
    .split("\n")
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n")
    .replace(/\n{2,}/g, "\n");
}

function stripCssComments(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function build() {
  ensureCleanDir(DIST);
  fs.mkdirSync(DIST_ASSETS, { recursive: true });

  // 1. Copy static assets (favicon, og-preview, etc.)
  const srcAssets = path.join(ROOT, "frontend", "assets");
  if (fs.existsSync(srcAssets)) {
    for (const file of fs.readdirSync(srcAssets)) {
      fs.copyFileSync(path.join(srcAssets, file), path.join(DIST_ASSETS, file));
    }
  }

  // 2. Bundle & hash CSS
  const rawCss = fs.readFileSync(path.join(ROOT, "frontend", "css", "style.css"), "utf8");
  const minCss = stripCssComments(rawCss);
  const cssHash = shortHash(minCss);
  const cssOutName = `b.${cssHash}.css`;
  fs.writeFileSync(path.join(DIST_ASSETS, cssOutName), minCss);

  // 3. Bundle & hash all frontend JS + config into one opaque file
  const jsFiles = [
    "frontend/js/supabase-client.js",
    "frontend/js/audio.js",
    "frontend/js/fx.js",
    "frontend/js/questions.js",
    "frontend/js/ai-questions.js",
    "frontend/js/sutra.js",
    "frontend/js/landing3d.js",
    "frontend/js/game.js",
  ];
  const jsParts = [resolveConfigJs()];
  for (const rel of jsFiles) {
    jsParts.push(`;(function(){\n${fs.readFileSync(path.join(ROOT, rel), "utf8")}\n})();`);
  }
  const bundledJs = stripJsLineComments(jsParts.join("\n"));
  const jsHash = shortHash(bundledJs);
  const jsOutName = `b.${jsHash}.js`;
  fs.writeFileSync(path.join(DIST_ASSETS, jsOutName), bundledJs);

  // 4. Rewrite index.html to point only to opaque hashed assets
  let html = fs.readFileSync(path.join(ROOT, "frontend", "index.html"), "utf8");
  html = html.replace(
    /<link rel="stylesheet" href="\/css\/style\.css(?:\?v=\d+)?"\s*\/>/,
    `<link rel="stylesheet" href="/assets/${cssOutName}" />`
  );
  html = html.replace(
    /\s*<script src="\/backend\/config\/config\.js"><\/script>[\s\S]*?<script src="\/js\/game\.js(?:\?v=\d+)?"><\/script>/,
    `\n  <script src="/assets/${jsOutName}"></script>`
  );

  html = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\n{2,}/g, "\n");

  fs.writeFileSync(path.join(DIST, "index.html"), html);
  console.log(`Built opaque bundle: /assets/${cssOutName}, /assets/${jsOutName}`);
}

if (require.main === module) {
  build();
}

module.exports = { build };
