#!/usr/bin/env node
"use strict";
/*
 * Nestor — génération du menu hebdomadaire (data/week.json).
 *
 * Source principale : Spoonacular (clé API gratuite dans le secret SPOONACULAR_KEY,
 * plan gratuit ~50 points/jour). On ne retient que les recettes à licence ouverte
 * (param license=true) pour pouvoir les afficher avec attribution.
 * Repli 1 : TheMealDB (clé test publique "1", licence CC BY).
 * Repli 2 : le catalogue embarqué (tools/embedded-recipes.json), hors ligne.
 *
 * Contraintes appliquées : pas d'ail/oignon/échalote/poireau, pas de lait de vache
 * (chèvre/feta/laits végétaux OK), pas d'omelette, max 1 repas PST, gluten surveillé
 * (max 1 recette gluten hors signatures), ≤ 30 min (sauf signatures), pas de répétition
 * des semaines récentes (data/history.json).
 *
 * Usage :
 *   node tools/weekly-recipes.js                 # auto : spoonacular si clé, sinon themealdb
 *   node tools/weekly-recipes.js --source=embedded   # 100 % hors ligne (seed/test)
 *   node tools/weekly-recipes.js --dry-run       # affiche le menu sans écrire
 *   node tools/weekly-recipes.js --no-translate  # garde l'anglais (recettes réseau)
 *
 * Traduction FR : les recettes Spoonacular/TheMealDB sont en anglais. Les repas
 * retenus (menu + réserve) sont traduits en français avant écriture, pour que
 * l'app (et la liste de courses, classée sur des mots-clés français) soit
 * homogène. Traducteur : API Mistral si le secret MISTRAL_API_KEY est renseigné,
 * sinon repli gratuit MyMemory (sans clé), sinon texte anglais conservé.
 * Le catalogue embarqué et les signatures locales sont déjà en français.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");

const DINNERS_PER_WEEK = 5;
const LUNCHES_PER_WEEK = 2;
const SIGNATURES_PER_WEEK = 2;
const POOL_EXTRA = 9;
const MAX_READY_MINUTES = 30;
const HISTORY_WEEKS_KEPT = 12;
const MAX_GLUTEN_NON_SIGNATURE = 1;
const MAX_PST_PER_WEEK = 1;

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const sourceArg = (args.find(a => a.startsWith("--source=")) || "=auto").split("=")[1] || "auto";

// ---------- Contraintes ----------
const ALLIUM_RE = /\b(garlic|garlics|onions?|shallots?|leeks?|scallions?|chives?|spring onions?|green onions?|pearl onions?|cipollinis?|poireaux?|ails?|oignons?|échalotes?|eschalotes?)\b/i;
const DAIRY_RE = /\b(milk|milks|butter|buttermilk|cream|creams|ghee|cheese|yogurt|yoghurt|whey|casein|lactose|mascarpone|ricotta|parmesan|cheddar|mozzarella|brie|camembert|gruyère|comté|béchamel|bechamel|fromage|lait|crème|beurre|yaourt)\b/i;
const DAIRY_OK_RE = /(goat|chèvre|chevre|feta|sheep|brebis|coconut|coco|almond|amande|oat|avoine|soy|soja|rice|riz|cashew|cajou|hazelnut|noisette|macadamia|pistachio|peanut|cacahuète|sunflower|tournesol|seed|plant|végétal|végétale|vegetal|vegan|dairy[- ]?free|lait végétal|beurre de|margarine végétale)/i;
const OMELETTE_RE = /\b(omelettes?|omelet|frittata)\b/i;
const PST_RE = /(textur|soy protein|\btvp\b|soy chunks|protéines? de soja|\bpst\b)/i;
const GLUTEN_RE = /\b(wheat|barley|rye|spelt|kamut|triticale|seitan|malt|bulgur|farro|couscous|semoule|pasta|pâtes|pates|pennes?|penne|spaghettis?|fusilli|macaroni|lasagn[ae]s?|lasagnes|noodles?|nouilles?|bread|pain|breadcrumbs?|chapelure|farine|blé|ble|tortillas?|pizza|soy sauce|soya sauce|sauce soja|teriyaki|puff pastry|orzo|rigatoni|vermicelle|pâte|pate)\b/i;
const GLUTEN_OK_RE = /(almond|amande|oat|avoine|rice|riz|chickpea|pois chiche|corn|maïs|maizene|maïzena|buckwheat|sarrasin|coconut|coco|cornstarch)\s+flour|(flour|farine)\s+(d’|de\s+)(amande|avoine|riz|soja|maïs|sarrasin|coco)/i;

function textOf(recipe) {
  const parts = [recipe.title || ""];
  (recipe.ingredients || []).forEach(ing => parts.push(ing.name || "", ing.original || ""));
  parts.push((recipe.instructions || []).join(" "));
  return parts.join(" ");
}

function flagRecipe(r, glutenHint) {
  const all = textOf(r);
  let reason = null;
  if (ALLIUM_RE.test(all)) reason = "allium (ail/oignon/échalote/poireau)";
  else if (OMELETTE_RE.test(r.title || "") || OMELETTE_RE.test((r.instructions || []).join(" "))) reason = "omelette/frittata";
  else {
    const dairyHit = (r.ingredients || []).find(ing => {
      const label = `${ing.name || ""} ${ing.original || ""}`;
      return DAIRY_RE.test(label) && !DAIRY_OK_RE.test(label);
    });
    if (dairyHit) reason = `lait de vache (${dairyHit.name || dairyHit.original || "?"})`;
  }
  const glutenIng = (r.ingredients || []).some(ing => {
    const label = `${ing.name || ""} ${ing.original || ""}`;
    return GLUTEN_RE.test(label) && !GLUTEN_OK_RE.test(label);
  });
  const gluten = glutenIng || Boolean(glutenHint && /pâtes|orzo|lasagne|galette|penne|rigatoni|couscous|semoule|pain|quiche|pizza|crêpe|tarte/i.test(`${glutenHint} ${r.title || ""}`));
  const pst = PST_RE.test(all);
  return { ok: !reason, reason, gluten, pst, vegetarian: !!r.vegetarian };
}

// ---------- Réseau ----------
async function fetchJson(url, tries = 3, delayMs = 0) {
  let lastError = null;
  for (let attempt = 0; attempt < tries; attempt++) {
    if (attempt > 0 && delayMs) await new Promise(r => setTimeout(r, delayMs));
    try {
      const response = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "nestor-weekly-menu/1.0 (famille, usage privé)" } });
      if (!response.ok) throw new Error(`HTTP ${response.status} pour ${url.replace(/apiKey=[^&]+/, "apiKey=***")}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      console.warn(`  tentative ${attempt + 1}/${tries} échouée : ${error.message}`);
    }
  }
  throw lastError;
}

// ---------- Spoonacular ----------
const SPOONACULAR_BASE = "https://api.spoonacular.com/recipes";
const spoonacularKey = () => process.env.SPOONACULAR_KEY || "";

function spUrl(endpoint, params) {
  const query = new URLSearchParams({ apiKey: spoonacularKey(), ...params });
  return `${SPOONACULAR_BASE}/${endpoint}?${query.toString()}`;
}

const UNIT_TO_METRIC = {
  cup: ["ml", 240], cups: ["ml", 240],
  tablespoon: ["ml", 15], tablespoons: ["ml", 15], tbsp: ["ml", 15],
  teaspoon: ["ml", 5], teaspoons: ["ml", 5], tsp: ["ml", 5],
  ounce: ["g", 28], ounces: ["g", 28], oz: ["g", 28],
  pound: ["g", 454], pounds: ["g", 454], lb: ["g", 454], lbs: ["g", 454],
  "fl oz": ["ml", 30], "fluid ounce": ["ml", 30], "fluid ounces": ["ml", 30],
  pint: ["ml", 473], pints: ["ml", 473], quart: ["ml", 946], quarts: ["ml", 946], gallon: ["ml", 3785],
};

function metricize(amount, unit) {
  if (amount == null || !Number.isFinite(amount)) return { amount, unit };
  const key = String(unit || "").trim().toLowerCase();
  if (UNIT_TO_METRIC[key]) {
    const [u, factor] = UNIT_TO_METRIC[key];
    return { amount: Math.round(amount * factor * 100) / 100, unit: u };
  }
  return { amount, unit: String(unit || "").trim() };
}

function normalizeSpoonacular(r) {
  const ingredients = (r.extendedIngredients || []).map(e => {
    const { amount, unit } = metricize(typeof e.amount === "number" ? e.amount : null, e.unit || "");
    return { name: e.name || "", original: e.original || "", amount, unit };
  });
  let instructions = [];
  if (r.analyzedInstructions && r.analyzedInstructions[0] && Array.isArray(r.analyzedInstructions[0].steps)) {
    instructions = r.analyzedInstructions[0].steps.map(s => s.step).filter(Boolean);
  } else if (typeof r.instructions === "string") {
    instructions = r.instructions.replace(/<[^>]+>/g, " ").split(/\r?\n+/).map(s => s.trim()).filter(s => s.length > 12);
  }
  return {
    id: `sp-${r.id}`,
    rawId: r.id,
    title: r.title || "Sans titre",
    image: r.image || "",
    readyInMinutes: typeof r.readyInMinutes === "number" ? r.readyInMinutes : null,
    servings: r.servings || 2,
    spoonacularScore: typeof r.spoonacularScore === "number" ? Math.round(r.spoonacularScore * 10) / 10 : null,
    aggregateLikes: typeof r.aggregateLikes === "number" ? r.aggregateLikes : null,
    sourceUrl: r.sourceUrl || r.spoonacularSourceUrl || "",
    credit: r.creditsText || r.sourceName || "Spoonacular",
    license: r.license || "",
    ingredients,
    instructions,
    dishTypes: r.dishTypes || [],
    diets: r.diets || [],
    vegetarian: !!r.vegetarian,
    vegan: !!r.vegan,
  };
}

async function searchSpoonacular(type, number) {
  const params = {
    number: String(number),
    offset: "0",
    maxReadyTime: String(MAX_READY_MINUTES),
    instructionsRequired: "true",
    license: "true", // licence ouverte : affichage + stockage avec attribution autorisé
    addRecipeInformation: "true",
    addRecipeInstructions: "true",
    fillIngredients: "true",
    sort: "popularity",
    sortDirection: "desc",
    excludeIngredients: "garlic,onion,shallot,leek,scallions,green onion,chives",
  };
  if (type) params.type = type;
  const data = await fetchJson(spUrl("complexSearch", params));
  return (data.results || []).map(normalizeSpoonacular);
}

async function spoonacularBulk(ids) {
  if (!ids.length) return [];
  const data = await fetchJson(spUrl("informationBulk", { ids: ids.join(",") }));
  return (Array.isArray(data) ? data : []).map(normalizeSpoonacular);
}

// ---------- TheMealDB (repli) ----------
const MEALDB = "https://www.themealdb.com/api/json/v1/1";

function normalizeMealDB(m) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = String(m[`strIngredient${i}`] || "").trim();
    if (!name) continue;
    const measure = String(m[`strMeasure${i}`] || "").trim();
    ingredients.push({ name, original: `${measure} ${name}`.trim(), amount: null, unit: measure });
  }
  const instructions = String(m.strInstructions || "").split(/\r?\n+/).map(s => s.trim()).filter(s => s.length > 12);
  const cat = String(m.strCategory || "").toLowerCase();
  const slot = ["starter", "side", "breakfast"].includes(cat) ? "lunch" : "dinner";
  return {
    id: `mealdb-${m.idMeal}`,
    rawId: m.idMeal,
    title: m.strMeal || "Sans titre",
    image: m.strMealThumb || "",
    readyInMinutes: null,
    servings: 2,
    spoonacularScore: null,
    aggregateLikes: null,
    sourceUrl: m.strSource || "",
    credit: "TheMealDB (CC BY)",
    license: "CC BY 4.0",
    ingredients,
    instructions,
    dishTypes: m.strCategory ? [m.strCategory] : [],
    diets: [],
    vegetarian: cat === "vegetarian" || cat === "vegan",
    slot,
  };
}

async function searchMealDB() {
  const seen = new Set();
  const briefs = [];
  for (let i = 0; i < 60 && briefs.length < 40; i++) {
    try {
      const data = await fetchJson(`${MEALDB}/random.php`, 2, 120);
      const meal = data && data.meals && data.meals[0];
      if (meal && !seen.has(meal.idMeal)) {
        seen.add(meal.idMeal);
        briefs.push(meal);
      }
    } catch (error) { /* on continue avec les recettes déjà tirées */ }
  }
  const detailed = [];
  for (const brief of briefs) {
    try {
      const data = await fetchJson(`${MEALDB}/lookup.php?i=${brief.idMeal}`, 2, 120);
      if (data && data.meals && data.meals[0]) detailed.push(normalizeMealDB(data.meals[0]));
    } catch (error) { /* ignore */ }
  }
  return detailed;
}

// ---------- Traduction FR ----------
const TRANSLATE_ENABLED = process.env.NESTOR_TRANSLATE !== "0" && !args.includes("--no-translate");
const mistralKey = () => process.env.MISTRAL_API_KEY || "";
// seules les recettes réseau (anglaises) sont traduites ; le catalogue embarqué
// et les signatures locales sont déjà en français
const needsTranslation = id => TRANSLATE_ENABLED && /^(sp|mealdb)-/.test(String(id));

function decodeEntities(s) {
  return String(s)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

async function translateTextsMistral(texts) {
  const body = {
    model: "mistral-small-latest",
    temperature: 0,
    messages: [
      {
        role: "system",
        content: "Tu es un traducteur professionnel anglais -> français. On te donne un tableau JSON de textes de recettes (titre, noms d'ingrédients, lignes d'ingrédients, étapes, tags). Traduis chaque texte en français naturel et concis, en conservant les nombres, les unités et la ponctuation. Ne traduis pas les noms propres de marques. Réponds UNIQUEMENT par un tableau JSON de chaînes de même longueur, dans le même ordre, sans commentaire ni markdown.",
      },
      { role: "user", content: JSON.stringify(texts) },
    ],
  };
  const resp = await fetch("https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${mistralKey()}`, Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error(`Mistral HTTP ${resp.status}`);
  const data = await resp.json();
  const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!content) throw new Error("Mistral : réponse vide");
  const m = String(content).match(/\[[\s\S]*\]/);
  const arr = m ? JSON.parse(m[0]) : null;
  if (!Array.isArray(arr) || arr.length !== texts.length) throw new Error("Mistral : tableau de traduction mal formé");
  return arr.map(String);
}

async function translateTextsMyMemory(texts) {
  // repli gratuit sans clé ; un texte par requête, tolérant aux échecs
  const out = [];
  for (const t of texts) {
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(t)}&langpair=en|fr`;
      const data = await fetchJson(url, 2, 120);
      const tr = data && data.responseData && data.responseData.translatedText;
      if (!tr || typeof tr !== "string") throw new Error("réponse vide");
      out.push(decodeEntities(tr));
    } catch (e) {
      out.push(t); // texte anglais conservé pour ce champ
    }
  }
  return out;
}

async function translateTexts(texts) {
  if (!texts.length) return texts;
  if (mistralKey()) {
    try {
      return await translateTextsMistral(texts);
    } catch (e) {
      console.warn(`  traduction Mistral indisponible (${e.message}) : repli MyMemory.`);
    }
  }
  return translateTextsMyMemory(texts);
}

async function translateRecipe(r) {
  if (!needsTranslation(r.id)) return r;
  const ing = Array.isArray(r.ingredients) ? r.ingredients : [];
  const texts = [];
  const slots = [];
  const push = (t, apply) => {
    if (t != null && String(t).trim() !== "") {
      slots.push({ i: texts.length, apply });
      texts.push(String(t));
    }
  };
  push(r.title, v => { r.title = v; });
  ing.forEach((it, idx) => {
    push(it.name, v => { ing[idx].name = v; });
    push(it.original, v => { ing[idx].original = v; });
  });
  (Array.isArray(r.instructions) ? r.instructions : []).forEach((s, idx) => push(s, v => { r.instructions[idx] = v; }));
  (Array.isArray(r.dishTypes) ? r.dishTypes : []).forEach((s, idx) => push(s, v => { r.dishTypes[idx] = v; }));
  if (!texts.length) return r;
  const translated = await translateTexts(texts);
  slots.forEach(s => s.apply(translated[s.i]));
  return r;
}

// ---------- Divers ----------
function loadJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    return fallback;
  }
}

function nextMondayISO(from) {
  const d = new Date((from || new Date()).getTime());
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; // lundi = 0
  const diff = (7 - day) % 7 || 7; // prochain lundi (7 si déjà lundi)
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

function weekIndexOf(iso) {
  const parts = String(iso).split("-").map(Number);
  return Math.floor((Date.UTC(parts[0], (parts[1] || 1) - 1, parts[2] || 1) + 259200000) / 604800000);
}

function byScore(a, b) {
  return (b.spoonacularScore != null ? b.spoonacularScore : 50) - (a.spoonacularScore != null ? a.spoonacularScore : 50)
    || (b.aggregateLikes || 0) - (a.aggregateLikes || 0)
    || (a.readyInMinutes != null ? a.readyInMinutes : 99) - (b.readyInMinutes != null ? b.readyInMinutes : 99);
}

function signatureToMeal(entry) {
  if (!entry || entry.spoonacularId) return null;
  const items = Array.isArray(entry.items) ? entry.items : [];
  const ingredients = items.map(it => ({
    name: it.name || "",
    original: [it.qty, it.unit, it.name].filter(v => v !== null && v !== undefined && v !== "").join(" "),
    amount: typeof it.qty === "number" ? it.qty : null,
    unit: it.unit || "",
  }));
  const flags = flagRecipe({ title: entry.title, ingredients, instructions: [] }, entry.starch);
  return {
    id: String(entry.id),
    title: entry.title || "Signature",
    image: entry.image || "",
    readyInMinutes: typeof entry.minutes === "number" ? entry.minutes : null,
    servings: entry.servings || entry.baseServings || 2,
    spoonacularScore: null,
    aggregateLikes: null,
    rating: entry.rating || null,
    reviews: entry.reviews || null,
    reviewsCount: entry.reviewsCount || 0,
    sourceUrl: entry.url || entry.sourceUrl || "",
    credit: entry.source || "Signature Nestor",
    license: "",
    ingredients,
    instructions: [],
    dishTypes: entry.tags || [],
    diets: [],
    vegetarian: false,
    gluten: flags.gluten,
    pst: flags.pst,
    isSignature: true,
  };
}

function toWeekMeal(m) {
  return {
    id: m.id,
    title: m.title,
    image: m.image,
    readyInMinutes: m.readyInMinutes != null ? m.readyInMinutes : null,
    servings: m.servings || 2,
    spoonacularScore: m.spoonacularScore != null ? m.spoonacularScore : null,
    aggregateLikes: m.aggregateLikes != null ? m.aggregateLikes : null,
    rating: m.rating || null,
    reviews: m.reviews || null,
    reviewsCount: m.reviewsCount || 0,
    sourceUrl: m.sourceUrl || "",
    credit: m.credit || "Spoonacular",
    license: m.license || "",
    ingredients: m.ingredients || [],
    instructions: m.instructions || [],
    dishTypes: m.dishTypes || [],
    flags: [m.gluten && "gluten", m.pst && "PST", m.vegetarian && "végétarien", m.vegan && "vegan"].filter(Boolean),
    gluten: !!m.gluten,
    pst: !!m.pst,
    isSignature: !!m.isSignature,
    slot: m.slot || "dinner",
  };
}

// ---------- Sélection ----------
function pick(candidates, recentIds, used, count, slot, state) {
  const picked = [];
  const tryPick = (c, relaxGluten) => {
    if (used.has(c.id) || recentIds.has(c.id)) return false;
    // PST : règle dure (max 1/semaine). Gluten : surveillé, donc budget soft,
    // assoupli en seconde passe pour ne jamais laisser un repas vide.
    if (c.gluten && !c.isSignature && !relaxGluten && state.glutenNonSig >= MAX_GLUTEN_NON_SIGNATURE) return false;
    if (c.pst && state.pst >= MAX_PST_PER_WEEK) return false;
    picked.push({ ...c, slot });
    used.add(c.id);
    if (c.gluten && !c.isSignature) state.glutenNonSig += 1;
    if (c.pst) state.pst += 1;
    return true;
  };
  for (const c of candidates) { if (picked.length >= count) break; tryPick(c, false); }
  if (picked.length < count) for (const c of candidates) { if (picked.length >= count) break; tryPick(c, true); }
  return picked;
}

// ---------- Génération ----------
async function generate() {
  const weekStart = nextMondayISO(new Date());
  const history = loadJson(path.join(DATA_DIR, "history.json"), { weeks: [] });
  const recentIds = new Set();
  (history.weeks || []).slice(0, HISTORY_WEEKS_KEPT).forEach(w => (w.ids || []).forEach(id => recentIds.add(id)));

  const signaturesData = loadJson(path.join(DATA_DIR, "signatures.json"), { signatures: [] });
  const allSignatures = Array.isArray(signaturesData.signatures) ? signaturesData.signatures : [];
  const weekIdx = weekIndexOf(weekStart);
  const chosenSigs = [];
  for (let i = 0; i < Math.min(SIGNATURES_PER_WEEK, allSignatures.length); i++) {
    chosenSigs.push(allSignatures[(weekIdx + i) % allSignatures.length]);
  }

  let source = sourceArg;
  if (source === "auto") source = spoonacularKey() ? "spoonacular" : "themealdb";

  let dinnerCandidates = [];
  let lunchCandidates = [];
  let sigMeals = [];
  const rejected = {};
  const countRejected = reason => { rejected[reason] = (rejected[reason] || 0) + 1; };

  const resolveSignatures = async () => {
    const localSigs = chosenSigs.filter(s => !s.spoonacularId).map(signatureToMeal).filter(Boolean);
    sigMeals.push(...localSigs);
    const spIds = chosenSigs.filter(s => s.spoonacularId).map(s => s.spoonacularId);
    if (spIds.length && source === "spoonacular") {
      const resolved = await spoonacularBulk(spIds);
      resolved.forEach(r => {
        const f = flagRecipe(r);
        if (f.ok) sigMeals.push({ ...r, ...f, isSignature: true });
      });
    }
  };

  if (source === "spoonacular") {
    try {
      await resolveSignatures();
      const [mains, soups, salads] = await Promise.all([
        searchSpoonacular("main course", 100),
        searchSpoonacular("soup", 50),
        searchSpoonacular("salad", 50),
      ]);
      const all = [
        ...mains.map(m => ({ ...m, slot: "dinner" })),
        ...soups.map(m => ({ ...m, slot: "lunch" })),
        ...salads.map(m => ({ ...m, slot: "lunch" })),
      ];
      all.forEach(r => {
        const f = flagRecipe(r);
        if (!f.ok) { countRejected(f.reason); return; }
        // Garde-fou client : jamais plus de 30 min hors signatures, même si l'API
        // laissait passer une recette longue (maxReadyTime est un filtre serveur).
        if (r.readyInMinutes != null && r.readyInMinutes > MAX_READY_MINUTES) { countRejected(`trop long (${r.readyInMinutes} min > ${MAX_READY_MINUTES} min)`); return; }
        r.gluten = f.gluten; r.pst = f.pst;
        (r.slot === "lunch" ? lunchCandidates : dinnerCandidates).push(r);
      });
      dinnerCandidates.sort(byScore);
      lunchCandidates.sort(byScore);
      console.log(`Spoonacular : ${all.length} recettes interrogées, ${dinnerCandidates.length} dîners et ${lunchCandidates.length} déjeuners retenus après filtres.`);
    } catch (error) {
      console.warn(`Spoonacular indisponible (${error.message}) : repli sur TheMealDB.`);
      source = "themealdb";
    }
  }

  if (source === "themealdb" && dinnerCandidates.length + lunchCandidates.length === 0) {
    await resolveSignatures();
    const all = await searchMealDB();
    all.forEach(r => {
      const f = flagRecipe(r);
      if (!f.ok) { countRejected(f.reason); return; }
      r.gluten = f.gluten; r.pst = f.pst;
      (r.slot === "lunch" ? lunchCandidates : dinnerCandidates).push(r);
    });
    dinnerCandidates.sort(byScore);
    lunchCandidates.sort(byScore);
    console.log(`TheMealDB : ${all.length} recettes interrogées, ${dinnerCandidates.length} dîners et ${lunchCandidates.length} déjeuners retenus après filtres.`);
  }

  if (source === "embedded" || (dinnerCandidates.length + lunchCandidates.length === 0)) {
    if (source !== "embedded") console.warn("Aucun candidat réseau : repli sur le catalogue embarqué.");
    source = "embedded";
    await resolveSignatures();
    const embedded = loadJson(path.join(__dirname, "embedded-recipes.json"), []);
    embedded.forEach(r => {
      const meal = signatureToMeal(r) || null;
      if (!meal) return;
      meal.isSignature = false; // catalogue embarqué = candidat standard, pas une signature
      const f = flagRecipe({ title: meal.title, ingredients: meal.ingredients, instructions: [] }, r.starch);
      meal.gluten = f.gluten; meal.pst = f.pst;
      meal.rating = r.rating; meal.reviews = r.reviews; meal.reviewsCount = r.reviewsCount || 0;
      dinnerCandidates.push({ ...meal, slot: "dinner" });
    });
    dinnerCandidates.sort(byScore);
    lunchCandidates = dinnerCandidates.slice(); // le catalogue embarqué sert aussi pour les déjeuners
  }

  // ---------- Assemblage : signatures d'abord, puis dîners, puis déjeuners ----------
  const state = { glutenNonSig: 0, pst: 0 };
  const used = new Set();
  const meals = [];
  sigMeals.slice(0, SIGNATURES_PER_WEEK).forEach(sig => {
    if (used.has(sig.id)) return;
    meals.push({ ...sig, slot: "dinner" });
    used.add(sig.id);
    if (sig.pst) state.pst += 1;
  });
  const dinnersNeeded = Math.max(0, DINNERS_PER_WEEK - meals.length);
  meals.push(...pick(dinnerCandidates, recentIds, used, dinnersNeeded, "dinner", state));
  meals.push(...pick(lunchCandidates, recentIds, used, LUNCHES_PER_WEEK, "lunch", state));

  // Objectif : 1 repas PST par semaine si possible
  if (state.pst === 0) {
    const pstCandidate = dinnerCandidates.find(c => c.pst && !used.has(c.id) && !recentIds.has(c.id) && !(c.gluten && state.glutenNonSig >= MAX_GLUTEN_NON_SIGNATURE));
    const replaceable = [...meals].reverse().find(m => m.slot === "dinner" && !m.isSignature);
    if (pstCandidate && replaceable) {
      meals.splice(meals.indexOf(replaceable), 1);
      if (replaceable.gluten) state.glutenNonSig -= 1;
      used.delete(replaceable.id);
      meals.push({ ...pstCandidate, slot: "dinner" });
      used.add(pstCandidate.id);
      state.pst += 1;
      if (pstCandidate.gluten) state.glutenNonSig += 1;
    }
  }

  const pool = [...dinnerCandidates, ...lunchCandidates]
    .filter(c => !used.has(c.id) && !recentIds.has(c.id))
    .slice(0, POOL_EXTRA);

  // Traduction FR des recettes réseau retenues (menu + réserve + signatures Spoonacular)
  if (TRANSLATE_ENABLED) {
    let done = 0;
    for (const m of [...meals, ...pool]) {
      if (!needsTranslation(m.id)) continue;
      try {
        await translateRecipe(m);
        done += 1;
      } catch (e) {
        console.warn(`  traduction échouée pour ${m.id} : ${e.message} (anglais conservé)`);
      }
    }
    if (done) console.log(`Traduction FR : ${done} recette(s) traduite(s) via ${mistralKey() ? "Mistral" : "MyMemory"}.`);
  }

  const ordered = [
    ...meals.filter(m => m.isSignature),
    ...meals.filter(m => !m.isSignature && m.slot === "dinner"),
    ...meals.filter(m => m.slot === "lunch"),
  ];

  const week = {
    version: 1,
    generatedAt: new Date().toISOString(),
    weekStart,
    source,
    dinners: DINNERS_PER_WEEK,
    lunches: LUNCHES_PER_WEEK,
    meals: ordered.map(toWeekMeal),
    pool: pool.map(toWeekMeal),
    signatures: sigMeals.slice(0, SIGNATURES_PER_WEEK).map(m => m.id),
    stats: { candidates: dinnerCandidates.length + lunchCandidates.length, rejected },
  };

  console.log(`Semaine du ${weekStart} (${source}) : ${ordered.length} repas = ${ordered.filter(m => m.slot === "dinner").length} dîners + ${ordered.filter(m => m.slot === "lunch").length} déjeuners, ${pool.length} réserves, ${week.signatures.length} signature(s).`);
  ordered.forEach(m => console.log(`  - [${m.slot}${m.isSignature ? ", signature" : ""}${m.gluten ? ", gluten" : ""}${m.pst ? ", PST" : ""}] ${m.title} (id ${m.id}${m.spoonacularScore != null ? `, score ${m.spoonacularScore}` : ""}${m.readyInMinutes != null ? `, ${m.readyInMinutes} min` : ""})`));
  if (Object.keys(rejected).length) console.log("  rejets :", JSON.stringify(rejected));

  if (DRY_RUN) {
    console.log("--dry-run : aucun fichier écrit.");
    return week;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(DATA_DIR, "week.json"), JSON.stringify(week, null, 2) + "\n");
  const weeks = [{ weekStart, source, ids: ordered.map(m => m.id) }, ...(history.weeks || [])].slice(0, HISTORY_WEEKS_KEPT);
  fs.writeFileSync(path.join(DATA_DIR, "history.json"), JSON.stringify({ weeks }, null, 2) + "\n");
  console.log("Écrit : data/week.json, data/history.json");
  return week;
}

generate().catch(error => {
  console.error("Échec de la génération :", error);
  process.exit(1);
});
