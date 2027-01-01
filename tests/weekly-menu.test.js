"use strict";
// Tests du menu hebdomadaire (source data/week.json) : mapping Spoonacular -> recette app,
// devineurs de catégorie/féculent, notes/signatures locales, chargement réseau dégradé.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const source = fs.readFileSync(process.env.NESTOR_CANVAS_PATH || path.join(__dirname, "..", "vibe", "nestor-menu-courses", "CANVAS.md"), "utf8");
const body = source.replace(/^---\n[\s\S]*?\n---\n/, "");
const prefix = body.split("function Pill")[0].replace(/^import .*$/gm, "");

const storageData = new Map();
const localStorageStub = {
  getItem: k => (storageData.has(k) ? storageData.get(k) : null),
  setItem: (k, v) => storageData.set(k, String(v)),
  removeItem: k => storageData.delete(k),
};

const context = {
  console,
  Date,
  setTimeout,
  clearTimeout,
  localStorage: localStorageStub,
  fetch: async () => { throw new Error("no network in harness"); },
};
vm.createContext(context);
vm.runInContext(
  prefix + "\nthis.api = { slugify, guessCategory, guessStarch, fromWeeklyMeal, loadWeeklyMenu, loadRatings, persistRatings, loadFavs, persistFavs, signatureJsonFor, WEEKLY_MENU_URL, RATINGS_KEY, FAVS_KEY };",
  context
);
const { api } = context;

(async () => {
  // --- slugify ---
  assert.strictEqual(api.slugify("Crème de soja"), "creme-de-soja");
  assert.strictEqual(api.slugify("Poulet (escalope)"), "poulet-escalope");

  // --- guessCategory ---
  assert.strictEqual(api.guessCategory("Lait de coco"), "ÉPICERIE");
  assert.strictEqual(api.guessCategory("Beurre"), "CRÈMERIE / OEUFS");
  assert.strictEqual(api.guessCategory("Chèvre frais"), "CRÈMERIE / OEUFS");
  assert.strictEqual(api.guessCategory("Kiwi vert"), "FRUITS");
  assert.strictEqual(api.guessCategory("Pâtes complètes"), "FÉCULENTS");
  assert.strictEqual(api.guessCategory("Blanc de poulet"), "PROTÉINES");
  assert.strictEqual(api.guessCategory("Basilic frais"), "FRAIS / HERBES");
  assert.strictEqual(api.guessCategory("Huile d’olive"), "ÉPICERIE");

  // --- guessStarch ---
  assert.strictEqual(api.guessStarch(["Riz", "Poulet"]), "riz");
  assert.strictEqual(api.guessStarch(["Penne"]), "pâtes");
  assert.strictEqual(api.guessStarch(["Quinoa"]), "quinoa");
  assert.strictEqual(api.guessStarch(["Carotte"]), "autre");

  // --- fromWeeklyMeal (recette type Spoonacular) ---
  const meal = {
    id: "sp-716429", title: "Poulet rôti", image: "https://img.example/x.jpg", readyInMinutes: 25, servings: 4,
    spoonacularScore: 88.4, aggregateLikes: 120, sourceUrl: "https://src.example/r", credit: "Site X",
    ingredients: [
      { name: "poulet", original: "1 poulet", amount: 1, unit: "" },
      { name: "Huile d’olive", original: "2 càs", amount: 2, unit: "càs" },
      { name: "Pomme de terre", original: "500 g", amount: 500, unit: "g" },
    ],
    instructions: ["étape 1"], dishTypes: ["main course"], flags: ["gluten"], gluten: true, pst: false,
    isSignature: true, slot: "dinner",
  };
  const recipe = api.fromWeeklyMeal(meal, new Set());
  assert.strictEqual(recipe.id, "sp-716429");
  assert.strictEqual(recipe.rating, "88/100");
  assert.strictEqual(recipe.reviews, "120 j’aime");
  assert.strictEqual(recipe.time, "25 min");
  assert.strictEqual(recipe.auto, true);
  assert.strictEqual(recipe.risk, "Gluten à surveiller");
  assert.strictEqual(recipe.isSignature, true);
  assert.ok(recipe.tags.includes("signature"));
  assert.strictEqual(recipe.items.length, 3);
  assert.strictEqual(recipe.items[0].unit, "pièce");
  assert.strictEqual(recipe.items[0].category, "PROTÉINES");
  assert.strictEqual(recipe.items[2].category, "FÉCULENTS");
  assert.strictEqual(recipe.instructions.length, 1); // étapes transmises pour le panneau recette
  assert.strictEqual(recipe.instructions[0], "étape 1");
  const recipeNoSteps = api.fromWeeklyMeal({ ...meal, id: "sp-x", instructions: undefined }, new Set());
  assert.strictEqual(recipeNoSteps.instructions.length, 0);
  assert.strictEqual(recipe.starch, "patate");
  // quantité manquante -> null (jamais inventée)
  const mealNoQty = { ...meal, id: "sp-2", ingredients: [{ name: "Épices", original: "selon goût", amount: null, unit: "" }], gluten: false };
  const r2 = api.fromWeeklyMeal(mealNoQty, new Set());
  assert.strictEqual(r2.items[0].qty, null);
  assert.strictEqual(r2.risk, "À confirmer");

  // --- loadWeeklyMenu sans réseau -> null (repli catalogue embarqué) ---
  const loaded = await api.loadWeeklyMenu();
  assert.strictEqual(loaded, null);

  // --- notes et signatures locales ---
  assert.strictEqual(Object.keys(api.loadRatings()).length, 0);
  const ratings = api.persistRatings({ "sp-1": 5 });
  assert.strictEqual(storageData.get(api.RATINGS_KEY), JSON.stringify({ "sp-1": 5 }));
  assert.strictEqual(api.loadRatings()["sp-1"], 5);
  api.persistFavs({ "sp-1": true });
  assert.strictEqual(api.loadFavs()["sp-1"], true);

  // --- fiche signature copiable ---
  const json = api.signatureJsonFor(recipe);
  const parsed = JSON.parse(json);
  assert.strictEqual(parsed.id, "sp-716429");
  assert.ok(Array.isArray(parsed.items) && parsed.items.length === 3);

  assert.strictEqual(api.WEEKLY_MENU_URL, "data/week.json");
  console.log("test-weekly-menu.js : tous les tests passent (mapping hebdo, devineurs, notes/signatures, repli hors ligne)");
})().catch(error => {
  console.error("ÉCHEC test-weekly-menu.js :", error);
  process.exit(1);
});
