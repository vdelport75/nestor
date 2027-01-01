#!/usr/bin/env node
"use strict";
/*
 * Extrait le tableau `recipes` (données pures) du canvas Vibe vers
 * tools/embedded-recipes.json, utilisé comme catalogue de repli hors ligne
 * par tools/weekly-recipes.js --source=embedded.
 *
 * Usage : node tools/export-embedded.js [chemin/vers/CANVAS.md]
 */
const fs = require("fs");
const path = require("path");

const canvasPath = process.argv[2] || path.join(__dirname, "..", "vibe", "nestor-menu-courses", "CANVAS.md");
const source = fs.readFileSync(canvasPath, "utf8");
const start = source.indexOf("const item =");
const recipesStart = source.indexOf("const recipes = [");
if (start < 0 || recipesStart < 0) throw new Error("Marques introuvables dans le canvas");
const end = source.indexOf("\n];", recipesStart);
if (end < 0) throw new Error("Fin du tableau recipes introuvable");
const code = source.slice(start, end + 3);
const recipes = new Function(`${code}\nreturn recipes;`)();

const GLUTEN_HINT = /pâtes|orzo|lasagne|galette|penne|rigatoni|couscous|semoule|quiche|pizza|pain|crêpe/i;
const out = recipes.map(r => ({
  ...r,
  gluten: GLUTEN_HINT.test(`${r.starch || ""} ${r.title || ""} ${(r.tags || []).join(" ")}`),
  pst: /pst/i.test((r.tags || []).join(" ")) || /protéines de soja/i.test(r.title || ""),
}));

fs.writeFileSync(path.join(__dirname, "embedded-recipes.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`${out.length} recettes exportées depuis le canvas vers tools/embedded-recipes.json`);
