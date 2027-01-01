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
ReactDOM.createRoot(rootElement).render(React.createElement(NestorApp));
`;

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Nestor : menus &amp; courses</title>
<meta name="description" content="Planification de menus et liste de courses, 100 % locale : aucune donnée n'est envoyée." />
<script>
window.addEventListener("error", function (e) {
  var el = document.getElementById("nestor-root");
  if (el && !el.dataset.failed) {
    el.dataset.failed = "1";
    el.innerHTML = '<div style="font-family:sans-serif;padding:2rem;color:#b91c1c">Erreur de chargement : ' + String((e && e.message) || "script") + " — recharge la page, ou essaie https://cdn.jsdelivr.net/gh/vdelport75/nestor@main/app.html</div>";
  }
});
</script>
<script src="https://cdn.tailwindcss.com"></script>
<script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"></script>
<script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"></script>
<script crossorigin src="https://unpkg.com/framer-motion@11/dist/framer-motion.js"></script>
<script src="https://unpkg.com/@babel/standalone@7/babel.min.js"></script>
</head>
<body>
<div id="nestor-root"><p style="font-family:sans-serif;padding:2rem;color:#617068">Chargement de Nestor…</p></div>
<script type="text/babel" data-presets="react">
${prelude}${source}${mount}
</script>
</body>
</html>
`;
fs.writeFileSync(outPath, html);
console.log("app.html généré :", outPath, "(" + html.length + " octets)");
