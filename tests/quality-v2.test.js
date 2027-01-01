const fs = require('fs');
const path = require("path");
const vm = require('vm');
const assert = require('assert');

const file = process.env.NESTOR_CANVAS_PATH || path.join(__dirname, "..", "vibe", "nestor-menu-courses", "CANVAS.md");
const source = fs.readFileSync(process.env.NESTOR_CANVAS_PATH || path.join(__dirname, "..", "vibe", "nestor-menu-courses", "CANVAS.md"), 'utf8');
const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
const prefix = body.split('function Pill')[0].replace(/^import .*$/gm, '');
const context = { console };
vm.createContext(context);
vm.runInContext(prefix + '\nthis.api = { recipes, extras, STORES, AUTO_MAX_MINUTES, MAX_STARCH_REPEATS, MAX_PST_PER_WEEK, makeSlots, isAutoEligible, chooseRecipes, completeMenuSlots, getMenuValidationError, getBusinessWarnings, parseQuantity, buildShoppingRows, aggregateShopping, formatQuantity, purchaseInfo, generateKeep };', context);
const api = context.api;

// --- constantes métier ---
assert.strictEqual(api.AUTO_MAX_MINUTES, 30);
assert.strictEqual(api.MAX_STARCH_REPEATS, 2);
assert.strictEqual(api.MAX_PST_PER_WEEK, 1);

// --- isAutoEligible ---
const eligible = api.recipes.filter(api.isAutoEligible);
assert.strictEqual(eligible.length, 11, '11 recettes éligibles à l’auto-remplissage');
eligible.forEach(recipe => {
  assert(recipe.auto && recipe.minutes <= 30 && recipe.risk !== 'Élevé' && !recipe.exception, recipe.id);
});
assert(!api.isAutoEligible(api.recipes.find(r => r.exception)), 'une exception ne doit pas être auto-sélectionnée');
assert(!api.isAutoEligible(api.recipes.find(r => r.minutes > 30)), 'un plat > 30 min ne doit pas être auto-sélectionné');

// --- makeSlots conserve par type|label ---
const before = api.makeSlots(5, 2, 2);
before[0].recipeId = 'one-pot-poulet-orzo';
before[0].servings = 4;
const after = api.makeSlots(3, 1, 2, before);
const monday = after.find(slot => slot.label === 'Lundi soir');
assert.strictEqual(monday.recipeId, 'one-pot-poulet-orzo', 'la recette choisie doit suivre le libellé du repas');
assert.strictEqual(monday.servings, 4, 'les parts doivent suivre le libellé du repas');
assert.strictEqual(after.length, 4);

// --- getBusinessWarnings ---
const dup = api.makeSlots(2, 0, 2);
dup[0].recipeId = 'one-pot-poulet-orzo';
dup[1].recipeId = 'one-pot-poulet-orzo';
assert(api.getBusinessWarnings(dup).some(w => w.includes('deux fois')), 'doublon de recette signalé');
const starchSlots = api.makeSlots(3, 0, 2);
const rice = api.recipes.find(r => r.starch === 'riz');
starchSlots.forEach(slot => { slot.recipeId = rice.id; });
assert(api.getBusinessWarnings(starchSlots).some(w => w.includes('féculent')), 'répétition de féculent signalée');
const clean = api.completeMenuSlots(api.makeSlots(5, 2, 2), true);
const warnings = api.getBusinessWarnings(clean);
assert(warnings.every(w => !w.includes('deux fois')), 'pas de doublon après complétion auto');

// --- purchaseInfo : achat minimum et vrac ---
const vracLine = { key: 'k', name: 'Riz', unit: 'g', category: 'FÉCULENTS', defaultStore: 'CARREFOUR', packSize: null, minPurchase: 500, soldAs: 'vrac', smallFormat: false, total: 700, missing: [], recipes: [] };
const p = api.purchaseInfo(vracLine, {}, {});
assert.strictEqual(p.needed, 700);
assert.strictEqual(p.label, '1 kg vrac', 'achat minimum 500 g arrondi au supérieur, suffixe vrac');
const packLine = { ...vracLine, packSize: 500, minPurchase: null, soldAs: null };
assert.strictEqual(api.purchaseInfo(packLine, {}, {}).label, '1 kg', 'format paquet prioritaire sur le vrac');

// --- generateKeep : liste vide ---
const emptyKeep = api.generateKeep([], {}, {}, {});
assert.match(emptyKeep, /^AUCUN ACHAT/, 'une liste vide doit produire AUCUN ACHAT');

// --- generateKeep : format Keep (majuscules, pas de puces, stocks soustraits) ---
const slots = api.completeMenuSlots(api.makeSlots(5, 2, 2), true);
const rows = api.buildShoppingRows(slots, { kiwi: true }, { [`${slots[0].id}|feculent`]: 300 });
const lines = api.aggregateShopping(rows);
const stocks = {};
lines.forEach(line => { stocks[line.key] = line.total; }); // tout est en stock
assert.match(api.generateKeep(lines, stocks, {}, {}), /^AUCUN ACHAT/, 'stocks suffisants => AUCUN ACHAT');
const carrefourLine = lines.find(l => l.defaultStore === 'CARREFOUR' && l.total > 0 && l.missing.length === 0);
const kiwiLine = lines.find(l => l.name === 'Kiwi vert');
delete stocks[carrefourLine.key];
delete stocks[kiwiLine.key];
const keep = api.generateKeep(lines, stocks, {}, {});
assert(!keep.includes('•') && !keep.includes('- '), 'pas de puces dans l’export Keep');
assert(keep.split('\n').some(l => l === 'CARREFOUR'), 'section CARREFOUR en majuscules');
assert(keep.split('\n').some(l => l === 'MARCHÉ'), 'section MARCHÉ en majuscules');
assert(keep.includes('Kiwi vert'), 'l’extra kiwi doit apparaître');
assert(!keep.includes('AUCUN ACHAT'), 'avec des achats restants, pas de AUCUN ACHAT');

// --- agrégation : pas de collision de clé ---
const keys = lines.map(l => l.key);
assert.strictEqual(new Set(keys).size, keys.length, 'clés d’agrégation uniques');

console.log('test-v2.js : tous les tests passent (' + api.recipes.length + ' recettes, ' + eligible.length + ' auto-eligibles, ' + lines.length + ' lignes agrégées)');

// --- hygiène des données : sources, photos réelles, ingrédients interdits ---
const forbiddenIngredient = /\bail\b|\boignon\b|échalote|poireau|lait de vache|\blait\b(?!\s+de\s+(soja|coco|avoine|amande|riz))|\bcrème fraîche\b|\bbeurre\b|\bgruyère\b(?!\s+de\s+chèvre)|\bparmesan\b(?!\s+de\s+chèvre)|\bemmental\b|\bcomté\b/i;
api.recipes.forEach(recipe => {
  assert(recipe.url.startsWith("https://"), `url source https: ${recipe.id}`);
  assert(recipe.image.startsWith("https://"), `photo réelle https: ${recipe.id}`);
  assert(recipe.source && recipe.source.length > 0, `source créditée: ${recipe.id}`);
  recipe.items.forEach(ingredient => {
    assert(!forbiddenIngredient.test(ingredient.name), `ingrédient interdit dans ${recipe.id}: ${ingredient.name}`);
  });
});
const themaldb = api.recipes.filter(r => r.source.includes("TheMealDB"));
assert.strictEqual(themaldb.length, 6, '6 recettes TheMealDB intégrées avec crédit CC BY');
themaldb.forEach(r => assert(r.url.includes("themealdb.com/meal/"), `lien TheMealDB vérifiable: ${r.id}`));
console.log("test-v2.js : hygiène des sources OK (" + api.recipes.length + " recettes, " + themaldb.length + " TheMealDB)");

// --- lien vers la fiche source ouvert en français (proxy translate.goog) ---
assert(source.includes("translatedSourceUrl"), "helper translatedSourceUrl présent");
assert(source.includes("translate.google.com/translate?sl=auto&tl=fr&u="), "fiche source ouverte en FR via le proxy translate.google.com");
assert(source.includes("(FR)"), "libellés des liens source marqués (FR)");
console.log("test-v2.js : lien source traduit en FR OK");

// --- rappel des menus en haut de l’étape courses ---
assert(source.includes("Menus de la semaine · pourquoi ces courses"), "section récap des menus présente à l’étape 3");
assert(/Étape 3[\s\S]{0,4000}Menus de la semaine/.test(source), "le récap des menus est bien placé au début de l’étape courses");
console.log("test-v2.js : récap des menus à l’étape courses OK");

// --- burger d’aide sur mobile (étape swipe) ---
assert(source.includes("Ouvrir l’aide et le fonctionnement"), "bouton burger d’aide présent");
assert(source.includes('helpOpen && <div className="mt-5 lg:hidden">{helpPanels}</div>'), "panneaux d’aide repliés derrière le burger sur mobile");
assert(source.includes('<aside className="hidden lg:block">{helpPanels}</aside>'), "panneaux d’aide toujours visibles en colonne sur desktop");
console.log("test-v2.js : burger d’aide mobile OK");

// --- logo Nestor intégré (en-tête + favicon) ---
const buildScript = fs.readFileSync(path.join(__dirname, "..", "tools", "build-app-html.js"), "utf8");
assert(source.includes('<img src="__NESTOR_LOGO_ICON__" alt="Nestor"'), "logo image dans l’en-tête de l’app");
assert(buildScript.includes("__NESTOR_FAVICON__") && buildScript.includes('rel="icon"'), "favicon injecté dans le head à la génération");
assert(fs.existsSync(path.join(__dirname, "..", "tools", "logo-icon192.b64")) && fs.existsSync(path.join(__dirname, "..", "tools", "logo-favicon32.b64")), "assets logo présents dans tools/");
console.log("test-v2.js : logo intégré (en-tête + favicon) OK");

// --- post-sélection : menu validé persisté localement et bouton Reprendre ---
assert(source.includes('const LAST_MENU_KEY = "nestor.lastmenu.v1"'), "clé lastMenu définie");
assert(source.includes("Reprendre le menu de la semaine"), "bouton Reprendre le menu présent à l’étape swipe");
assert(source.includes("persistLastMenu(savedMenu)"), "menu validé persisté dans localStorage");
assert(source.includes("Rien n’est envoyé ailleurs"), "panneau d’aide raccourci (texte rassurant)");
console.log("test-v2.js : post-sélection (reprendre le menu) + aide raccourcie OK");
