"use strict";
/*
 * Tests du pipeline hebdomadaire (tools/weekly-recipes.js) avec réseau mocké :
 *  - scénario A : Spoonacular OK -> source "spoonacular", filtres, 7 repas, dry-run sans écriture
 *  - scénario B : Spoonacular 401 -> repli TheMealDB
 *  - scénario C : tout le réseau down -> repli catalogue embarqué, anti-répétition
 *  - scénario D : écriture réelle dans un bac à sable (tmp) avec signature {spoonacularId}
 *
 * Lancer depuis la racine du projet :  node tests/weekly-recipes-mock.test.js
 */
const assert = require("assert");
const { spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PRELOAD = path.join(__dirname, "mock-fetch-preload.js");
const SCRIPT = path.join(ROOT, "tools", "weekly-recipes.js");

let passed = 0;
function ok(cond, label) {
  assert.ok(cond, label);
  passed += 1;
  console.log(`  ok - ${label}`);
}

function run(args, env, cwd, script) {
  const logFile = path.join(os.tmpdir(), `nestor-mock-${env.MOCK_SCENARIO}-${process.pid}-${Math.random().toString(36).slice(2)}.log`);
  const res = spawnSync(process.execPath, ["-r", PRELOAD, script || SCRIPT, ...args], {
    cwd: cwd || ROOT,
    env: Object.assign({}, process.env, env, { MOCK_LOG: logFile }),
    encoding: "utf8",
    timeout: 90000,
  });
  const urls = fs.existsSync(logFile) ? fs.readFileSync(logFile, "utf8") : "";
  try { fs.unlinkSync(logFile); } catch (e) { /* ignore */ }
  return { status: res.status, stdout: res.stdout || "", stderr: res.stderr || "", all: (res.stdout || "") + (res.stderr || ""), urls };
}

console.log("Scénario A : Spoonacular OK (dry-run)");
{
  const weekBefore = fs.readFileSync(path.join(ROOT, "data", "week.json"), "utf8");
  const r = run(["--dry-run"], { SPOONACULAR_KEY: "TESTKEY", MOCK_SCENARIO: "spoonacular-ok" });
  ok(r.status === 0, `exit 0 (stderr: ${(r.stderr || "").slice(0, 300)})`);
  ok(r.stdout.includes("Spoonacular : 16 recettes interrogées, 6 dîners et 4 déjeuners retenus"), "16 recettes interrogées, 6 dîners + 4 déjeuners retenus après filtres");
  ok(r.stdout.includes("Semaine du 2027-01-04 (spoonacular) : 7 repas = 5 dîners + 2 déjeuners"), "7 repas = 5 dîners + 2 déjeuners pour la semaine du 2027-01-04");
  ok(r.stdout.split("\n").filter(l => l.startsWith("  - [") && l.includes(", signature")).length === 2, "2 signatures présentes");
  ok(/rejets : .*allium/.test(r.stdout), "rejet allium (ail/oignon) compté");
  ok(/rejets : .*lait de vache/.test(r.stdout), "rejet lait de vache compté");
  ok(/rejets : .*omelette/.test(r.stdout), "rejet omelette compté");
  ok(/rejets : .*trop long \(45 min/.test(r.stdout), "garde-fou client > 30 min appliqué malgré un score de 99");
  ok(r.stdout.includes("Saumon grillé et riz (id sp-107"), "saumon (meilleur score) retenu");
  ok(r.stdout.includes("Crumble de soja protéiné aux légumes (id sp-109, score 70, 15 min)") && r.stdout.includes("[dinner, PST]"), "1 seul repas PST visé et atteint");
  ok(r.stdout.includes("Salade de quinoa aux herbes (id sp-302") && r.stdout.includes("Soupe de légumes du jardin (id sp-201"), "2 déjeuners retenus (soupe + salade)");
  ok(!r.stdout.includes("Bœuf bourguignon") && !r.stdout.includes("Omelette") && !r.stdout.includes("Gratin dauphinois") && !r.stdout.includes("Soupe à l'ail"), "recettes interdites absentes du menu");
  ok(r.urls.includes("license=true"), "paramètre license=true envoyé (licence ouverte)");
  ok(r.urls.includes("maxReadyTime=30"), "paramètre maxReadyTime=30 envoyé");
  ok(r.urls.includes("excludeIngredients=garlic%2Conion"), "exclusion ail/oignon côté serveur");
  ok(r.urls.includes("instructionsRequired=true"), "instructions requises");
  ok(r.urls.includes("apiKey=TESTKEY"), "clé API passée en paramètre");
  ok(r.urls.includes("type=main+course") && r.urls.includes("type=soup") && r.urls.includes("type=salad"), "3 requêtes complexSearch (plat/soupe/salade)");
  ok(r.stdout.includes("--dry-run : aucun fichier écrit"), "dry-run confirmé");
  ok(fs.readFileSync(path.join(ROOT, "data", "week.json"), "utf8") === weekBefore, "dry-run : data/week.json inchangé");
}

console.log("Scénario B : Spoonacular 401 -> repli TheMealDB");
{
  const r = run(["--dry-run"], { SPOONACULAR_KEY: "BADKEY", MOCK_SCENARIO: "spoonacular-401" });
  ok(r.status === 0, "exit 0");
  ok(r.all.includes("Spoonacular indisponible (HTTP 401"), "401 remonté proprement");
  ok(r.all.includes("repli sur TheMealDB"), "message de repli TheMealDB");
  ok(r.stdout.includes("TheMealDB :"), "TheMealDB interrogé");
  ok(r.stdout.includes("(themealdb) : 7 repas = 5 dîners + 2 déjeuners"), "menu complet généré via TheMealDB");
  ok(r.stdout.includes("(id mealdb-60004") === false, "recette à l'ail rejetée en repli aussi");
  ok(r.stdout.includes("Salade grecque à la feta (mock) (id mealdb-60003"), "feta tolérée (chèvre/feta OK)");
}

console.log("Scénario C : réseau coupé -> catalogue embarqué + anti-répétition");
{
  const r = run(["--dry-run"], { SPOONACULAR_KEY: "TESTKEY", MOCK_SCENARIO: "all-down" });
  ok(r.status === 0, "exit 0 malgré la panne réseau totale");
  ok(r.all.includes("repli sur le catalogue embarqué"), "repli catalogue embarqué");
  ok(r.stdout.includes("(embedded) : 7 repas = 5 dîners + 2 déjeuners"), "7 repas générés hors ligne");
  ok(!r.stdout.includes("(id galette-complete,") && !r.stdout.includes("(id soupe-betterave,") && !r.stdout.includes("(id cabillaud-moutarde,"), "aucune répétition de la semaine 2027-01-04 (history.json)");
}

console.log("Scénario D : écriture réelle (bac à sable tmp) + signature {spoonacularId}");
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nestor-e2e-"));
  fs.cpSync(path.join(ROOT, "tools"), path.join(tmp, "tools"), { recursive: true });
  fs.cpSync(path.join(ROOT, "data"), path.join(tmp, "data"), { recursive: true });
  const sigs = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "signatures.json"), "utf8"));
  fs.writeFileSync(path.join(tmp, "data", "signatures.json"), JSON.stringify({
    signatures: [sigs.signatures[0], { spoonacularId: 555, id: "sig-sp-555", title: "Poulet coco façon basquaise (mock)" }],
  }, null, 2));

  const r = run([], { SPOONACULAR_KEY: "TESTKEY", MOCK_SCENARIO: "spoonacular-ok" }, tmp, path.join(tmp, "tools", "weekly-recipes.js"));
  ok(r.status === 0, "exit 0");
  ok(r.stdout.includes("Écrit : data/week.json, data/history.json"), "fichiers écrits");
  ok(r.urls.includes("informationBulk") && r.urls.includes("ids=555"), "informationBulk appelé pour la signature Spoonacular");

  const week = JSON.parse(fs.readFileSync(path.join(tmp, "data", "week.json"), "utf8"));
  ok(week.source === "spoonacular", "week.json source = spoonacular");
  ok(week.weekStart === "2027-01-04", "weekStart = lundi 2027-01-04");
  ok(week.meals.length === 7, "7 repas écrits");
  ok(week.meals.filter(m => m.slot === "dinner").length === 5 && week.meals.filter(m => m.slot === "lunch").length === 2, "5 dîners + 2 déjeuners");
  ok(Array.isArray(week.signatures) && week.signatures.length === 2 && week.signatures.includes("sp-555"), "2 signatures dont sp-555 résolue via informationBulk");
  const spSig = week.meals.find(m => m.id === "sp-555");
  ok(spSig && spSig.isSignature === true && spSig.instructions.length === 3, "signature Spoonacular : isSignature + 3 étapes d'instructions");
  const sp101 = week.meals.find(m => m.id === "sp-101");
  ok(!!sp101, "sp-101 présent dans le menu");
  if (sp101) {
    const chicken = sp101.ingredients.find(i => i.name === "chicken breast");
    const oil = sp101.ingredients.find(i => i.name === "olive oil");
    const thyme = sp101.ingredients.find(i => i.name === "thyme");
    ok(chicken && chicken.amount === 84 && chicken.unit === "g", "conversion 3 oz -> 84 g");
    ok(oil && oil.amount === 15 && oil.unit === "ml", "conversion 1 tbsp -> 15 ml");
    ok(thyme && thyme.amount === 10 && thyme.unit === "ml", "conversion 2 tsp -> 10 ml");
  }
  ok(week.meals.every(m => typeof m.id === "string" && typeof m.title === "string" && Array.isArray(m.ingredients) && typeof m.slot === "string"), "forme de chaque repas valide (id/titre/ingrédients/slot)");
  ok(week.meals.filter(m => m.pst).length <= 1, "max 1 repas PST");
  ok(week.meals.filter(m => m.gluten && !m.isSignature).length <= 1, "budget gluten (hors signatures) respecté");

  const history = JSON.parse(fs.readFileSync(path.join(tmp, "data", "history.json"), "utf8"));
  ok(history.weeks[0].weekStart === "2027-01-04" && history.weeks[0].ids.length === 7, "history.json : nouvelle semaine en tête avec 7 ids");
  ok(history.weeks.length === 2 && history.weeks[1].weekStart === "2027-01-04", "history.json : semaine précédente conservée");
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`\n${passed} assertions OK : pipeline hebdomadaire validé (spoonacular, replis, filtres, écriture).`);
