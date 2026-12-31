// GÃ©nÃ¨re app.html (version autonome dÃ©ployable sur GitHub Pages) Ã  partir du canvas React.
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

const prelude = `const { useEffect, useMemo, useRef, useState } = React;
const { motion, useMotionValue, useTransform } = window.framerMotion;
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
<meta name="description" content="Planification de menus et liste de courses, 100 % locale : aucune donnÃ©e n'est envoyÃ©e." />
<script src="https://cdn.tailwindcss.com"></script>
<script crossorigin src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"></script>
<script crossorigin src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"></script>
<script crossorigin src="https://unpkg.com/framer-motion@11/dist/framer-motion.js"></script>
<script src="https://unpkg.com/@babel/standalone@7/babel.min.js"></script>
</head>
<body>
<div id="nestor-root"></div>
<script type="text/babel" data-presets="react">
${prelude}${source}${mount}
</script>
</body>
</html>
`;
fs.writeFileSync(outPath, html);
console.log("app.html gÃ©nÃ©rÃ© :", outPath, "(" + html.length + " octets)");
