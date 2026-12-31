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

// --- constantes mÃ©tier ---
assert.strictEqual(api.AUTO_MAX_MINUTES, 30);
assert.strictEqual(api.MAX_STARCH_REPEATS, 2);
assert.strictEqual(api.MAX_PST_PER_WEEK, 1);

// --- isAutoEligible ---
const eligible = api.recipes.filter(api.isAutoEligible);
assert.strictEqual(eligible.length, 11, '11 recettes Ã©ligibles Ã  lâauto-remplissage');
eligible.forEach(recipe => {
  assert(recipe.auto && recipe.minutes <= 30 && recipe.risk !== 'ÃlevÃ©' && !recipe.exception, recipe.id);
});
assert(!api.isAutoEligible(api.recipes.find(r => r.exception)), 'une exception ne doit pas Ãªtre auto-sÃ©lectionnÃ©e');
assert(!api.isAutoEligible(api.recipes.find(r => r.minutes > 30)), 'un plat > 30 min ne doit pas Ãªtre auto-sÃ©lectionnÃ©');

// --- makeSlots conserve par type|label ---
const before = api.makeSlots(5, 2, 2);
before[0].recipeId = 'one-pot-poulet-orzo';
before[0].servings = 4;
const after = api.makeSlots(3, 1, 2, before);
const monday = after.find(slot => slot.label === 'Lundi soir');
assert.strictEqual(monday.recipeId, 'one-pot-poulet-orzo', 'la recette choisie doit suivre le libellÃ© du repas');
assert.strictEqual(monday.servings, 4, 'les parts doivent suivre le libellÃ© du repas');
assert.strictEqual(after.length, 4);

// --- getBusinessWarnings ---
const dup = api.makeSlots(2, 0, 2);
dup[0].recipeId = 'one-pot-poulet-orzo';
dup[1].recipeId = 'one-pot-poulet-orzo';
assert(api.getBusinessWarnings(dup).some(w => w.includes('deux fois')), 'doublon de recette signalÃ©');
const starchSlots = api.makeSlots(3, 0, 2);
const rice = api.recipes.find(r => r.starch === 'riz');
starchSlots.forEach(slot => { slot.recipeId = rice.id; });
assert(api.getBusinessWarnings(starchSlots).some(w => w.includes('fÃ©culent')), 'rÃ©pÃ©tition de fÃ©culent signalÃ©e');
const clean = api.completeMenuSlots(api.makeSlots(5, 2, 2), true);
const warnings = api.getBusinessWarnings(clean);
assert(warnings.every(w => !w.includes('deux fois')), 'pas de doublon aprÃ¨s complÃ©tion auto');

// --- purchaseInfo : achat minimum et vrac ---
const vracLine = { key: 'k', name: 'Riz', unit: 'g', category: 'FÃCULENTS', defaultStore: 'CARREFOUR', packSize: null, minPurchase: 500, soldAs: 'vrac', smallFormat: false, total: 700, missing: [], recipes: [] };
const p = api.purchaseInfo(vracLine, {}, {});
assert.strictEqual(p.needed, 700);
assert.strictEqual(p.label, '1 kg vrac', 'achat minimum 500 g arrondi au supÃ©rieur, suffixe vrac');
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
assert(!keep.includes('â¢') && !keep.includes('- '), 'pas de puces dans lâexport Keep');
assert(keep.split('\n').some(l => l === 'CARREFOUR'), 'section CARREFOUR en majuscules');
assert(keep.split('\n').some(l => l === 'MARCHÃ'), 'section MARCHÃ en majuscules');
assert(keep.includes('Kiwi vert'), 'lâextra kiwi doit apparaÃ®tre');
assert(!keep.includes('AUCUN ACHAT'), 'avec des achats restants, pas de AUCUN ACHAT');

// --- agrÃ©gation : pas de collision de clÃ© ---
const keys = lines.map(l => l.key);
assert.strictEqual(new Set(keys).size, keys.length, 'clÃ©s dâagrÃ©gation uniques');

console.log('test-v2.js : tous les tests passent (' + api.recipes.length + ' recettes, ' + eligible.length + ' auto-eligibles, ' + lines.length + ' lignes agrÃ©gÃ©es)');

// --- hygiÃ¨ne des donnÃ©es : sources, photos rÃ©elles, ingrÃ©dients interdits ---
const forbiddenIngredient = /\bail\b|\boignon\b|Ã©chalote|poireau|lait de vache|\blait\b(?!\s+de\s+(soja|coco|avoine|amande|riz))|\bcrÃ¨me fraÃ®che\b|\bbeurre\b|\bgruyÃ¨re\b(?!\s+de\s+chÃ¨vre)|\bparmesan\b(?!\s+de\s+chÃ¨vre)|\bemmental\b|\bcomtÃ©\b/i;
api.recipes.forEach(recipe => {
  assert(recipe.url.startsWith("https://"), `url source https: ${recipe.id}`);
  assert(recipe.image.startsWith("https://"), `photo rÃ©elle https: ${recipe.id}`);
  assert(recipe.source && recipe.source.length > 0, `source crÃ©ditÃ©e: ${recipe.id}`);
  recipe.items.forEach(ingredient => {
    assert(!forbiddenIngredient.test(ingredient.name), `ingrÃ©dient interdit dans ${recipe.id}: ${ingredient.name}`);
  });
});
const themaldb = api.recipes.filter(r => r.source.includes("TheMealDB"));
assert.strictEqual(themaldb.length, 6, '6 recettes TheMealDB intÃ©grÃ©es avec crÃ©dit CC BY');
themaldb.forEach(r => assert(r.url.includes("themealdb.com/meal/"), `lien TheMealDB vÃ©rifiable: ${r.id}`));
console.log("test-v2.js : hygiÃ¨ne des sources OK (" + api.recipes.length + " recettes, " + themaldb.length + " TheMealDB)");
