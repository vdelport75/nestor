const fs = require('fs');
const path = require("path");
const vm = require('vm');
const assert = require('assert');

const source = fs.readFileSync(process.env.NESTOR_CANVAS_PATH || path.join(__dirname, "..", "vibe", "nestor-menu-courses", "CANVAS.md"), 'utf8');
const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
const prefix = body.split('function Pill')[0].replace(/^import .*$/gm, '');
const handlerStart = body.indexOf('  function validateMenu() {');
const handlerEnd = body.indexOf('\n\n  async function copyKeep', handlerStart);
assert(handlerStart >= 0 && handlerEnd > handlerStart, 'Gestionnaire validateMenu introuvable');
const handler = body.slice(handlerStart, handlerEnd);

const context = { console };
vm.createContext(context);
vm.runInContext(prefix + '\n' + handler + '\nthis.api = { recipes, makeSlots, chooseRecipes, recordHistory, weekStartISO }; this.validateMenu = validateMenu;', context);

let tested = 0;
for (let mask = 0; mask < (1 << context.api.recipes.length); mask += 1) {
  const kept = context.api.recipes.filter((recipe, index) => mask & (1 << index));
  const chosen = context.api.chooseRecipes(kept, 7);
  const slots = context.api.makeSlots(5, 2, 2);
  slots.forEach((slot, index) => { slot.recipeId = chosen[index]?.id || null; });

  let nextSlots = null;
  let nextStep = null;
  let validated = false;
  let error = 'non rÃ©initialisÃ©e';
  context.slots = slots;
  context.history = [];
  context.currentWeek = '2026-12-28';
  context.rememberMenu = true;
  context.setHistory = () => {};
  context.setSlots = value => { nextSlots = value; };
  context.setStep = value => { nextStep = value; };
  context.setMenuValidated = value => { validated = value; };
  context.setMenuError = value => { error = value; };
  context.setCopyStatus = () => {};

  context.validateMenu();

  assert.strictEqual(nextStep, 'courses', `La shortlist ${mask} ne change pas dâÃ©cran: ${error}`);
  assert.strictEqual(validated, true, `La shortlist ${mask} nâest pas validÃ©e`);
  assert.strictEqual(error, '', `La shortlist ${mask} conserve une erreur`);
  assert.strictEqual(nextSlots.filter(slot => slot.recipeId).length, 7, `La shortlist ${mask} reste incomplÃ¨te`);
  tested += 1;
}

let emptyStep = null;
let emptyError = '';
context.slots = context.api.makeSlots(0, 0, 2);
context.history = [];
context.currentWeek = '2026-12-28';
context.rememberMenu = true;
context.setHistory = () => {};
context.setSlots = () => {};
context.setStep = value => { emptyStep = value; };
context.setMenuValidated = () => {};
context.setMenuError = value => { emptyError = value; };
context.setCopyStatus = () => {};
context.validateMenu();
assert.strictEqual(emptyStep, null, 'Un menu de zÃ©ro repas ne doit pas ouvrir les courses');
assert.match(emptyError, /au moins un repas/, 'Le cas zÃ©ro repas doit afficher une erreur explicite');

console.log(JSON.stringify({ exactClickHandlerScenarios: tested, emptyMenuBlockedWithVisibleError: true, status: 'Le gestionnaire ouvre bien les courses dans tous les scÃ©narios testÃ©s' }, null, 2));
