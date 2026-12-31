const fs = require('fs');
const path = require("path");
const vm = require('vm');
const assert = require('assert');

const file = process.env.NESTOR_CANVAS_PATH || path.join(__dirname, "..", "vibe", "nestor-menu-courses", "CANVAS.md");
const source = fs.readFileSync(file, 'utf8');
const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');
const prefix = body.split('function Pill')[0].replace(/^import .*$/gm, '');
const context = { console };
vm.createContext(context);
vm.runInContext(prefix + '\nthis.api = { recipes, HISTORY_KEY, HISTORY_MAX_ENTRIES, HISTORY_LOOKBACK_WEEKS, makeSlots, isAutoEligible, chooseRecipes, chooseWeeklyRecipes, completeMenuSlots, weekStartISO, weekIndex, formatWeekLabel, loadHistory, persistHistory, recordHistory, replaceHistory, clearHistory, recipeUsage };', context);
const api = context.api;

// --- semaine ISO (lundi) ---
assert.strictEqual(api.weekStartISO(new Date(2026, 11, 31)), '2026-12-28', 'jeudi 31/12/2026 -> lundi 28/12/2026');
assert.strictEqual(api.weekStartISO(new Date(2026, 11, 28)), '2026-12-28', 'un lundi reste le mÃªme lundi');
assert.strictEqual(api.weekStartISO(new Date(2027, 0, 1)), '2026-12-28', 'vendredi 1/1/2027 -> lundi 28/12/2026');
assert.strictEqual(api.weekStartISO(new Date(2026, 11, 27)), '2026-12-21', 'dimanche 27/12/2026 -> lundi 21/12/2026');
assert.strictEqual(api.weekIndex('2026-12-28'), api.weekIndex('2026-12-31'), 'mÃªme semaine ISO');
assert.notStrictEqual(api.weekIndex('2026-12-28'), api.weekIndex('2027-01-04'), 'semaines diffÃ©rentes');
assert.match(api.formatWeekLabel('2026-12-28'), /28 dÃ©cembre 2026/, 'libellÃ© de semaine en franÃ§ais');

// --- stockage local simulÃ© ---
const storage = (() => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), dump: () => m }; })();
assert.strictEqual(api.loadHistory(storage).length, 0, 'historique vide au dÃ©part');
const entry = week => ({ week, at: week + 'T10:00:00.000Z', slots: [{ type: 'DÃ®ner', label: 'Lundi soir', recipeId: 'one-pot-poulet-orzo', servings: 2 }] });
let h = api.recordHistory([], entry('2026-12-28'), storage);
h = api.recordHistory(h, entry('2026-12-21'), storage);
assert.strictEqual(h.length, 2);
assert.strictEqual(h[0].week, '2026-12-21', 'la semaine la plus rÃ©cente en premier');
assert.strictEqual(JSON.parse(storage.dump().get(api.HISTORY_KEY)).length, 2, 'persistÃ© dans le stockage');
assert.strictEqual(JSON.stringify(api.loadHistory(storage).map(e => e.week)), JSON.stringify(['2026-12-21', '2026-12-28']), 'rechargÃ© depuis le stockage');
// plafond Ã  HISTORY_MAX_ENTRIES
let big = [];
for (let i = 0; i < api.HISTORY_MAX_ENTRIES + 5; i += 1) big = api.recordHistory(big, entry('2026-01-0' + (i % 9 + 1)), storage);
assert.strictEqual(big.length, api.HISTORY_MAX_ENTRIES, 'plafond dâhistorique respectÃ©');
// clear
assert.strictEqual(api.clearHistory(storage).length, 0);
assert.strictEqual(storage.getItem(api.HISTORY_KEY), null, 'stockage vidÃ©');
// robustesse : JSON cassÃ©
storage.setItem(api.HISTORY_KEY, '{cassÃ©');
assert.strictEqual(api.loadHistory(storage).length, 0, 'JSON invalide => historique vide, pas de crash');
storage.setItem(api.HISTORY_KEY, JSON.stringify({ pas: 'un tableau' }));
assert.strictEqual(api.loadHistory(storage).length, 0, 'mauvais format => historique vide');
storage.setItem(api.HISTORY_KEY, JSON.stringify([{ week: '2026-12-28', slots: 'non' }, { week: '2026-12-21', slots: [] }]));
assert.strictEqual(api.loadHistory(storage).length, 1, 'entrÃ©es invalides filtrÃ©es');

// --- usage et anti-rÃ©pÃ©tition ---
const history = [
  { week: '2026-12-28', at: 'x', slots: [{ recipeId: 'one-pot-poulet-orzo', label: 'Lundi', type: 'DÃ®ner', servings: 2 }, { recipeId: 'curry-courgettes-riz', label: 'Mardi', type: 'DÃ®ner', servings: 2 }] },
  { week: '2026-12-21', at: 'x', slots: [{ recipeId: 'one-pot-poulet-orzo', label: 'Lundi', type: 'DÃ®ner', servings: 2 }] },
];
const usage = api.recipeUsage(history, '2027-01-04');
assert.strictEqual(usage.get('one-pot-poulet-orzo').count, 2);
assert.strictEqual(usage.get('one-pot-poulet-orzo').lastAge, 1, 'vu la semaine derniÃ¨re (Ã¢ge 1)');
assert.strictEqual(usage.get('curry-courgettes-riz').lastAge, 1, 'vu la semaine prÃ©cÃ©dente (Ã¢ge 1)');
const usageNow = api.recipeUsage(history, '2026-12-28');
assert.strictEqual(usageNow.get('curry-courgettes-riz').lastAge, 0, 'vu cette semaine (Ã¢ge 0)');
assert.strictEqual(usageNow.get('one-pot-poulet-orzo').lastAge, 0, 'vu cette semaine aussi');
assert.strictEqual(usage.get('galette-complete') || null, null, 'jamais vu => absent du usage');

// --- chooseWeeklyRecipes : Ã©vite les recettes rÃ©centes quand il y a assez de choix ---
const pool = api.recipes.filter(api.isAutoEligible);
const week = '2027-01-04';
const recentHistory = [{ week: '2026-12-28', at: 'x', slots: pool.slice(0, 5).map((r, i) => ({ recipeId: r.id, label: 'L' + i, type: 'DÃ®ner', servings: 2 })) }];
const recentIds = new Set(pool.slice(0, 5).map(r => r.id));
const freshIds = pool.filter(r => !recentIds.has(r.id)).map(r => r.id);
const picked = api.chooseWeeklyRecipes(pool, 3, recentHistory, week).map(r => r.id);
assert.strictEqual(picked.length, 3);
freshIds.forEach(id => assert(picked.includes(id), `recette jamais vue rÃ©cemment privilÃ©giÃ©e: ${id}`));
const overlap = picked.filter(id => recentIds.has(id));
assert(overlap.length <= 1, `les recettes de la semaine derniÃ¨re sont Ã©vitÃ©es tant que possible (chevauchement: ${overlap.length})`);
const pickedFull = api.chooseWeeklyRecipes(pool, 7, recentHistory, week).map(r => r.id);
assert.strictEqual(pickedFull.length, 7, 'tout est proposÃ© quand il le faut, mÃªme les rÃ©centes');
// dÃ©terminisme : mÃªme semaine => mÃªme choix
const pickedAgain = api.chooseWeeklyRecipes(pool, 3, recentHistory, week).map(r => r.id);
assert.strictEqual(JSON.stringify(pickedAgain), JSON.stringify(picked), 'choix dÃ©terministe pour une mÃªme semaine');
// variÃ©tÃ© hebdomadaire : deux semaines diffÃ©rentes ne donnent pas forcÃ©ment le mÃªme ordre
const pickedNextWeek = api.chooseWeeklyRecipes(pool, 7, [], '2027-01-11').map(r => r.id);
assert.notStrictEqual(JSON.stringify(pickedNextWeek), JSON.stringify(api.chooseWeeklyRecipes(pool, 7, [], week).map(r => r.id)), 'la rotation change dâune semaine Ã  lâautre');
// sans historique : retombe sur un choix valide
const pickedNoHistory = api.chooseWeeklyRecipes(pool, 7, [], week);
assert.strictEqual(pickedNoHistory.length, 7);

// --- completeMenuSlots avec historique ---
const slots = api.makeSlots(5, 2, 2);
const filled = api.completeMenuSlots(slots, true, recentHistory, week);
assert.strictEqual(filled.filter(s => s.recipeId).length, 7, 'complÃ©tion avec historique');
const filledIds = filled.map(s => s.recipeId);
assert.strictEqual(new Set(filledIds).size, 7, 'pas de doublon aprÃ¨s complÃ©tion hebdomadaire');

console.log('test-history.js : tous les tests passent (semaine ISO, stockage local, anti-rÃ©pÃ©tition, rotation hebdomadaire)');
