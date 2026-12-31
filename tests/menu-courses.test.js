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
vm.runInContext(prefix + '\nthis.api = { recipes, extras, makeSlots, chooseRecipes, completeMenuSlots, getMenuValidationError, buildShoppingRows, aggregateShopping, purchaseInfo, generateKeep };', context);
const api = context.api;

assert.strictEqual(api.recipes.length, 18, '18 recettes attendues (12 Jow + 6 TheMealDB)');
assert.strictEqual(api.recipes.filter(recipe => recipe.auto).length, 11, '11 candidates automatiques attendues');
assert.strictEqual(api.extras.length, 2);
api.recipes.forEach(recipe => {
  assert(recipe.url.startsWith('https://'), recipe.id);
  assert(recipe.baseServings > 0, recipe.id);
  assert(recipe.items.length > 0, recipe.id);
  recipe.items.forEach(ingredient => {
    assert(ingredient.id && ingredient.name && ingredient.unit && ingredient.category, `${recipe.id}/${ingredient.id}`);
    assert(api.STORES ? api.STORES.includes(ingredient.store) : ['CARREFOUR', 'PICARD', 'MARCHÃ'].includes(ingredient.store));
  });
});

const single = api.makeSlots(1, 0, 2);
single[0].recipeId = 'one-pot-poulet-orzo';
let rows = api.buildShoppingRows(single, {}, {});
let lines = api.aggregateShopping(rows);
const orzo = lines.find(line => line.name === 'Orzo');
assert.strictEqual(orzo.total, 200, 'Mise Ã  lâÃ©chelle Ã  2 parts');
let purchase = api.purchaseInfo(orzo, { [orzo.key]: 50 }, {});
assert.strictEqual(purchase.needed, 150, 'Soustraction du stock');
assert.strictEqual(purchase.label, '500 g', 'Arrondi au format indicatif');

const currySlots = api.makeSlots(1, 0, 2);
currySlots[0].recipeId = 'curry-courgettes-riz';
rows = api.buildShoppingRows(currySlots, {}, {});
assert(rows.some(row => row.qty === null && row.ingredient.id === 'tofu'), 'Le tofu doit rester Ã  confirmer');

const slots = api.makeSlots(5, 2, 2);
const chosen = api.chooseRecipes(api.recipes.filter(recipe => recipe.auto), 7);
slots.forEach((slot, index) => { slot.recipeId = chosen[index].id; });
assert.match(api.getMenuValidationError([]), /au moins un repas/, 'Un menu vide doit Ãªtre refusÃ© avec un message clair');
const incompleteSlots = api.makeSlots(2, 0, 2);
incompleteSlots[0].recipeId = 'one-pot-poulet-orzo';
assert.match(api.getMenuValidationError(incompleteSlots), /Mardi soir/, 'Le repas incomplet doit Ãªtre nommÃ©');
assert.strictEqual(api.getMenuValidationError(slots), '', 'Un menu complet doit Ãªtre validÃ© sans cases Ã  cocher');
const exceptionSlots = api.makeSlots(1, 0, 2);
exceptionSlots[0].recipeId = 'one-pot-feta-brocoli';
assert.strictEqual(api.getMenuValidationError(exceptionSlots), '', 'Une exception affichÃ©e ne doit plus bloquer la validation globale');
const emptyWeek = api.makeSlots(5, 2, 2);
const completedWeek = api.completeMenuSlots(emptyWeek, true);
assert.strictEqual(completedWeek.filter(slot => slot.recipeId).length, 7, 'Le clic doit complÃ©ter les 7 repas vides');
assert.strictEqual(api.getMenuValidationError(completedWeek), '', 'Le menu complÃ©tÃ© au clic doit pouvoir ouvrir les courses');
assert(emptyWeek.every(slot => !slot.recipeId), 'La complÃ©tion ne doit pas muter la liste prÃ©cÃ©dente');
const partialWeek = api.makeSlots(5, 2, 2);
partialWeek[0].recipeId = 'one-pot-feta-brocoli';
const completedPartialWeek = api.completeMenuSlots(partialWeek, true);
assert.strictEqual(completedPartialWeek[0].recipeId, 'one-pot-feta-brocoli', 'Le choix manuel et son exception doivent Ãªtre conservÃ©s');
assert.strictEqual(completedPartialWeek.filter(slot => slot.recipeId).length, 7, 'Un menu partiel doit Ãªtre complÃ©tÃ© au clic');
assert.strictEqual(api.getMenuValidationError(completedPartialWeek), '', 'Un menu partiel complÃ©tÃ© doit Ãªtre validable');
let shortlistScenarios = 0;
for (let mask = 0; mask < (1 << api.recipes.length); mask += 1) {
  const kept = api.recipes.filter((recipe, index) => mask & (1 << index));
  const chosen = api.chooseRecipes(kept, 7);
  const candidateSlots = api.makeSlots(5, 2, 2);
  candidateSlots.forEach((slot, index) => { slot.recipeId = chosen[index]?.id || null; });
  const completed = api.completeMenuSlots(candidateSlots, true);
  const error = api.getMenuValidationError(completed);
  assert.strictEqual(error, '', `Shortlist ${mask} bloquÃ©e: ${error}`);
  shortlistScenarios += 1;
}
const custom = {};
slots.forEach(slot => {
  const recipe = api.recipes.find(candidate => candidate.id === slot.recipeId);
  recipe.items.filter(ingredient => ingredient.qty === null).forEach(ingredient => {
    custom[`${slot.id}|${ingredient.id}`] = ingredient.unit === 'g' ? 200 : 1;
  });
});
rows = api.buildShoppingRows(slots, { kiwi: true, 'puree-picard': true }, custom);
assert.strictEqual(rows.filter(row => row.qty === null).length, 0, 'Toutes les quantitÃ©s peuvent Ãªtre complÃ©tÃ©es');
lines = api.aggregateShopping(rows);
const overrides = {};
const orzoLine = lines.find(line => line.name === 'Orzo');
if (orzoLine) overrides[orzoLine.key] = 'MARCHÃ';
let keep = api.generateKeep(lines, {}, overrides, {});
assert(keep.includes('CARREFOUR'));
assert(keep.includes('MARCHÃ'));
assert(keep.includes('PICARD'));
assert(keep.includes('Kiwi vert 6 kiwi'));
assert(!keep.includes('ð´'));
assert(!keep.split('\n').some(line => line.startsWith('- ')));

const prices = {};
lines.filter(line => api.purchaseInfo(line, {}, overrides).needed > 0).forEach(line => { prices[line.key] = 2; });
keep = api.generateKeep(lines, {}, overrides, prices);
assert(keep.includes('BUDGET INDICATIF'));
assert(keep.includes('Total :'));

console.log(JSON.stringify({
  recipes: api.recipes.length,
  automaticCandidates: api.recipes.filter(recipe => recipe.auto).length,
  menuSlots: slots.length,
  aggregatedLines: lines.length,
  missingAfterCompletion: rows.filter(row => row.qty === null).length,
  shortlistScenarios,
  keepCharacters: keep.length,
  status: 'Tous les tests sont passÃ©s'
}, null, 2));
