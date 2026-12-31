"use strict";
// Headless harness for the Nestor React canvas: minimal JSX transform + mini React runtime + click simulation.
const fs = require("fs");
const path = require("path");

const CANVAS_PATH = process.env.NESTOR_CANVAS_PATH || path.join(__dirname, "..", "vibe", "nestor-menu-courses", "CANVAS.md");

// ---------- JSX transform ----------
function transform(src) {
  let i = 0;
  const n = src.length;
  let out = "";
  let lastSig = ""; // last significant char in JS mode
  let lastWord = ""; // last identifier/keyword
  let lastTwo = "";

  function bump(ch) {
    lastTwo = (lastTwo + ch).slice(-2);
    lastSig = ch;
  }

  function isJsxStart() {
    const c = src[i + 1];
    if (!c || !/[A-Za-z]/.test(c)) return false;
    if (lastSig === "" ) return true;
    if ("(,=:[!&|?{};+-*%^~<>".includes(lastSig)) return true;
    if (lastTwo === "=>") return true;
    if (["return", "case", "typeof", "void", "delete", "else", "do", "in", "of", "new", "yield", "await"].includes(lastWord)) return true;
    return false;
  }

  function scanJs(stopChar) {
    let depth = 0;
    while (i < n) {
      const ch = src[i];
      // comments
      if (ch === "/" && src[i + 1] === "/") {
        let j = src.indexOf("\n", i);
        if (j === -1) j = n;
        out += src.slice(i, j); i = j; continue;
      }
      if (ch === "/" && src[i + 1] === "*") {
        let j = src.indexOf("*/", i + 2);
        if (j === -1) throw new Error("unterminated comment");
        out += src.slice(i, j + 2); i = j + 2; continue;
      }
      // strings
      if (ch === "'" || ch === '"') {
        let j = i + 1;
        while (j < n && src[j] !== ch) { if (src[j] === "\\") j++; j++; }
        const tok = src.slice(i, j + 1); out += tok; i = j + 1;
        bump(tok[tok.length - 1]); lastWord = ""; continue;
      }
      // template literal
      if (ch === "`") {
        out += ch; i++;
        while (i < n && src[i] !== "`") {
          if (src[i] === "\\") { out += src.slice(i, i + 2); i += 2; continue; }
          if (src[i] === "$" && src[i + 1] === "{") {
            out += "${"; i += 2;
            scanJs("}");
            out += "}"; // scanJs already consumed the closing brace
            continue;
          }
          out += src[i]; i++;
        }
        out += "`"; i++;
        bump("`"); lastWord = ""; continue;
      }
      // braces / stop char
      if (ch === "{") { depth++; out += ch; i++; bump(ch); lastWord = ""; continue; }
      if (ch === "}") {
        if (depth === 0 && stopChar === "}") { i++; return; }
        depth--; out += ch; i++; bump(ch); lastWord = ""; continue;
      }
      if (ch === "(") { depth++; out += ch; i++; bump(ch); lastWord = ""; continue; }
      if (ch === ")") {
        if (depth === 0 && stopChar === ")") { i++; return; }
        depth--; out += ch; i++; bump(ch); lastWord = ""; continue;
      }
      // JSX start?
      if (ch === "<" && isJsxStart()) {
        out += parseElement();
        lastSig = "x"; lastTwo = "xx"; lastWord = "";
        continue;
      }
      // identifiers / keywords
      if (/[A-Za-z0-9_$]/.test(ch)) {
        let j = i;
        while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
        const word = src.slice(i, j);
        out += word; i = j;
        lastWord = word; bump(word[word.length - 1]);
        continue;
      }
      // whitespace
      if (/\s/.test(ch)) { out += ch; i++; continue; }
      // other punctuation
      out += ch; i++; bump(ch); lastWord = "";
    }
  }

  function skipWs() {
    while (i < n && /\s/.test(src[i])) i++;
  }

  function parseElement() {
    // src[i] === '<'
    i++;
    let j = i;
    while (j < n && /[A-Za-z0-9_$.]/.test(src[j])) j++;
    const name = src.slice(i, j);
    i = j;
    if (!name) throw new Error("bad JSX tag at " + i);
    const tagExpr = /^[a-z]/.test(name) && !name.includes(".") ? JSON.stringify(name) : name;
    const attrs = [];
    const spreads = [];
    let selfClosing = false;
    while (true) {
      skipWs();
      if (src[i] === "/" && src[i + 1] === ">") { i += 2; selfClosing = true; break; }
      if (src[i] === ">") { i++; break; }
      if (src[i] === "{") {
        i++;
        const before = out.length; out += "";
        scanJs("}");
        spreads.push(out.slice(before));
        out = out.slice(0, before);
        continue;
      }
      let k = i;
      while (k < n && /[A-Za-z0-9_$-]/.test(src[k])) k++;
      const attrName = src.slice(i, k);
      i = k;
      skipWs();
      if (src[i] === "=") {
        i++; skipWs();
        if (src[i] === '"' || src[i] === "'") {
          const q = src[i];
          let m = i + 1;
          while (m < n && src[m] !== q) { if (src[m] === "\\") m++; m++; }
          attrs.push([attrName, JSON.stringify(src.slice(i + 1, m))]);
          i = m + 1;
        } else if (src[i] === "{") {
          i++;
          const before = out.length;
          scanJs("}");
          const expr = out.slice(before);
          out = out.slice(0, before);
          attrs.push([attrName, expr]);
        } else {
          throw new Error("bad attr value at " + i);
        }
      } else {
        attrs.push([attrName, "true"]);
      }
    }
    let propsCode;
    const plain = attrs.map(([k, v]) => `${JSON.stringify(k)}: ${v}`).join(", ");
    if (spreads.length === 0) {
      propsCode = attrs.length ? `{ ${plain} }` : "null";
    } else {
      propsCode = `Object.assign({ ${plain} }, ${spreads.join(", ")})`;
    }
    const children = [];
    if (!selfClosing) {
      while (true) {
        if (i >= n) throw new Error("unterminated JSX element " + name);
        if (src[i] === "<" && src[i + 1] === "/") {
          i += 2;
          let k = i;
          while (k < n && /[A-Za-z0-9_$.]/.test(src[k])) k++;
          const closing = src.slice(i, k);
          i = k; skipWs();
          if (src[i] !== ">") throw new Error("bad closing tag");
          i++;
          if (closing !== name) throw new Error(`mismatched closing ${closing} for ${name}`);
          break;
        }
        if (src[i] === "<") {
          children.push(parseElement());
          continue;
        }
        if (src[i] === "{") {
          i++;
          const before = out.length;
          scanJs("}");
          const expr = out.slice(before).trim();
          out = out.slice(0, before);
          if (expr) children.push(expr);
          continue;
        }
        // text
        let k = i;
        while (k < n && src[k] !== "<" && src[k] !== "{") k++;
        const raw = src.slice(i, k);
        i = k;
        const norm = raw.split("\n").map(s => s.trim()).filter(Boolean).join(" ");
        if (norm) children.push(JSON.stringify(norm));
      }
    }
    return `React.createElement(${tagExpr}, ${propsCode}${children.length ? ", " + children.join(", ") : ""})`;
  }

  scanJs(null);
  return out;
}

// ---------- read canvas ----------
let raw = fs.readFileSync(CANVAS_PATH, "utf8");
raw = raw.replace(/^---\n[\s\S]*?\n---\n/, "");
raw = raw.split("\n").filter(line => !line.startsWith("import ")).join("\n");
raw = raw.replace(/export default /, "module.exports = ");
const code = transform(raw);

// ---------- mini React ----------
class Component {
  constructor(props) { this.props = props; this.state = {}; }
  setState(patch) { this.state = { ...this.state, ...(typeof patch === "function" ? patch(this.state, this.props) : patch) }; dirty = true; }
}
Component.prototype.isReactComponent = true;

const React = {
  Component,
  createElement(type, props, ...children) {
    return { type, props: props || {}, children: children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false && c !== true && c !== "") };
  },
};

const instances = new Map();
let current = null;
let dirty = false;
let pendingEffects = [];
let tree = null;
let rootType = null;

function depsEqual(a, b) {
  if (!a || !b) return false;
  if (a.length !== b.length) return false;
  return a.every((v, k) => Object.is(v, b[k]));
}

function useState(initial) {
  const inst = current; const idx = inst.idx++;
  if (!inst.slots[idx]) inst.slots[idx] = { value: typeof initial === "function" ? initial() : initial };
  const slot = inst.slots[idx];
  return [slot.value, v => { slot.value = typeof v === "function" ? v(slot.value) : v; dirty = true; }];
}
function useMemo(fn, deps) {
  const inst = current; const idx = inst.idx++;
  const slot = inst.slots[idx];
  if (!slot || !depsEqual(slot.deps, deps)) {
    const value = fn();
    inst.slots[idx] = { deps, value };
    return value;
  }
  return slot.value;
}
function useRef(initial) {
  const inst = current; const idx = inst.idx++;
  if (!inst.slots[idx]) inst.slots[idx] = { current: initial };
  return inst.slots[idx];
}
function useEffect(cb, deps) {
  const inst = current; const idx = inst.idx++;
  const prev = inst.slots[idx];
  if (!prev || !depsEqual(prev.deps, deps)) {
    inst.slots[idx] = { deps, cb, cleanup: prev && prev.cleanup };
    pendingEffects.push(inst.slots[idx]);
  }
}

function renderEl(el, pathKey) {
  if (el === null || el === undefined || typeof el !== "object") return el;
  if (Array.isArray(el)) return el.map((c, k) => renderEl(c, `${pathKey}.${k}`));
  const { type, props, children } = el;
  if (typeof type === "function") {
    const key = `${pathKey}|${type.name || "fn"}`;
    if (type.prototype && type.prototype.isReactComponent) {
      let inst = instances.get(key);
      if (!inst) { inst = new type({ ...props, children }); instances.set(key, inst); }
      inst.props = { ...props, children };
      let out;
      try {
        out = inst.render();
        return renderEl(out, key);
      } catch (error) {
        if (typeof inst.componentDidCatch === "function") {
          inst.componentDidCatch(error);
          return renderEl(inst.render(), key);
        }
        throw error;
      }
    }
    let inst = instances.get(key);
    if (!inst) { inst = { slots: [], idx: 0 }; instances.set(key, inst); }
    inst.idx = 0;
    const prev = current; current = inst;
    let out;
    try {
      out = type({ ...props, children });
    } finally {
      current = prev;
    }
    return renderEl(out, key);
  }
  if (props && props.ref) props.ref.current = { tagName: String(type), focus() {}, scrollIntoView() {} };
  return { type, props, children: (children || []).map((c, k) => renderEl(c, `${pathKey}.${k}`)) };
}

function flush() {
  let guard = 0;
  while (dirty && guard++ < 100) {
    dirty = false;
    pendingEffects = [];
    tree = renderEl(React.createElement(rootType, {}), "root");
    const effs = pendingEffects;
    for (const slot of effs) {
      if (slot.cleanup) { try { slot.cleanup(); } catch (e) {} }
      const cleanup = slot.cb();
      slot.cleanup = typeof cleanup === "function" ? cleanup : undefined;
    }
  }
  if (guard >= 100) throw new Error("render loop detected");
  return tree;
}

// ---------- browser stubs ----------
const windowStub = { addEventListener() {}, removeEventListener() {}, scrollTo() {} };
const documentStub = {
  createElement: () => ({ style: {}, click() {}, remove() {}, select() {}, setAttribute() {}, appendChild() {} }),
  body: { appendChild() {}, removeChild() {} },
  getElementById: () => ({ scrollIntoView() {} }),
};
const navigatorStub = { clipboard: { writeText: async () => {} } };
const fetchStub = async () => { throw new Error("no network in harness"); };
class BlobStub { constructor(parts, opts) { this.parts = parts; this.opts = opts; } }
const urlStub = { createObjectURL: () => "blob:stub", revokeObjectURL() {} };
class FileReaderStub { readAsDataURL() { if (this.onerror) this.onerror(new Error("stub")); } readAsText(file) { this.result = file && file.content !== undefined ? file.content : "{}"; if (this.onload) this.onload(); } }
const storageData = new Map();
const localStorageStub = { getItem: k => (storageData.has(k) ? storageData.get(k) : null), setItem: (k, v) => storageData.set(k, String(v)), removeItem: k => storageData.delete(k), clear: () => storageData.clear() };

const motion = new Proxy({}, { get: () => "div" });
const useMotionValue = v => ({ set() {}, get: () => v });
const useTransform = () => 0;

const moduleObj = { exports: {} };
const fn = new Function(
  "React", "useState", "useMemo", "useRef", "useEffect",
  "window", "document", "navigator", "fetch", "Blob", "URL", "FileReader",
  "motion", "useMotionValue", "useTransform", "module", "exports", "localStorage", "FileReader",
  code
);
fn(React, useState, useMemo, useRef, useEffect, windowStub, documentStub, navigatorStub, fetchStub, BlobStub, urlStub, FileReaderStub, motion, useMotionValue, useTransform, moduleObj, moduleObj.exports, localStorageStub, FileReaderStub);
rootType = moduleObj.exports;
if (typeof rootType !== "function") throw new Error("no default export");

// ---------- tree helpers ----------
function walk(node, fn) {
  if (node === null || node === undefined) return;
  if (Array.isArray(node)) { node.forEach(c => walk(c, fn)); return; }
  if (typeof node !== "object") return;
  fn(node);
  (node.children || []).forEach(c => walk(c, fn));
}
function textOf(node) {
  let out = "";
  walk(node, n => {});
  const collect = n => {
    if (typeof n === "string") { out += n + " "; return; }
    if (Array.isArray(n)) { n.forEach(collect); return; }
    if (n && typeof n === "object") (n.children || []).forEach(collect);
  };
  collect(node);
  return out.replace(/\s+/g, " ").trim();
}
function findButtons() {
  const buttons = [];
  walk(tree, n => { if (n.type === "button") buttons.push(n); });
  return buttons;
}
function buttonByText(txt) {
  return findButtons().find(b => textOf(b).includes(txt));
}
function click(node, event = {}) {
  if (!node.props.onClick) throw new Error("no onClick on " + textOf(node));
  node.props.onClick({ preventDefault() {}, target: { value: "" }, ...event });
  flush();
}
function hasText(txt) { return textOf(tree).includes(txt); }
function dumpButtons() {
  return findButtons().map(b => `  - "${textOf(b).slice(0, 80)}"${b.props.disabled ? " [disabled]" : ""}`).join("\n");
}

// ---------- scenario ----------
function step(name, fn) {
  try {
    fn();
    console.log(`OK  ${name}`);
  } catch (e) {
    console.log(`FAIL ${name}: ${e.message}`);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
    process.exitCode = 1;
  }
}

console.log("=== montage initial ===");
dirty = true;
flush();
console.log("Ã©tape swipe visible:", hasText("Quâest-ce qui donne envie ?"));
console.log("boutons:", "\n" + dumpButtons());

step("swipe: 3 retenir, 1 Ã©carter", () => {
  click(buttonByText("Retenir â"));
  click(buttonByText("Retenir â"));
  click(buttonByText("Retenir â"));
  click(buttonByText("â Ãcarter"));
});
step("voir la shortlist", () => {
  const b = buttonByText("Voir ma shortlist");
  if (!b) throw new Error("bouton shortlist introuvable. Boutons: " + dumpButtons());
  click(b);
});
console.log("Ã©tape review visible:", hasText("idÃ©e") && hasText("Passer au menu de la semaine"));
console.log("boutons:", "\n" + dumpButtons());

step("assembler le menu", () => {
  const b = buttonByText("Assembler le menu â");
  if (!b) throw new Error("bouton assembler introuvable. Boutons: " + dumpButtons());
  click(b);
});
console.log("Ã©tape menu visible:", hasText("Compose ta semaine."));
console.log("boutons:", "\n" + dumpButtons());

step("complÃ©ter automatiquement", () => {
  const b = buttonByText("ComplÃ©ter automatiquement");
  if (b) click(b);
});

step("clic sur le bouton vert de validation", () => {
  const b = buttonByText("Valider et ouvrir les courses â");
  if (!b) throw new Error("bouton vert introuvable. Boutons: " + dumpButtons());
  click(b);
});
console.log("Ã©tape courses visible:", hasText("Ta liste, magasin par magasin."));
console.log("menuError affichÃ©:", hasText("Choisis une recette") || hasText("Ajoute au moins un repas"));
console.log("boutons:", "\n" + dumpButtons());
console.log("=== texte global (extrait) ===");
console.log(textOf(tree).slice(0, 600));

// ---------- scÃ©narios supplÃ©mentaires ----------
console.log("\n=== scÃ©nario B : shortlist vide ===");
step("reset via Recommencer", () => click(buttonByText("Recommencer")));
step("shortlist sans aucun swipe", () => click(buttonByText("Voir ma shortlist")));
step("assembler avec shortlist vide", () => click(buttonByText("Assembler le menu â")));
step("valider directement", () => click(buttonByText("Valider et ouvrir les courses â")));
console.log("courses visible:", hasText("Ta liste, magasin par magasin."));

console.log("\n=== scÃ©nario C : export bloquÃ© puis dÃ©bloquÃ© ===");
step("retour menu", () => click(buttonByText("Modifier le menu")));
step("revalider puis cliquer Copier (attendu: message de blocage explicite)", () => {
  click(buttonByText("Valider et ouvrir les courses â"));
  const copy = buttonByText("Stocks vÃ©rifiÃ©s Â· Copier la liste");
  console.log("  bouton copier aria-disabled:", copy && copy.props["aria-disabled"]);
  click(copy);
  console.log("  message de blocage visible:", hasText("Ã  confirmer dans la section orange"));
});
step("remplir une quantitÃ© manquante via champ", () => {
  const inputs = [];
  walk(tree, n => { if (n.type === "input" && n.props.type === "number") inputs.push(n); });
  console.log("  champs numÃ©riques trouvÃ©s:", inputs.length);
  // remplir tous les champs de quantitÃ©s manquantes (section orange) avec 200
  const missing = [];
  walk(tree, n => { if (n.type === "section" && n.props.id === "quantites-manquantes") missing.push(n); });
  console.log("  section quantites-manquantes trouvÃ©e:", missing.length > 0);
});
console.log("texte contient alerte quantitÃ©s:", hasText("quantitÃ©") && hasText("confirmer"));

console.log("\n=== scÃ©nario D : avertissements mÃ©tier visibles Ã  l'Ã©tape menu ===");
step("retour menu et vÃ©rification panneau Ã noter", () => {
  click(buttonByText("Modifier le menu"));
  console.log("  panneau avertissements:", hasText("Ã noter avant validation") ? "prÃ©sent" : "absent (normal si aucun avertissement)");
});

console.log("\n=== scÃ©nario E : dÃ©blocage complet de l'export ===");
step("remplir toutes les quantitÃ©s manquantes", () => {
  // repartir de l'Ã©tape courses
  if (!hasText("Ta liste, magasin par magasin.")) click(buttonByText("Valider et ouvrir les courses â"));
  const section = [];
  walk(tree, n => { if (n.type === "section" && n.props.id === "quantites-manquantes") section.push(n); });
  if (!section.length) throw new Error("section manquante introuvable");
  const inputs = [];
  walk(section[0], n => { if (n.type === "input") inputs.push(n); });
  console.log("  champs Ã  remplir:", inputs.length);
  inputs.forEach((input, k) => input.props.onChange({ target: { value: "200" } }));
  flush();
});
step("copier la liste dÃ©bloquÃ©e", () => {
  const copy = buttonByText("Stocks vÃ©rifiÃ©s Â· Copier la liste");
  console.log("  aria-disabled:", copy.props["aria-disabled"]);
  if (copy.props["aria-disabled"]) throw new Error("export encore bloquÃ© aprÃ¨s remplissage");
  click(copy);
  console.log("  statut copie:", hasText("Liste copiÃ©e") ? "copiÃ©e" : "autre");
});
console.log("badge prÃªt:", hasText("PrÃªte Ã  exporter"));

(async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
  flush();
  console.log("statut copie aprÃ¨s microtasks:", hasText("Liste copiÃ©e") ? "Liste copiÃ©e OK" : "INCONNU: " + textOf(tree).match(/Liste copiÃ©e[^.]*|Copie bloquÃ©e[^.]*/)?.[0]);
})();

console.log("\n=== scÃ©nario F : panneau historique Ã  lâÃ©tape shortlist ===");
step("reset puis shortlist", () => {
  click(buttonByText("Recommencer"));
  click(buttonByText("Voir ma shortlist"));
});
console.log("  panneau historique visible:", hasText("Historique local"));
console.log("  entrÃ©e de semaine visible:", hasText("Semaine du"));
console.log("  boutons export/import/effacer:", Boolean(buttonByText("Exporter lâhistorique (.json)")) && Boolean(buttonByText("Importer un historiqueâ¦")) && Boolean(buttonByText("Effacer lâhistorique local")));
console.log("  localStorage alimentÃ©:", storageData.has("nestor.history.v1"));

console.log("\n=== scÃ©nario G : effacement en deux clics ===");
step("effacer lâhistorique (2 clics)", () => {
  click(buttonByText("Effacer lâhistorique local"));
  click(buttonByText("Confirmer lâeffacement ?"));
});
console.log("  message effacement:", hasText("Historique local effacÃ©"));
console.log("  panneau vide:", hasText("Aucune semaine mÃ©morisÃ©e"));
console.log("  localStorage vidÃ©:", !storageData.has("nestor.history.v1"));

console.log("\n=== scÃ©nario H : import dâun historique JSON ===");
step("importer un fichier JSON", () => {
  const fileInputs = [];
  walk(tree, n => { if (n.type === "input" && n.props.type === "file") fileInputs.push(n); });
  if (!fileInputs.length) throw new Error("input fichier introuvable");
  const payload = { app: "nestor", version: 1, weeks: [{ week: "2026-12-21", at: "2026-12-27T10:00:00.000Z", slots: [{ type: "DÃ®ner", label: "Lundi soir", recipeId: "one-pot-poulet-orzo", servings: 2 }] }] };
  fileInputs[0].props.onChange({ target: { files: [{ content: JSON.stringify(payload) }], value: "" } });
  flush();
});
console.log("  statut import:", hasText("Historique importÃ© : 1 semaine"));
console.log("  entrÃ©e importÃ©e affichÃ©e:", hasText("21 dÃ©cembre 2026"));
console.log("  persistance localStorage:", storageData.has("nestor.history.v1") && storageData.get("nestor.history.v1").includes("2026-12-21"));
