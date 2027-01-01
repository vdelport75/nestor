// Génère app.html (version autonome déployable sur GitHub Pages) à partir du canvas React.
// Usage : node tools/build-app-html.js
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const canvasPath = path.join(root, "vibe", "nestor-menu-courses", "CANVAS.md");
const outPath = path.join(root, "app.html");

let source = fs.readFileSync(canvasPath, "utf8");
source = source.replace(/^---\n[\s\S]*?\n---\n/, ""); // frontmatter
source = source.split("\n").filter(line => !line.startsWith("import ")).join("\n");
source = source.replace(/export default function NestorApp/, "function NestorApp");

// framer-motion v11 en UMD expose window.Motion (pas window.framerMotion).
// Repli de secours si le CDN échoue : motion = composant transparent, pour ne jamais avoir de page blanche.
const prelude = `const { useEffect, useMemo, useRef, useState } = React;
const FM = window.Motion || window.framerMotion || {};
const useMotionValue = FM.useMotionValue || function (v) { return { get: function () { return v; }, set: function () {}, on: function () { return function () {}; } }; };
const useTransform = FM.useTransform || function (mv) { return mv; };
const MOTION_PROPS = ["initial","animate","exit","variants","transition","whileHover","whileTap","whileFocus","whileInView","whileDrag","drag","dragConstraints","dragElastic","dragMomentum","layout","layoutId","onAnimationComplete","onDragStart","onDragEnd","viewport"];
const motion = FM.motion || new Proxy({}, { get: function (_, tag) {
  return function MotionFallback(props) {
    const p = props || {};
    const rest = {};
    Object.keys(p).forEach(function (k) { if (k !== "children" && MOTION_PROPS.indexOf(k) === -1) rest[k] = p[k]; });
    const cleanStyle = {};
    if (p.style) Object.keys(p.style).forEach(function (k) { const v = p.style[k]; if (typeof v === "number" || typeof v === "string") cleanStyle[k] = v; });
    rest.style = cleanStyle;
    return React.createElement(String(tag), rest, p.children);
  };
} });
`;
const mount = `
const rootElement = document.getElementById("nestor-root");
rootElement.dataset.mounted = "1";
ReactDOM.createRoot(rootElement).render(React.createElement(NestorApp));
`;

// Diagnostic non destructif : bandeau fixe en haut, jamais dans #nestor-root.
const diag = `<script>
window.__diag = [];
window.addEventListener("error", function (e) {
  if (e && e.target && e.target.tagName === "IMG") { window.__diag.push("img:" + (e.target.currentSrc || e.target.src)); return; }
  var msg = (e && e.message) ? e.message : "error";
  var where = (e && e.filename) ? (e.filename.split("/").pop() + ":" + e.lineno) : "";
  var res = (e && e.target && e.target.src) ? (" ressource:" + e.target.src) : "";
  window.__diag.push("ERR " + msg + " " + where + res);
  var b = document.getElementById("diag-banner");
  if (b) { b.style.display = "block"; b.textContent = "Diagnostic Nestor : " + window.__diag.join(" | "); }
}, true);
setTimeout(function () {
  var r = document.getElementById("nestor-root");
  if (r && !r.dataset.mounted) {
    window.__diag.push("app non montee apres 8s");
    var b = document.getElementById("diag-banner");
    if (b) { b.style.display = "block"; b.textContent = "Diagnostic Nestor : " + window.__diag.join(" | "); }
  }
}, 8000);
</script>`;

const head = `<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Nestor : menus &amp; courses</title>
<meta name="description" content="Planification de menus et liste de courses, 100 % locale : aucune donnée n'est envoyée." />
<link rel="icon" type="image/png" sizes="32x32" href="__NESTOR_FAVICON__" />
<link rel="apple-touch-icon" sizes="192x192" href="__NESTOR_LOGO_ICON__" />
${diag}
<script src="https://cdn.tailwindcss.com"></script>
<script crossorigin="anonymous" src="https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js"></script>
<script>window.__diag.push("react:" + typeof window.React);</script>
<script crossorigin="anonymous" src="https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js"></script>
<script>window.__diag.push("react-dom:" + typeof window.ReactDOM);</script>
<script crossorigin="anonymous" src="https://cdn.jsdelivr.net/npm/framer-motion@11/dist/framer-motion.js"></script>
<script>window.__diag.push("motion:" + typeof (window.Motion || window.framerMotion));</script>
<script crossorigin="anonymous" src="https://cdn.jsdelivr.net/npm/@babel/standalone@7/babel.min.js"></script>
<script>window.__diag.push("babel:" + typeof window.Babel);</script>
</head>`;

const b64icon = fs.readFileSync(path.join(__dirname, "logo-icon192.b64"), "utf8").trim();
const b64fav = fs.readFileSync(path.join(__dirname, "logo-favicon32.b64"), "utf8").trim();
const iconUri = "data:image/png;base64," + b64icon;
const favUri = "data:image/png;base64," + b64fav;
source = source.split("__NESTOR_LOGO_ICON__").join(iconUri);
const headFinal = head.split("__NESTOR_FAVICON__").join(favUri).split("__NESTOR_LOGO_ICON__").join(iconUri);

const html = `<!DOCTYPE html>
<html lang="fr">
${headFinal}
<body>
<div id="diag-banner" style="display:none;position:fixed;top:0;left:0;right:0;z-index:9999;background:#b91c1c;color:#fff;font:12px/1.5 monospace;padding:6px 10px;white-space:pre-wrap"></div>
<div id="nestor-root"><p style="font-family:sans-serif;padding:2rem;color:#617068">Chargement de Nestor…</p></div>
<script type="text/babel" data-presets="react">
${prelude}${source}${mount}
</script>
</body>
</html>
`;
fs.writeFileSync(outPath, html);
console.log("app.html généré :", outPath, "(" + html.length + " octets)");
