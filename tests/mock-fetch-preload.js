"use strict";
/*
 * Préchargé avec `node -r` avant tools/weekly-recipes.js :
 * remplace globalThis.fetch par un mock piloté par la variable d'environnement
 * MOCK_SCENARIO. Toutes les URL appelées sont journalisées dans MOCK_LOG.
 *
 * Scénarios :
 *   spoonacular-ok   Spoonacular répond (jeu de données mixte : conformes + interdits),
 *                    TheMealDB non appelé.
 *   spoonacular-401  Spoonacular renvoie 401 (clé invalide), TheMealDB répond.
 *   all-down         Tout le réseau tombe en panne.
 */
const fs = require("fs");

const scenario = process.env.MOCK_SCENARIO || "spoonacular-ok";
const logFile = process.env.MOCK_LOG || "/tmp/nestor-mock-urls.log";
try { fs.writeFileSync(logFile, ""); } catch (e) { /* ignore */ }

function log(url) {
  try { fs.appendFileSync(logFile, String(url) + "\n"); } catch (e) { /* ignore */ }
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { "Content-Type": "application/json" },
  });
}

function ing(name, original, amount, unit) {
  return { name, original: original || `${amount != null ? amount + " " : ""}${unit ? unit + " " : ""}${name}`, amount, unit };
}

function spRecipe(o) {
  return Object.assign({
    image: "https://img.spoonacular.com/mock.jpg",
    servings: 2,
    sourceUrl: `https://mock.example/recipe/${o.id}`,
    creditsText: "Mock Kitchen",
    license: "CC BY 4.0",
    dishTypes: ["main course"],
    diets: [],
    vegetarian: false,
    vegan: false,
    extendedIngredients: [],
    analyzedInstructions: [{ steps: [{ step: "Faire revenir le poulet 5 min." }, { step: "Ajouter le riz et le bouillon." }, { step: "Laisser mijoter 15 min à couvert." }] }],
  }, o);
}

// Jeu Spoonacular : 10 plats, 3 soupes, 3 salades (mélange conforme / interdit).
const SP_MAINS = [
  spRecipe({ id: 101, title: "Poulet rôti aux herbes", readyInMinutes: 25, spoonacularScore: 92.4, aggregateLikes: 1200, extendedIngredients: [ing("chicken breast", "3 oz chicken breast", 3, "oz"), ing("olive oil", "1 tbsp olive oil", 1, "tbsp"), ing("thyme", "2 tsp thyme", 2, "tsp"), ing("potato", "300 g potato", 300, "g")] }),
  spRecipe({ id: 102, title: "Curry de légumes au lait de coco", readyInMinutes: 20, spoonacularScore: 88.1, aggregateLikes: 900, vegetarian: true, extendedIngredients: [ing("coconut milk", "400 ml coconut milk", 400, "ml"), ing("courgette", "2 courgette", 2, "piece"), ing("curry powder", "1 tbsp curry powder", 1, "tbsp")] }),
  spRecipe({ id: 103, title: "Soupe à l'ail et à l'oignon", readyInMinutes: 30, spoonacularScore: 75, aggregateLikes: 50, extendedIngredients: [ing("garlic", "3 cloves garlic", 3, "clove"), ing("onion", "1 onion", 1, "piece"), ing("broth", "1 l broth", 1000, "ml")] }),
  spRecipe({ id: 104, title: "Gratin dauphinois", readyInMinutes: 60, spoonacularScore: 90, aggregateLikes: 800, extendedIngredients: [ing("milk", "500 ml milk", 500, "ml"), ing("cream", "200 ml cream", 200, "ml"), ing("potato", "1 kg potato", 1000, "g")] }),
  spRecipe({ id: 105, title: "Omelette aux champignons", readyInMinutes: 10, spoonacularScore: 65, aggregateLikes: 300, extendedIngredients: [ing("egg", "4 eggs", 4, "piece"), ing("mushroom", "200 g mushroom", 200, "g")] }),
  spRecipe({ id: 106, title: "Spaghetti sautés au bœuf", readyInMinutes: 25, spoonacularScore: 80, aggregateLikes: 640, extendedIngredients: [ing("spaghetti", "200 g spaghetti", 200, "g"), ing("beef", "200 g beef", 200, "g")] }),
  spRecipe({ id: 107, title: "Saumon grillé et riz", readyInMinutes: 18, spoonacularScore: 95.2, aggregateLikes: 2100, extendedIngredients: [ing("salmon", "2 salmon fillet", 2, "fillet"), ing("rice", "150 g rice", 150, "g"), ing("lemon", "1 lemon", 1, "piece")] }),
  spRecipe({ id: 108, title: "Bœuf bourguignon express", readyInMinutes: 45, spoonacularScore: 99, aggregateLikes: 5000, extendedIngredients: [ing("beef", "500 g beef", 500, "g"), ing("carrot", "3 carrot", 3, "piece")] }),
  spRecipe({ id: 109, title: "Crumble de soja protéiné aux légumes", readyInMinutes: 15, spoonacularScore: 70, aggregateLikes: 120, extendedIngredients: [ing("textured soy protein", "150 g textured soy protein", 150, "g"), ing("pepper", "1 pepper", 1, "piece")] }),
  spRecipe({ id: 110, title: "Risotto aux champignons", readyInMinutes: 30, spoonacularScore: 85, aggregateLikes: 700, extendedIngredients: [ing("rice", "300 g rice", 300, "g"), ing("mushroom", "250 g mushroom", 250, "g"), ing("vegetable broth", "1 l vegetable broth", 1000, "ml")] }),
];
const SP_SOUPS = [
  spRecipe({ id: 201, title: "Soupe de légumes du jardin", readyInMinutes: 15, spoonacularScore: 60, aggregateLikes: 90, dishTypes: ["soup"], extendedIngredients: [ing("carrot", "3 carrot", 3, "piece"), ing("vegetable broth", "1 l vegetable broth", 1000, "ml")] }),
  spRecipe({ id: 202, title: "Velouté de champignons à la crème", readyInMinutes: 20, spoonacularScore: 78, aggregateLikes: 400, dishTypes: ["soup"], extendedIngredients: [ing("heavy cream", "200 ml heavy cream", 200, "ml"), ing("mushroom", "300 g mushroom", 300, "g")] }),
  spRecipe({ id: 203, title: "Soupe miso express", readyInMinutes: 10, spoonacularScore: 55, aggregateLikes: 60, dishTypes: ["soup"], extendedIngredients: [ing("miso paste", "2 tbsp miso paste", 2, "tbsp"), ing("tofu", "100 g tofu", 100, "g")] }),
];
const SP_SALADS = [
  spRecipe({ id: 301, title: "Salade César", readyInMinutes: 10, spoonacularScore: 72, aggregateLikes: 800, dishTypes: ["salad"], extendedIngredients: [ing("parmesan cheese", "30 g parmesan cheese", 30, "g"), ing("romaine", "1 romaine", 1, "piece")] }),
  spRecipe({ id: 302, title: "Salade de quinoa aux herbes", readyInMinutes: 15, spoonacularScore: 70, aggregateLikes: 150, dishTypes: ["salad"], extendedIngredients: [ing("quinoa", "150 g quinoa", 150, "g"), ing("parsley", "1 bunch parsley", 1, "bunch")] }),
  spRecipe({ id: 303, title: "Salade de pâtes froides", readyInMinutes: 12, spoonacularScore: 50, aggregateLikes: 40, dishTypes: ["salad"], extendedIngredients: [ing("pasta", "200 g pasta", 200, "g"), ing("tomato", "3 tomato", 3, "piece")] }),
];

const MEALDB_BRIEF = [
  { idMeal: "60001", strMeal: "Poulet rôti aux herbes (mock)" },
  { idMeal: "60002", strMeal: "Soupe de légumes (mock)" },
  { idMeal: "60003", strMeal: "Salade grecque à la feta (mock)" },
  { idMeal: "60004", strMeal: "Bœuf sauté à l'ail (mock)" },
  { idMeal: "60005", strMeal: "Riz sauté aux légumes (mock)" },
  { idMeal: "60006", strMeal: "Salade de riz aux herbes (mock)" },
  { idMeal: "60007", strMeal: "Poulet au citron (mock)" },
];
const MEALDB_FULL = {
  "60001": { idMeal: "60001", strMeal: "Poulet rôti aux herbes (mock)", strMealThumb: "https://www.themealdb.com/images/media/meals/mock1.jpg", strCategory: "Chicken", strSource: "https://mock.example/60001", strInstructions: "Préchauffer le four.\nEnfourner le poulet 25 min.\nServir chaud.", strIngredient1: "Chicken", strMeasure1: "500 g", strIngredient2: "Olive oil", strMeasure2: "2 tbsp", strIngredient3: "Salt", strMeasure3: "1 tsp" },
  "60002": { idMeal: "60002", strMeal: "Soupe de légumes (mock)", strMealThumb: "https://www.themealdb.com/images/media/meals/mock2.jpg", strCategory: "Starter", strSource: "https://mock.example/60002", strInstructions: "Faire revenir les légumes.\nMouiller avec le bouillon.\nCuire 15 min.", strIngredient1: "Carrot", strMeasure1: "3", strIngredient2: "Vegetable broth", strMeasure2: "1 l", strIngredient3: "", strMeasure3: "" },
  "60003": { idMeal: "60003", strMeal: "Salade grecque à la feta (mock)", strMealThumb: "https://www.themealdb.com/images/media/meals/mock3.jpg", strCategory: "Side", strSource: "https://mock.example/60003", strInstructions: "Couper les légumes en dés.\nAjouter la feta.\nAssaisonner.", strIngredient1: "Feta cheese", strMeasure1: "100 g", strIngredient2: "Cucumber", strMeasure2: "1", strIngredient3: "Olive oil", strMeasure3: "1 tbsp" },
  "60004": { idMeal: "60004", strMeal: "Bœuf sauté à l'ail (mock)", strMealThumb: "https://www.themealdb.com/images/media/meals/mock4.jpg", strCategory: "Beef", strSource: "https://mock.example/60004", strInstructions: "Saisir le bœuf.\nAjouter l'ail.\nServir.", strIngredient1: "Beef", strMeasure1: "400 g", strIngredient2: "Garlic", strMeasure2: "3 cloves", strIngredient3: "Soy sauce", strMeasure3: "1 tbsp" },
  "60005": { idMeal: "60005", strMeal: "Riz sauté aux légumes (mock)", strMealThumb: "https://www.themealdb.com/images/media/meals/mock5.jpg", strCategory: "Vegetarian", strSource: "https://mock.example/60005", strInstructions: "Cuire le riz.\nSauter les légumes.\nMélanger et servir.", strIngredient1: "Rice", strMeasure1: "200 g", strIngredient2: "Carrot", strMeasure2: "2", strIngredient3: "Olive oil", strMeasure3: "1 tbsp" },
  "60006": { idMeal: "60006", strMeal: "Salade de riz aux herbes (mock)", strMealThumb: "https://www.themealdb.com/images/media/meals/mock6.jpg", strCategory: "Side", strSource: "https://mock.example/60006", strInstructions: "Cuire le riz et le refroidir.\nAjouter les herbes.\nAssaisonner.", strIngredient1: "Rice", strMeasure1: "150 g", strIngredient2: "Parsley", strMeasure2: "1 bunch", strIngredient3: "Olive oil", strMeasure3: "1 tbsp" },
  "60007": { idMeal: "60007", strMeal: "Poulet au citron (mock)", strMealThumb: "https://www.themealdb.com/images/media/meals/mock7.jpg", strCategory: "Chicken", strSource: "https://mock.example/60007", strInstructions: "Dorer le poulet.\nAjouter le jus de citron.\nLaisser réduire 5 min.", strIngredient1: "Chicken", strMeasure1: "400 g", strIngredient2: "Lemon", strMeasure2: "1", strIngredient3: "Olive oil", strMeasure3: "1 tbsp" },
};

let mealdbCursor = 0;

globalThis.fetch = async function mockFetch(url, opts) {
  const u = String(url);
  log(u);

  if (scenario === "all-down") {
    throw new Error("network down (mock)");
  }

  // Traducteur Mistral : renvoie un tableau JSON "FR::<texte>" de même longueur
  if (u.includes("api.mistral.ai/v1/chat/completions")) {
    const body = JSON.parse(opts && opts.body ? opts.body : "{}");
    const userMsg = (body.messages || []).find(m => m.role === "user");
    const texts = userMsg ? JSON.parse(userMsg.content) : [];
    return json({ choices: [{ message: { content: JSON.stringify(texts.map(t => "FR::" + t)) } }] });
  }

  // Repli MyMemory : traduit la query en "FRMM::<texte>"
  if (u.includes("api.mymemory.translated.net/get")) {
    const q = new URL(u).searchParams.get("q") || "";
    return json({ responseData: { translatedText: "FRMM::" + q }, responseStatus: 200 });
  }

  if (u.includes("api.spoonacular.com/recipes/informationBulk")) {
    const ids = new URL(u).searchParams.get("ids").split(",");
    const out = ids.map(id => spRecipe({
      id: Number(id),
      title: `Poulet coco façon basquaise (mock ${id})`,
      readyInMinutes: 25,
      spoonacularScore: 90,
      aggregateLikes: 500,
      extendedIngredients: [ing("chicken", "400 g chicken", 400, "g"), ing("coconut milk", "400 ml coconut milk", 400, "ml")],
    }));
    return json(out);
  }

  if (u.includes("api.spoonacular.com/recipes/complexSearch")) {
    if (scenario === "spoonacular-401") {
      return json({ code: 401, message: "Your API Key is invalid or has expired." }, 401);
    }
    const type = new URL(u).searchParams.get("type");
    const results = type === "soup" ? SP_SOUPS : type === "salad" ? SP_SALADS : SP_MAINS;
    return json({ results, offset: 0, number: results.length, totalResults: results.length });
  }

  if (u.includes("themealdb.com/api/json/v1/1/random.php")) {
    const meal = MEALDB_BRIEF[mealdbCursor % MEALDB_BRIEF.length];
    mealdbCursor += 1;
    return json({ meals: [meal] });
  }
  if (u.includes("themealdb.com/api/json/v1/1/lookup.php")) {
    const id = new URL(u).searchParams.get("i");
    return json({ meals: MEALDB_FULL[id] ? [MEALDB_FULL[id]] : null });
  }

  throw new Error(`URL inconnue du mock : ${u}`);
};
