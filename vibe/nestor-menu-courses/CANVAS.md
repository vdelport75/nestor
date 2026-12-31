---
name: "nestor-menu-courses"
title: "Nestor : menus & courses"
type: "react"
---

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValue, useTransform } from "framer-motion";

const STORES = ["CARREFOUR", "PICARD", "MARCHÃ"];
const SMALL_UNITS = ["cÃ s", "cÃ c", "pincÃ©e", "brins", "bouquet", "format"];
const AUTO_MAX_MINUTES = 30;
const MAX_STARCH_REPEATS = 2;
const MAX_PST_PER_WEEK = 1;
const HISTORY_KEY = "nestor.history.v1";
const HISTORY_MAX_ENTRIES = 12;
const HISTORY_LOOKBACK_WEEKS = 2;

const item = (id, name, qty, unit, category, options = {}) => ({
  id,
  name,
  qty,
  unit,
  category,
  store: options.store || "CARREFOUR",
  packSize: options.packSize || null,
  minPurchase: options.minPurchase || null,
  soldAs: options.soldAs || null,
  note: options.note || "",
});

const recipes = [
  {
    id: "one-pot-poulet-orzo",
    title: "One pot crÃ©meux au poulet & orzo",
    image: "https://static.jow.fr/1024x1024/recipes/WAEv3Zg6MaIWZw.jpg",
    url: "https://jow.fr/recipes/one-pot-cremeux-au-poulet-et-orzo-98h7lm8p5kbvmb4n0y1f",
    source: "Jow",
    time: "19 min",
    minutes: 19,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,5/5",
    reviews: "331 notes",
    reviewsCount: 331,
    tags: ["one-pot", "rapide", "Ã  adapter"],
    adaptation: "Ail retirÃ©, crÃ¨me de soja Ã  la place de la crÃ¨me fraÃ®che, bouillon Ã  vÃ©rifier.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "orzo",
    items: [
      item("orzo", "Orzo", 100, "g", "FÃCULENTS", { packSize: 500 }),
      item("poulet", "Poulet (escalope)", 1, "escalope", "PROTÃINES"),
      item("epinards-frais", "Ãpinards (jeunes pousses)", 150, "g", "LÃGUMES"),
      item("creme-soja", "CrÃ¨me de soja", 15, "ml", "ÃPICERIE", { packSize: 250, note: "Substitution Ã  valider selon composition et portion" }),
      item("tomates-sechees", "Tomates sÃ©chÃ©es", 20, "g", "ÃPICERIE"),
      item("bouillon", "Bouillon de volaille", 0.25, "cube", "ÃPICERIE", { packSize: 1, note: "Composition Ã  vÃ©rifier" }),
      item("herbes", "Herbes de Provence", 1, "pincÃ©e", "ÃPICERIE"),
    ],
  },
  {
    id: "one-pot-feta-brocoli",
    title: "One pot pÃ¢tes, feta & brocolis",
    image: "https://static.jow.fr/1024x1024/recipes/AHu0Mlk6hu8g1A.jpg",
    url: "https://jow.fr/recipes/one-pot-pates-feta-et-brocolis-8t3odbbv2fc30y0l07zk",
    source: "Jow",
    time: "35 min",
    minutes: 35,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,6/5",
    reviews: "292 notes",
    reviewsCount: 292,
    tags: ["one-pot", "four", "> 30 min"],
    adaptation: "Oignon et lardons retirÃ©s, crÃ¨me de soja, portion de brocoli et feta Ã  valider.",
    risk: "ÃlevÃ©",
    exception: "35 minutes et adaptations lourdes : exception explicite requise.",
    auto: false,
    starch: "penne",
    items: [
      item("penne", "Penne", 100, "g", "FÃCULENTS", { packSize: 500 }),
      item("feta", "Feta", 0.5, "feta", "CRÃMERIE / OEUFS", { note: "Portion et tolÃ©rance Ã  valider" }),
      item("brocoli", "Brocoli", 100, "g", "LÃGUMES", { note: "Portion Ã  valider" }),
      item("creme-soja", "CrÃ¨me de soja", 50, "ml", "ÃPICERIE", { packSize: 250, note: "Substitution Ã  valider" }),
    ],
  },
  {
    id: "one-pot-rigatoni",
    title: "One pot de rigatoni Ã  lâarrabbiata",
    image: "https://static.jow.fr/1024x1024/recipes/34rOJDgBv4gcvQ.jpg",
    url: "https://jow.fr/recipes/one-pot-de-rigatoni-a-l-arrabbiata-8xtd9k6sb1mo03ey1615",
    source: "Jow",
    time: "19 min",
    minutes: 19,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,4/5",
    reviews: "273 notes",
    reviewsCount: 273,
    tags: ["one-pot", "relevÃ©", "Ã  adapter"],
    adaptation: "Ãchalote retirÃ©e, crÃ¨me de soja, sauce arrabbiata, bouillon et parmesan Ã  vÃ©rifier.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "rigatoni",
    items: [
      item("rigatoni", "Rigatoni", 100, "g", "FÃCULENTS", { packSize: 500 }),
      item("petits-pois", "Petits pois surgelÃ©s", 70, "g", "SURGELÃS"),
      item("arrabbiata", "Sauce arrabbiata", 150, "g", "ÃPICERIE", { packSize: 400, note: "VÃ©rifier lâabsence dâail et dâoignon" }),
      item("creme-soja", "CrÃ¨me de soja", 15, "ml", "ÃPICERIE", { packSize: 250, note: "Substitution Ã  valider" }),
      item("parmesan", "Parmesan de chÃ¨vre", 40, "g", "CRÃMERIE / OEUFS", { note: "Ãviter le parmesan de vache (lait de vache)" }),
      item("bouillon", "Bouillon de volaille", 0.25, "cube", "ÃPICERIE", { packSize: 1, note: "Composition Ã  vÃ©rifier" }),
    ],
  },
  {
    id: "galette-complete",
    title: "Galette complÃ¨te",
    image: "https://static.jow.fr/1024x1024/recipes/W40exe5YldaZmA.jpg",
    url: "https://jow.fr/recipes/galette-complete-81pfd91j1lkg00ws06qy",
    source: "Jow",
    time: "8 min",
    minutes: 8,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,8/5",
    reviews: "4 495 notes",
    reviewsCount: 4495,
    tags: ["galette", "dÃ©pannage", "signature"],
    adaptation: "Plat de dÃ©pannage Ã  valider : Åuf, fromage, beurre et composition de la galette.",
    risk: "ÃlevÃ©",
    exception: "Produits laitiers, Åuf et gluten : validation explicite requise.",
    auto: false,
    starch: "sarrasin",
    items: [
      item("galette", "Galette bretonne", 1, "galette", "FÃCULENTS", { packSize: 4, note: "Composition et gluten Ã  vÃ©rifier" }),
      item("oeuf", "Åuf", 1, "Åuf", "CRÃMERIE / OEUFS", { packSize: 6, note: "TolÃ©rance Ã  valider" }),
      item("jambon", "Jambon blanc", 1, "tranche", "PROTÃINES"),
      item("fromage-rape", "Fromage rÃ¢pÃ©", 30, "g", "CRÃMERIE / OEUFS", { note: "TolÃ©rance Ã  valider" }),
    ],
  },
  {
    id: "galette-poulet",
    title: "Galette complÃ¨te au blanc de poulet",
    image: "https://static.jow.fr/1024x1024/recipes/dCzW0PjSdbtN9w.jpg",
    url: "https://jow.fr/recipes/galette-complete-au-blanc-de-poulet-8xqlk0fz7pg003h608na",
    source: "Jow",
    time: "8 min",
    minutes: 8,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,8/5",
    reviews: "642 notes",
    reviewsCount: 642,
    tags: ["galette", "dÃ©pannage", "rapide"],
    adaptation: "Variante de dÃ©pannage Ã  valider : Åuf, fromage, beurre et galette de sarrasin.",
    risk: "ÃlevÃ©",
    exception: "Produits laitiers, Åuf et gluten : validation explicite requise.",
    auto: false,
    starch: "sarrasin",
    items: [
      item("galette", "Galette bretonne", 1, "galette", "FÃCULENTS", { packSize: 4, note: "Composition et gluten Ã  vÃ©rifier" }),
      item("poulet-tranche", "Blanc de poulet", 1, "tranche", "PROTÃINES"),
      item("oeuf", "Åuf", 1, "Åuf", "CRÃMERIE / OEUFS", { packSize: 6, note: "TolÃ©rance Ã  valider" }),
      item("fromage-rape", "Fromage rÃ¢pÃ©", 30, "g", "CRÃMERIE / OEUFS", { note: "TolÃ©rance Ã  valider" }),
    ],
  },
  {
    id: "galette-chevre-epinards",
    title: "Galette chÃ¨vre, Ã©pinards & Åuf",
    image: "https://static.jow.fr/1024x1024/recipes/w00pPpf5J335vg.jpg",
    url: "https://jow.fr/recipes/galette-chevre-epinards-et-oeuf-9d3ngcv4mf6f6e7m14h2",
    source: "Jow",
    time: "19 min",
    minutes: 19,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,7/5",
    reviews: "17 notes",
    reviewsCount: 17,
    tags: ["galette", "signature", "Ã  adapter"],
    adaptation: "Ail et Ã©chalote retirÃ©s, crÃ¨me de soja, chÃ¨vre, Åuf et galette Ã  valider.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "sarrasin",
    items: [
      item("galette", "Galette bretonne", 1, "galette", "FÃCULENTS", { packSize: 4, note: "Composition Ã  vÃ©rifier" }),
      item("chevre-buche", "ChÃ¨vre (bÃ»che)", 50, "g", "CRÃMERIE / OEUFS", { note: "Portion et tolÃ©rance Ã  valider" }),
      item("epinards-surgeles", "Ãpinards surgelÃ©s", 80, "g", "SURGELÃS"),
      item("oeuf", "Åuf", 1, "Åuf", "CRÃMERIE / OEUFS", { packSize: 6, note: "TolÃ©rance Ã  valider" }),
      item("creme-soja", "CrÃ¨me de soja", 30, "ml", "ÃPICERIE", { packSize: 250, note: "Substitution Ã  valider" }),
    ],
  },
  {
    id: "lasagnes-epinards-chevre",
    title: "Lasagnes aux Ã©pinards & au chÃ¨vre frais",
    image: "https://jevaisvouscuisiner.com/wp-content/uploads/2026/09/lasagnes-epinards-bechamel.jpg",
    url: "https://jevaisvouscuisiner.com/lasagnes-epinards-et-chevre-frais/04/2015/",
    source: "Je vais vous cuisiner",
    time: "70 min",
    minutes: 70,
    baseServings: 6,
    servingsLabel: "6 Ã  8 parts Â· calcul sur 6",
    rating: "Note non indiquÃ©e",
    reviews: "Recette de blog",
    reviewsCount: 0,
    tags: ["signature", "lasagnes", "exception"],
    adaptation: "Plat signature Ã  retravailler : bÃ©chamel, produits laitiers, gluten et portions Ã  valider.",
    risk: "ÃlevÃ©",
    exception: "70 minutes, base de calcul 6 parts et adaptations lourdes : exception requise.",
    auto: false,
    starch: "lasagnes",
    items: [
      item("lasagnes", "Feuilles de lasagnes", 1, "paquet", "FÃCULENTS", { packSize: 1, note: "Poids du paquet et gluten Ã  vÃ©rifier" }),
      item("epinards-surgeles", "Ãpinards surgelÃ©s", 1000, "g", "SURGELÃS"),
      item("creme-soja", "CrÃ¨me de soja", 2, "cÃ s", "ÃPICERIE", { note: "Substitution Ã  valider" }),
      item("chevre-frais", "ChÃ¨vre frais", 300, "g", "CRÃMERIE / OEUFS", { note: "TolÃ©rance Ã  valider" }),
      item("beurre", "Margarine vÃ©gÃ©tale pour la bÃ©chamel", 70, "g", "CRÃMERIE / OEUFS", { note: "Remplace le beurre de vache (lait de vache Ã  Ã©viter)" }),
      item("farine", "Farine", 70, "g", "ÃPICERIE", { packSize: 1000 }),
      item("lait-soja", "Lait de soja pour la bÃ©chamel", 900, "ml", "ÃPICERIE", { packSize: 1000, note: "Composition et portion Ã  valider" }),
      item("gruyere", "Fromage rÃ¢pÃ© de chÃ¨vre", 150, "g", "CRÃMERIE / OEUFS", { note: "Ãviter le fromage de vache (lait de vache)" }),
    ],
  },
  {
    id: "quiche-chevre-epinards",
    title: "Quiche chÃ¨vre & Ã©pinards",
    image: "https://static.jow.fr/1024x1024/recipes/WgXg1IF7xibdPw.jpg",
    url: "https://jow.fr/recipes/quiche-chevre-epinards-89nzh3fuhktx84vm06ld",
    source: "Jow",
    time: "66 min",
    minutes: 66,
    baseServings: 6,
    servingsLabel: "1 quiche Â· sÃ©lecteur source 6 parts",
    rating: "4,6/5",
    reviews: "2 047 notes",
    reviewsCount: 2047,
    tags: ["quiche", "signature", "exception"],
    adaptation: "CrÃ¨me de soja ; chÃ¨vre, Åuf et pÃ¢te brisÃ©e Ã  valider. Temps long Ã  accepter.",
    risk: "ÃlevÃ©",
    exception: "66 minutes et produits Ã  valider : exception explicite requise.",
    auto: false,
    starch: "quiche",
    items: [
      item("pate-brisee", "PÃ¢te brisÃ©e", 1, "pÃ¢te", "FÃCULENTS", { packSize: 1, note: "Composition et gluten Ã  vÃ©rifier" }),
      item("oeuf", "Åuf", 3, "Åuf", "CRÃMERIE / OEUFS", { packSize: 6, note: "TolÃ©rance Ã  valider" }),
      item("creme-soja", "CrÃ¨me de soja", 45, "ml", "ÃPICERIE", { packSize: 250, note: "Substitution Ã  valider" }),
      item("chevre-buche", "ChÃ¨vre (bÃ»che)", 200, "g", "CRÃMERIE / OEUFS", { note: "TolÃ©rance Ã  valider" }),
      item("epinards-surgeles", "Ãpinards surgelÃ©s", 400, "g", "SURGELÃS"),
    ],
  },
  {
    id: "curry-courgettes-riz",
    title: "Curry de courgettes & riz",
    image: "https://static.jow.fr/1024x1024/recipes/gYxrOwNXH1IiKw.jpg",
    url: "https://jow.fr/recipes/curry-de-courgettes-et-riz-901oeplgfupc02s40wii",
    source: "Jow",
    time: "19 min",
    minutes: 19,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,5/5",
    reviews: "1 379 notes",
    reviewsCount: 1379,
    tags: ["base validÃ©e", "curry", "riz limitÃ©"],
    adaptation: "Version Nestor avec tofu ferme Ã  quantifier ; garder un seul repas avec riz.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "riz",
    items: [
      item("courgette", "Courgette", 1, "courgette", "LÃGUMES"),
      item("riz", "Riz", 70, "g", "FÃCULENTS", { packSize: 500 }),
      item("curry", "Curry en poudre", 0.5, "cÃ c", "ÃPICERIE"),
      item("lait-coco", "Lait de coco", 50, "ml", "ÃPICERIE", { note: "Composition Ã  vÃ©rifier" }),
      item("cacahuete", "CacahuÃ¨tes", 10, "g", "ÃPICERIE"),
      item("menthe", "Menthe fraÃ®che", 0.1, "bouquet", "FRAIS / HERBES"),
      item("tofu", "Tofu ferme", null, "g", "PROTÃINES", { packSize: 500, note: "QuantitÃ© de lâadaptation Nestor Ã  confirmer" }),
    ],
  },
  {
    id: "crevettes-courgettes",
    title: "Riz cantonais, crevettes & courgettes",
    image: "https://static.jow.fr/1024x1024/recipes/O2YXVaRzoJVZuw.jpg",
    url: "https://jow.fr/recipes/riz-cantonais-crevettes-et-courgettes-8ztl7xvuffdc02y7116k",
    source: "Jow",
    time: "15 min",
    minutes: 15,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,5/5",
    reviews: "484 notes",
    reviewsCount: 484,
    tags: ["base validÃ©e", "crevettes", "quinoa"],
    adaptation: "Remplacer le riz cantonais par du quinoa et vÃ©rifier la sauce soja.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "quinoa",
    items: [
      item("quinoa", "Quinoa", null, "g", "FÃCULENTS", { packSize: 500, note: "Ãquivalence Ã  confirmer pour remplacer 200 g de riz cantonais source par part" }),
      item("crevettes", "Crevettes cuites", 80, "g", "PROTÃINES"),
      item("courgette", "Courgette", 1, "courgette", "LÃGUMES"),
      item("sauce-soja", "Sauce soja sucrÃ©e", 1, "cÃ s", "ÃPICERIE", { note: "Composition Ã  vÃ©rifier" }),
      item("sesame", "Graines de sÃ©same", 1, "cÃ c", "ÃPICERIE"),
    ],
  },
  {
    id: "cabillaud-moutarde",
    title: "Cabillaud, Ã©crasÃ© & sauce moutarde",
    image: "https://static.jow.fr/1024x1024/recipes/sfZR9MyBF06iPA.jpg",
    url: "https://jow.fr/recipes/ecrase-de-pommes-de-terre-et-cabillaud-sauce-moutarde-8q6kifzlc0wi9yb103q1",
    source: "Jow",
    time: "27 min",
    minutes: 27,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,6/5",
    reviews: "239 notes",
    reviewsCount: 239,
    tags: ["poisson", "sauce", "Ã  adapter"],
    adaptation: "Vin retirÃ©, crÃ¨me de soja et citron-moutarde ; quantitÃ© de citron Ã  confirmer.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "pommes de terre",
    items: [
      item("pommes-terre", "Pommes de terre", 250, "g", "LÃGUMES"),
      item("cabillaud", "Cabillaud", 1, "filet", "PROTÃINES"),
      item("moutarde", "Moutarde Ã  lâancienne", 1, "cÃ s", "ÃPICERIE", { note: "Composition Ã  vÃ©rifier" }),
      item("creme-soja", "CrÃ¨me de soja", 50, "ml", "ÃPICERIE", { packSize: 250, note: "Substitution Ã  valider" }),
      item("citron", "Citron", null, "citron", "FRAIS / HERBES", { note: "QuantitÃ© Ã  confirmer pour la sauce citron-moutarde" }),
      item("persil", "Persil frais", 0.1, "bouquet", "FRAIS / HERBES"),
    ],
  },
  {
    id: "poulet-legumes-verts",
    title: "Poulet & poÃªlÃ©e de lÃ©gumes verts",
    image: "https://static.jow.fr/1024x1024/recipes/eYprBR1JrRtUsw.jpg",
    url: "https://jow.fr/recipes/poulet-et-poelee-de-legumes-verts-8nplly4cg5xf70hj0hr6",
    source: "Jow",
    time: "17 min",
    minutes: 17,
    baseServings: 1,
    servingsLabel: "1 part Â· base Jow",
    rating: "4,4/5",
    reviews: "259 notes",
    reviewsCount: 259,
    tags: ["poulet", "lÃ©gumes", "rapide"],
    adaptation: "Ajouter un fÃ©culent variÃ© et une sauce simple, avec compositions et quantitÃ©s Ã  valider.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "Ã  choisir",
    items: [
      item("poulet", "Poulet (escalope)", 1, "escalope", "PROTÃINES"),
      item("courgette", "Courgette", 100, "g", "LÃGUMES"),
      item("petits-pois", "Petits pois surgelÃ©s", 100, "g", "SURGELÃS"),
      item("artichauts", "Artichauts marinÃ©s", 50, "g", "ÃPICERIE", { note: "Composition Ã  vÃ©rifier" }),
      item("basilic", "Basilic frais", 2, "brins", "FRAIS / HERBES"),
      item("feculent", "FÃ©culent au choix", null, "g", "FÃCULENTS", { packSize: 500, note: "Choisir quinoa, patate douce ou pÃ¢tes et confirmer la quantitÃ©" }),
      item("sauce", "Sauce simple au choix", null, "format", "ÃPICERIE", { note: "DÃ©finir la sauce et le nombre de formats Ã  acheter" }),
    ],
  },
  {
    id: "saumon-fenouil-tomates",
    title: "Saumon au four, fenouil & tomates",
    image: "https://www.themealdb.com/images/media/meals/1548772327.jpg",
    url: "https://www.themealdb.com/meal/52959",
    source: "TheMealDB (CC BY)",
    time: "35 min",
    minutes: 35,
    baseServings: 2,
    servingsLabel: "2 parts Â· base TheMealDB",
    rating: "â",
    reviews: "source ouverte",
    reviewsCount: 0,
    tags: ["four", "saumon", "TheMealDB"],
    adaptation: "Recette TheMealDB crÃ©ditÃ©e : aucun ail/oignon. FÃ©culent Ã  ajouter (riz ou pommes de terre). Olives et citron Ã  valider.",
    risk: "Ã confirmer",
    exception: null,
    auto: false,
    starch: "Ã  choisir",
    items: [
      item("saumon-fenouil", "Saumon frais", 350, "g", "PROTÃINES"),
      item("fenouil", "Fenouil", 2, "bulbe", "LÃGUMES"),
      item("tomates-cerises-four", "Tomates cerises", 175, "g", "LÃGUMES"),
      item("olives-noires", "Olives noires", 50, "g", "ÃPICERIE", { packSize: 150, note: "QuantitÃ© Ã  confirmer" }),
      item("citron-four", "Citron", 1, "citron", "FRUITS"),
      item("huile-olive-four", "Huile dâolive", 1, "cÃ s", "ÃPICERIE"),
      item("persil-four", "Persil frais", 2, "cÃ c", "FRAIS / HERBES"),
      item("feculent-four", "FÃ©culent au choix", null, "g", "FÃCULENTS", { packSize: 500, note: "Riz, pommes de terre ou quinoa, quantitÃ© Ã  confirmer" }),
    ],
  },
  {
    id: "saumon-teriyaki",
    title: "Saumon teriyaki au sÃ©same",
    image: "https://www.themealdb.com/images/media/meals/xxyupu1468262513.jpg",
    url: "https://www.themealdb.com/meal/52773",
    source: "TheMealDB (CC BY)",
    time: "20 min",
    minutes: 20,
    baseServings: 2,
    servingsLabel: "2 parts Â· base TheMealDB",
    rating: "â",
    reviews: "source ouverte",
    reviewsCount: 0,
    tags: ["poÃªle", "saumon", "asiatique", "TheMealDB"],
    adaptation: "Sans ail/oignon. Sauce soja : surveiller le gluten (tamari sans gluten possible). SakÃ© remplaÃ§able par du bouillon. Miel selon la recette originale.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "Ã  choisir",
    items: [
      item("saumon-teriyaki", "Saumon frais", 450, "g", "PROTÃINES"),
      item("sauce-soja", "Sauce soja", 30, "ml", "ÃPICERIE", { packSize: 250, note: "Gluten : prendre du tamari sans gluten si besoin" }),
      item("sake", "SakÃ© (ou bouillon)", 30, "ml", "ÃPICERIE", { packSize: 250, note: "Alcool de cuisson, peut Ãªtre remplacÃ© par du bouillon" }),
      item("miel", "Miel", 1, "cÃ s", "ÃPICERIE", { note: "Selon la recette originale" }),
      item("huile-olive-teriyaki", "Huile dâolive", 1, "cÃ s", "ÃPICERIE"),
      item("sesame", "Graines de sÃ©same", 40, "g", "ÃPICERIE"),
      item("feculent-teriyaki", "FÃ©culent au choix", null, "g", "FÃCULENTS", { packSize: 500, note: "Riz thaÃ¯ ou nouilles de riz, quantitÃ© Ã  confirmer" }),
    ],
  },
  {
    id: "soupe-nouilles-saumon",
    title: "Soupe de nouilles de riz au saumon",
    image: "https://www.themealdb.com/images/media/meals/ikizdm1763760862.jpg",
    url: "https://www.themealdb.com/meal/53234",
    source: "TheMealDB (CC BY)",
    time: "15 min",
    minutes: 15,
    baseServings: 4,
    servingsLabel: "4 parts Â· base TheMealDB",
    rating: "â",
    reviews: "source ouverte",
    reviewsCount: 0,
    tags: ["soupe", "saumon", "asiatique", "TheMealDB"],
    adaptation: "Nouilles de riz sans gluten. Sauce soja : surveiller le gluten (tamari). PÃ¢te de curry thaÃ¯ Ã  vÃ©rifier impÃ©rativement.",
    risk: "Ã confirmer",
    exception: "PÃ¢te de curry rouge thaÃ¯ : vÃ©rifier lâÃ©tiquette (peut contenir ail, Ã©chalote ou crevettes). Sauce soja : surveiller le gluten.",
    auto: false,
    starch: "nouilles de riz",
    items: [
      item("bouillon-liquide", "Bouillon liquide", 1000, "ml", "ÃPICERIE", { packSize: 1000, note: "Composition Ã  vÃ©rifier" }),
      item("pate-curry", "PÃ¢te de curry rouge thaÃ¯", 30, "g", "ÃPICERIE", { packSize: 30, note: "VÃ©rifier lâabsence dâail, Ã©chalote et crevettes" }),
      item("nouilles-riz", "Nouilles de riz", 100, "g", "FÃCULENTS", { packSize: 250 }),
      item("shiitake", "Champignons shiitake", 150, "g", "LÃGUMES"),
      item("mais-doux", "MaÃ¯s doux", 125, "g", "SURGELÃS", { packSize: 285 }),
      item("saumon-soupe", "Saumon frais", 2, "pavÃ©", "PROTÃINES"),
      item("citron-vert", "Citron vert", 2, "citron vert", "FRUITS"),
      item("sauce-soja-soupe", "Sauce soja", 15, "ml", "ÃPICERIE", { note: "Gluten : tamari possible" }),
      item("sucre-roux", "Sucre roux", 1, "pincÃ©e", "ÃPICERIE"),
      item("coriandre", "Coriandre fraÃ®che", 1, "bouquet", "FRAIS / HERBES"),
    ],
  },
  {
    id: "aubergine-grillee-hummus",
    title: "Aubergine grillÃ©e faÃ§on hummus",
    image: "https://www.themealdb.com/images/media/meals/zub3s91764110535.jpg",
    url: "https://www.themealdb.com/meal/53278",
    source: "TheMealDB (CC BY)",
    time: "20 min",
    minutes: 20,
    baseServings: 2,
    servingsLabel: "2 parts Â· base TheMealDB",
    rating: "â",
    reviews: "source ouverte",
    reviewsCount: 0,
    tags: ["grill", "vÃ©gÃ©tarien", "TheMealDB"],
    adaptation: "Sans ail/oignon. Chapelure de pain : surveiller le gluten (pain sans gluten possible). Hummus : vÃ©rifier la composition (sÃ©same).",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "pain",
    items: [
      item("aubergine-grill", "Aubergine", 2, "piÃ¨ce", "LÃGUMES"),
      item("huile-vegetale", "Huile vÃ©gÃ©tale", 2, "cÃ s", "ÃPICERIE"),
      item("pain-tranches", "Pain de mie", 3, "tranche", "FÃCULENTS", { packSize: 1, note: "Gluten : pain sans gluten possible" }),
      item("hummus", "Hummus", 300, "g", "ÃPICERIE", { packSize: 300, note: "Composition Ã  vÃ©rifier (sÃ©same)" }),
      item("noix", "Noix", 100, "g", "ÃPICERIE", { packSize: 100 }),
      item("persil-grill", "Persil frais", 40, "g", "FRAIS / HERBES"),
      item("tomates-cerises-grill", "Tomates cerises", 200, "g", "LÃGUMES"),
      item("citron-grill", "Citron", 0.5, "citron", "FRUITS"),
    ],
  },
  {
    id: "salade-couscous-aubergine",
    title: "Salade de couscous Ã  lâaubergine grillÃ©e",
    image: "https://www.themealdb.com/images/media/meals/02s6gc1763799560.jpg",
    url: "https://www.themealdb.com/meal/53267",
    source: "TheMealDB (CC BY)",
    time: "25 min",
    minutes: 25,
    baseServings: 2,
    servingsLabel: "2 parts Â· base TheMealDB",
    rating: "â",
    reviews: "source ouverte",
    reviewsCount: 0,
    tags: ["grill", "vÃ©gÃ©tarien", "salade", "TheMealDB"],
    adaptation: "Couscous de blÃ© : surveiller le gluten. Fromage de chÃ¨vre uniquement (pas de fromage de vache). Bouillon de lÃ©gumes Ã  vÃ©rifier.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "couscous",
    items: [
      item("aubergine-salade", "Aubergine", 1, "piÃ¨ce", "LÃGUMES"),
      item("huile-olive-salade", "Huile dâolive", 3, "cÃ s", "ÃPICERIE"),
      item("couscous", "Couscous", 140, "g", "FÃCULENTS", { packSize: 500, note: "Contient du gluten (blÃ©)" }),
      item("bouillon-legumes", "Bouillon de lÃ©gumes", 225, "ml", "ÃPICERIE", { packSize: 500, note: "Composition Ã  vÃ©rifier" }),
      item("tomates-cerises-salade", "Tomates cerises", 200, "g", "LÃGUMES"),
      item("menthe", "Menthe fraÃ®che", 10, "g", "FRAIS / HERBES"),
      item("chevre-frais", "Fromage de chÃ¨vre frais", 100, "g", "FRAIS", { packSize: 100 }),
      item("citron-salade", "Citron", 0.5, "citron", "FRUITS"),
    ],
  },
  {
    id: "soupe-betterave",
    title: "Soupe de betterave (bortsch express)",
    image: "https://www.themealdb.com/images/media/meals/zadvgb1699012544.jpg",
    url: "https://www.themealdb.com/meal/53078",
    source: "TheMealDB (CC BY)",
    time: "25 min",
    minutes: 25,
    baseServings: 4,
    servingsLabel: "4 parts Â· base TheMealDB",
    rating: "â",
    reviews: "source ouverte",
    reviewsCount: 0,
    tags: ["soupe", "vÃ©gÃ©tarien", "TheMealDB"],
    adaptation: "Sans ail/oignon. Bouillon cube Ã  vÃ©rifier. Servir avec du pain si besoin.",
    risk: "Ã confirmer",
    exception: null,
    auto: true,
    starch: "pommes de terre",
    items: [
      item("betterave", "Betterave crue", 3, "piÃ¨ce", "LÃGUMES"),
      item("pommes-terre-soupe", "Pommes de terre", 3, "piÃ¨ce", "FÃCULENTS"),
      item("haricots-blancs", "Haricots blancs en boÃ®te", 400, "g", "ÃPICERIE", { packSize: 400 }),
      item("bouillon-soupe", "Bouillon de volaille", 1, "cube", "ÃPICERIE", { note: "Composition Ã  vÃ©rifier" }),
      item("huile-olive-soupe", "Huile dâolive", 4, "cÃ s", "ÃPICERIE"),
      item("aneth", "Aneth frais", 1, "bouquet", "FRAIS / HERBES"),
    ],
  },
];

const extras = [
  item("kiwi", "Kiwi vert", 6, "kiwi", "FRUITS", { store: "MARCHÃ" }),
  item("puree-picard", "PurÃ©e prÃªte Ã  lâemploi", 1, "paquet", "SURGELÃS", { store: "PICARD", packSize: 1, note: "Format et composition Ã  vÃ©rifier" }),
];

const getRecipe = id => recipes.find(recipe => recipe.id === id);
const dinnerLabels = ["Lundi soir", "Mardi soir", "Mercredi soir", "Jeudi soir", "Vendredi soir", "Samedi soir", "Dimanche soir"];
const lunchLabels = ["Samedi midi", "Dimanche midi", "Lundi midi", "Mardi midi"];

function makeSlots(dinners, lunches, servings, previous = []) {
  const definitions = [
    ...dinnerLabels.slice(0, dinners).map(label => ({ label, type: "DÃ®ner" })),
    ...lunchLabels.slice(0, lunches).map(label => ({ label, type: "DÃ©jeuner" })),
  ];
  const previousBySlot = new Map(previous.map(slot => [`${slot.type}|${slot.label}`, slot]));
  return definitions.map((definition, index) => {
    const key = `${definition.type}|${definition.label}`;
    const old = previousBySlot.get(key);
    return {
      id: `${definition.type}-${index}`,
      ...definition,
      servings: old?.servings || servings,
      recipeId: old?.recipeId || null,
    };
  });
}

function isAutoEligible(recipe) {
  return Boolean(recipe.auto) && recipe.minutes <= AUTO_MAX_MINUTES && recipe.risk !== "ÃlevÃ©" && !recipe.exception;
}

function pickVaried(sorted, total) {
  const chosen = [];
  while (chosen.length < total) {
    const remaining = sorted.filter(recipe => !chosen.some(selected => selected.id === recipe.id));
    if (!remaining.length) break;
    const varied = remaining.find(recipe => !chosen.some(selected => selected.starch === recipe.starch));
    chosen.push(varied || remaining[0]);
  }
  return chosen;
}

function chooseRecipes(candidates, total) {
  const available = [...candidates].sort((a, b) => Number(b.auto) - Number(a.auto) || a.minutes - b.minutes || b.reviewsCount - a.reviewsCount);
  return pickVaried(available, total);
}

function weekStartISO(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() + 6) % 7; // lundi = 0
  d.setDate(d.getDate() - day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function weekIndex(iso) {
  const parts = String(iso).split("-").map(Number);
  // Semaines alignÃ©es sur le lundi (lâepoch UTC dÃ©marre un jeudi : on dÃ©cale de 3 jours).
  return Math.floor((Date.UTC(parts[0], (parts[1] || 1) - 1, parts[2] || 1) + 259200000) / 604800000);
}

function formatWeekLabel(iso) {
  const parts = String(iso).split("-").map(Number);
  return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

function loadHistory(storage) {
  try {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (!store) return [];
    const raw = store.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(entry => entry && typeof entry.week === "string" && Array.isArray(entry.slots)).slice(0, HISTORY_MAX_ENTRIES);
  } catch (error) {
    return [];
  }
}

function persistHistory(next, storage) {
  try {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (store) store.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch (error) {
    // Stockage indisponible (navigation privÃ©e, etc.) : lâhistorique reste en mÃ©moire.
  }
  return next;
}

function recordHistory(history, entry, storage) {
  return persistHistory([entry, ...history].slice(0, HISTORY_MAX_ENTRIES), storage);
}

function replaceHistory(next, storage) {
  const clean = (Array.isArray(next) ? next : []).filter(entry => entry && typeof entry.week === "string" && Array.isArray(entry.slots)).slice(0, HISTORY_MAX_ENTRIES);
  return persistHistory(clean, storage);
}

function clearHistory(storage) {
  try {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    if (store) store.removeItem(HISTORY_KEY);
  } catch (error) {
    // idem
  }
  return [];
}

function recipeUsage(history, currentWeek) {
  const usage = new Map();
  const currentIndex = weekIndex(currentWeek);
  history.forEach(entry => {
    const age = currentIndex - weekIndex(entry.week);
    (entry.slots || []).forEach(slot => {
      if (!slot.recipeId) return;
      const previous = usage.get(slot.recipeId) || { count: 0, lastAge: Infinity };
      previous.count += 1;
      previous.lastAge = Math.min(previous.lastAge, age);
      usage.set(slot.recipeId, previous);
    });
  });
  return usage;
}

function chooseWeeklyRecipes(candidates, total, history, currentWeek) {
  if (!candidates.length) return [];
  const usage = recipeUsage(history || [], currentWeek);
  const offset = ((weekIndex(currentWeek) % candidates.length) + candidates.length) % candidates.length;
  const scored = candidates.map((recipe, index) => {
    const u = usage.get(recipe.id) || { count: 0, lastAge: Infinity };
    const recentPenalty = u.lastAge <= HISTORY_LOOKBACK_WEEKS ? 1000 : 0;
    const rotationBonus = ((index + offset) % candidates.length) * 0.5;
    return { recipe, score: recentPenalty + u.count * 10 - rotationBonus };
  }).sort((a, b) => a.score - b.score || a.recipe.minutes - b.recipe.minutes || b.recipe.reviewsCount - a.recipe.reviewsCount);
  return pickVaried(scored.map(entry => entry.recipe), total);
}

function completeMenuSlots(slots, automaticOnly = true, history = null, currentWeek = null) {
  const next = slots.map(slot => ({ ...slot }));
  const used = new Set(next.filter(slot => slot.recipeId).map(slot => slot.recipeId));
  const pool = recipes.filter(recipe => (!automaticOnly || isAutoEligible(recipe)) && !used.has(recipe.id));
  const count = next.filter(slot => !slot.recipeId).length;
  const candidates = history && currentWeek ? chooseWeeklyRecipes(pool, count, history, currentWeek) : chooseRecipes(pool, count);
  let cursor = 0;
  next.forEach(slot => {
    if (!slot.recipeId && candidates[cursor]) {
      slot.recipeId = candidates[cursor].id;
      cursor += 1;
    }
  });
  return next;
}

function getMenuValidationError(slots) {
  if (slots.length === 0) return "Ajoute au moins un repas avant de valider.";
  const incomplete = slots.filter(slot => !getRecipe(slot.recipeId));
  if (incomplete.length > 0) {
    const labels = incomplete.map(slot => slot.label).join(", ");
    return `Choisis une recette pour : ${labels}.`;
  }
  return "";
}

function getBusinessWarnings(slots) {
  const warnings = [];
  const chosen = slots.map(slot => getRecipe(slot.recipeId)).filter(Boolean);
  const seen = new Map();
  chosen.forEach(recipe => {
    const count = (seen.get(recipe.id) || 0) + 1;
    seen.set(recipe.id, count);
    if (count === 2) warnings.push(`${recipe.title} est prÃ©vu deux fois.`);
  });
  const starchCounts = chosen.reduce((acc, recipe) => {
    acc[recipe.starch] = (acc[recipe.starch] || 0) + 1;
    return acc;
  }, {});
  Object.entries(starchCounts).filter(([, count]) => count > MAX_STARCH_REPEATS).forEach(([starch, count]) => {
    warnings.push(`Le fÃ©culent Â« ${starch} Â» revient ${count} fois cette semaine.`);
  });
  const pstCount = chosen.filter(recipe => recipe.pst || recipe.tags.some(tag => tag.toUpperCase().includes("PST"))).length;
  if (pstCount > MAX_PST_PER_WEEK) warnings.push(`PST prÃ©vu ${pstCount} fois : la prÃ©fÃ©rence est dâen garder un seul repas partagÃ© par semaine, avec portion Ã  valider.`);
  const longMeals = chosen.filter(recipe => recipe.minutes > AUTO_MAX_MINUTES);
  if (longMeals.length > 0) warnings.push(`${longMeals.length} repas dÃ©passent ${AUTO_MAX_MINUTES} minutes et sont traitÃ©s comme des exceptions.`);
  return warnings;
}

function parseQuantity(value) {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function buildShoppingRows(slots, selectedExtras, customQuantities) {
  const rows = [];
  slots.filter(slot => slot.recipeId).forEach(slot => {
    const recipe = getRecipe(slot.recipeId);
    if (!recipe) return;
    const scale = slot.servings / recipe.baseServings;
    recipe.items.forEach(ingredient => {
      const rowKey = `${slot.id}|${ingredient.id}`;
      const custom = parseQuantity(customQuantities[rowKey]);
      const qty = custom !== null ? custom : ingredient.qty === null ? null : ingredient.qty * scale;
      rows.push({
        rowKey,
        slotId: slot.id,
        slotLabel: slot.label,
        recipeTitle: recipe.title,
        ingredient,
        qty,
        aggregateKey: `${ingredient.name.toLowerCase()}|${ingredient.unit}|${ingredient.category}|${ingredient.store}|${ingredient.packSize}|${ingredient.minPurchase}|${ingredient.soldAs}`,
      });
    });
  });
  extras.filter(ingredient => selectedExtras[ingredient.id]).forEach(ingredient => {
    const rowKey = `extra|${ingredient.id}`;
    const custom = parseQuantity(customQuantities[rowKey]);
    const qty = custom !== null ? custom : ingredient.qty;
    rows.push({
      rowKey,
      slotId: `extra-${ingredient.id}`,
      slotLabel: "Extra",
      recipeTitle: "Ajout Ã  la semaine",
      ingredient,
      qty,
      aggregateKey: `${ingredient.name.toLowerCase()}|${ingredient.unit}|${ingredient.category}|${ingredient.store}|${ingredient.packSize}|${ingredient.minPurchase}|${ingredient.soldAs}`,
    });
  });
  return rows;
}

function aggregateShopping(rows) {
  const lines = new Map();
  rows.forEach(row => {
    if (!lines.has(row.aggregateKey)) {
      lines.set(row.aggregateKey, {
        key: row.aggregateKey,
        name: row.ingredient.name,
        unit: row.ingredient.unit,
        category: row.ingredient.category,
        defaultStore: row.ingredient.store,
        packSize: row.ingredient.packSize,
        minPurchase: row.ingredient.minPurchase,
        soldAs: row.ingredient.soldAs,
        smallFormat: SMALL_UNITS.includes(row.ingredient.unit),
        total: 0,
        missing: [],
        recipes: [],
      });
    }
    const line = lines.get(row.aggregateKey);
    if (row.qty === null) line.missing.push(row);
    else line.total += row.qty;
    if (!line.recipes.includes(row.recipeTitle)) line.recipes.push(row.recipeTitle);
  });
  return [...lines.values()];
}

function formatQuantity(value, unit) {
  let amount = value;
  let displayedUnit = unit;
  if (unit === "g" && amount >= 1000) {
    amount /= 1000;
    displayedUnit = "kg";
  }
  if (unit === "ml" && amount >= 1000) {
    amount /= 1000;
    displayedUnit = "L";
  }
  const rounded = Math.round(amount * 100) / 100;
  return `${String(rounded).replace(".", ",")} ${displayedUnit}`;
}

function purchaseInfo(line, stocks, storeOverrides) {
  const stock = parseQuantity(stocks[line.key]) || 0;
  const needed = Math.max(0, line.total - stock);
  const store = storeOverrides[line.key] || line.defaultStore;
  if (needed <= 0) return { needed: 0, store, label: "Stock suffisant" };
  if (line.smallFormat) return { needed, store, label: "1 format" };
  let purchase = needed;
  if (line.packSize) {
    purchase = Math.ceil((needed - 1e-9) / line.packSize) * line.packSize;
  } else if (line.unit === "g" || line.unit === "ml") {
    const minimum = line.minPurchase || 1;
    purchase = Math.ceil((needed - 1e-9) / minimum) * minimum;
  } else {
    purchase = Math.ceil(needed - 1e-9);
  }
  const suffix = line.soldAs === "vrac" ? " vrac" : "";
  return { needed, store, label: `${formatQuantity(purchase, line.unit)}${suffix}` };
}

function generateKeep(lines, stocks, storeOverrides, prices) {
  const purchasable = lines.map(line => ({ line, purchase: purchaseInfo(line, stocks, storeOverrides) })).filter(entry => entry.purchase.needed > 0);
  if (purchasable.length === 0) return "AUCUN ACHAT\n\nTous les besoins sont couverts par les stocks saisis.";
  const sections = [];
  STORES.forEach(store => {
    const storeEntries = purchasable.filter(entry => entry.purchase.store === store);
    if (!storeEntries.length) return;
    sections.push(store);
    const categories = [...new Set(storeEntries.map(entry => entry.line.category))].sort();
    categories.forEach(category => {
      sections.push("", category);
      storeEntries.filter(entry => entry.line.category === category).forEach(entry => {
        sections.push(`${entry.line.name} ${entry.purchase.label}`);
      });
    });
    sections.push("");
  });
  const completeBudget = purchasable.length > 0 && purchasable.every(entry => parseQuantity(prices[entry.line.key]) > 0);
  if (completeBudget) {
    sections.push("BUDGET INDICATIF", "");
    let total = 0;
    STORES.forEach(store => {
      const amount = purchasable.filter(entry => entry.purchase.store === store).reduce((sum, entry) => sum + Number(prices[entry.line.key]), 0);
      if (amount > 0) {
        total += amount;
        sections.push(`${store} : ${amount.toFixed(2).replace(".", ",")} â¬`);
      }
    });
    sections.push(`Total : ${total.toFixed(2).replace(".", ",")} â¬`);
  }
  return sections.join("\n").trim();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    let success = false;
    try {
      success = document.execCommand("copy");
    } catch (copyError) {
      success = false;
    }
    textarea.remove();
    return success;
  }
}

function Pill({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-[#edf0e8] text-[#425348]",
    orange: "bg-[#fff0e7] text-[#a55345]",
    green: "bg-[#e4f1e8] text-[#2f6652]",
    dark: "bg-white/15 text-white backdrop-blur-md",
  };
  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

function SourceLink({ url, label }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <a href={url} target="_blank" rel="noreferrer noopener" className="text-sm font-bold text-[#b45f36] underline decoration-[#d9a58d] underline-offset-4">{label}</a>
      <button type="button" onClick={async () => setCopied(await copyText(url))} className="text-xs font-semibold text-[#617068] underline underline-offset-4">{copied ? "Lien copiÃ©" : "Copier le lien"}</button>
    </span>
  );
}

function RecipeImage({ recipe, className = "", eager = false }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div role="img" aria-label={`Photo indisponible pour ${recipe.title}`} className={`${className} flex items-center justify-center bg-[#e8e1d8] p-4 text-center text-xs font-semibold text-[#6f6258]`}>Photo indisponible. La fiche source reste disponible.</div>;
  return <img src={recipe.image} alt={recipe.title} loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" draggable="false" onError={() => setFailed(true)} className={className} />;
}

function AppHeader({ step, onReset }) {
  const currentStep = step === "menu" ? 2 : step === "courses" ? 3 : 1;
  return (
    <header className="border-b border-[#e4e7de] bg-[#f7f5ef]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#d97745] text-xl font-black text-white">n</div>
          <div><p className="font-extrabold tracking-tight text-[#25332d]">nestor</p><p className="text-xs text-[#7b867e]">Des envies aux courses</p></div>
        </div>
        <div className="flex items-center gap-2">
          {["1 Â· Choix", "2 Â· Menu", "3 Â· Courses"].map((label, index) => (
            <span key={label} aria-current={currentStep === index + 1 ? "step" : undefined} className={`rounded-full px-3 py-1.5 text-xs font-bold ${currentStep === index + 1 ? "bg-[#25332d] text-white" : "bg-[#e9ede4] text-[#718074]"}`}>{label}</span>
          ))}
          <button type="button" onClick={onReset} className="ml-2 rounded-full border border-[#d8ddd3] bg-white px-3 py-1.5 text-xs font-bold text-[#425348]">Recommencer</button>
        </div>
      </div>
    </header>
  );
}

function SwipeStep({ decisions, onDecision, onFinished }) {
  const [index, setIndex] = useState(0);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 300], [-14, 14]);
  const keepOpacity = useTransform(x, [25, 140], [0, 1]);
  const skipOpacity = useTransform(x, [-140, -25], [1, 0]);
  const reduceMotion = useMemo(() => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const current = recipes[index];
  const keptCount = Object.values(decisions).filter(value => value === "keep").length;

  useEffect(() => {
    const onKeyDown = event => {
      if (event.key === "ArrowRight") swipe("right");
      if (event.key === "ArrowLeft") swipe("left");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index]);

  function swipe(direction) {
    onDecision(current.id, direction === "right" ? "keep" : "skip");
    if (index === recipes.length - 1) {
      onFinished();
      return;
    }
    setIndex(value => value + 1);
    x.set(0);
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><p className="text-sm font-bold uppercase tracking-[0.18em] text-[#b45f36]">Ãtape 1 Â· Tes envies</p><h1 className="mt-2 text-3xl font-black tracking-tight text-[#25332d] sm:text-4xl">Quâest-ce qui donne envie ?</h1></div>
        <p className="text-sm font-semibold text-[#718074]">Carte {index + 1} sur {recipes.length} Â· {keptCount} retenue{keptCount > 1 ? "s" : ""}</p>
      </div>
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#e3e7de]"><div className="h-full rounded-full bg-[#d97745] transition-all" style={{ width: `${((index + 1) / recipes.length) * 100}%` }} /></div>
      <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="mx-auto w-full max-w-[430px]">
          <motion.div key={current.id} drag={reduceMotion ? false : "x"} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.75} dragSnapToOrigin onDragEnd={(_, info) => { if (info.offset.x > 110) swipe("right"); else if (info.offset.x < -110) swipe("left"); }} initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} style={{ x, rotate }} className="relative h-[620px] cursor-grab overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-2xl shadow-[#d8d4c8] active:cursor-grabbing">
            <div className="relative h-[56%] overflow-hidden bg-[#dfe5d8]">
              <RecipeImage recipe={current} eager className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-black/25" />
              <div className="absolute left-5 right-5 top-5 flex flex-wrap gap-2">{current.tags.map(tag => <Pill key={tag} tone="dark">{tag}</Pill>)}</div>
              <motion.div style={{ opacity: keepOpacity }} className="pointer-events-none absolute left-6 top-20 rounded-2xl border-4 border-[#b8f5d0] px-4 py-2 text-2xl font-black uppercase text-[#b8f5d0] -rotate-12">Retenir</motion.div>
              <motion.div style={{ opacity: skipOpacity }} className="pointer-events-none absolute right-6 top-20 rounded-2xl border-4 border-[#ffd0c7] px-4 py-2 text-2xl font-black uppercase text-[#ffd0c7] rotate-12">Ãcarter</motion.div>
              <div className="absolute bottom-5 left-5 right-5 text-white"><p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-white/70">{current.source}</p><h2 className="text-3xl font-black leading-tight">{current.title}</h2></div>
            </div>
            <div className="flex h-[44%] flex-col p-5">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-[#f5f6f1] p-3"><p className="text-lg font-extrabold">{current.time}</p><p className="mt-1 text-[11px] text-[#7b867e]">Temps total</p></div>
                <div className="rounded-2xl bg-[#f5f6f1] p-3"><p className="text-sm font-extrabold leading-5">{current.servingsLabel}</p><p className="mt-1 text-[11px] text-[#7b867e]">Base source</p></div>
                <div className="rounded-2xl bg-[#f5f6f1] p-3"><p className="text-lg font-extrabold">{current.rating}</p><p className="mt-1 text-[11px] text-[#7b867e]">{current.reviews}</p></div>
              </div>
              <div className="mt-4 rounded-2xl bg-[#fff5ee] p-4"><p className="text-xs font-black uppercase tracking-wider text-[#b45f36]">Adaptation Ã  valider</p><p className="mt-2 text-sm leading-6 text-[#725c50]">{current.adaptation}</p></div>
              <div className="mt-auto pt-3"><SourceLink url={current.url} label="Voir la recette source" /></div>
            </div>
          </motion.div>
          <div className="mt-6 flex items-center justify-center gap-4">
            <button type="button" onClick={() => swipe("left")} className="h-14 rounded-full border border-[#e4c9bd] bg-white px-6 font-extrabold text-[#a55345] shadow-sm">â Ãcarter</button>
            <button type="button" onClick={() => swipe("right")} className="h-14 rounded-full bg-[#2f6652] px-7 font-extrabold text-white shadow-lg">Retenir â</button>
          </div>
          <p className="mt-4 text-center text-xs text-[#8a948c]">Glisser, utiliser les boutons ou les flÃ¨ches du clavier.</p>
          <button type="button" onClick={onFinished} className="mx-auto mt-5 flex rounded-full border border-[#2f6652] bg-white px-6 py-3 text-sm font-extrabold text-[#2f6652] shadow-sm">Voir ma shortlist ({keptCount}) â</button>
          <p className="mt-2 text-center text-xs text-[#8a948c]">Pas besoin de traiter les 12 cartes : tu pourras complÃ©ter le menu ensuite.</p>
        </section>
        <aside className="space-y-5">
          <section className="rounded-[1.75rem] border border-[#e5e7df] bg-white p-6 shadow-sm">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#b45f36]">Ce qui se passera ensuite</p>
            <div className="mt-4 space-y-4 text-sm leading-6 text-[#617068]">
              <p><strong className="text-[#25332d]">1.</strong> Tu relis ta shortlist.</p>
              <p><strong className="text-[#25332d]">2.</strong> Nestor assemble 5 dÃ®ners + 2 dÃ©jeuners pour 2.</p>
              <p><strong className="text-[#25332d]">3.</strong> Tu valides le menu en une fois, puis vÃ©rifies les quantitÃ©s et les stocks.</p>
              <p><strong className="text-[#25332d]">4.</strong> La liste est regroupÃ©e par Carrefour, Picard et MarchÃ©, puis copiable au format Keep.</p>
            </div>
          </section>
          <section className="rounded-[1.75rem] bg-[#25332d] p-6 text-white"><h2 className="font-extrabold">Aucun envoi automatique</h2><p className="mt-3 text-sm leading-6 text-white/70">Drive, Sheets et Keep ne sont jamais modifiÃ©s par le swipe. La liste est seulement copiÃ©e ou tÃ©lÃ©chargÃ©e aprÃ¨s tes validations.</p><p className="mt-3 text-xs leading-5 text-white/50">Sources des recettes : Jow et TheMealDB (base ouverte, licence CC BY, crÃ©dit affichÃ© sur chaque fiche et lien source vÃ©rifiable). Photos rÃ©elles des recettes.</p></section>
        </aside>
      </div>
    </main>
  );
}

function AppContent() {
  const [step, setStep] = useState("swipe");
  const [decisions, setDecisions] = useState({});
  const [dinners, setDinners] = useState(5);
  const [lunches, setLunches] = useState(2);
  const [defaultServings, setDefaultServings] = useState(2);
  const [slots, setSlots] = useState([]);
  const [selectedExtras, setSelectedExtras] = useState({});
  const [customQuantities, setCustomQuantities] = useState({});
  const [stocks, setStocks] = useState({});
  const [storeOverrides, setStoreOverrides] = useState({});
  const [prices, setPrices] = useState({});
  const [menuValidated, setMenuValidated] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [menuError, setMenuError] = useState("");
  const [history, setHistory] = useState(() => loadHistory());
  const [rememberMenu, setRememberMenu] = useState(true);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const contentRef = useRef(null);
  const importRef = useRef(null);
  const currentWeek = weekStartISO(new Date());

  const kept = recipes.filter(recipe => decisions[recipe.id] === "keep");
  const rawRows = useMemo(() => buildShoppingRows(slots, selectedExtras, customQuantities), [slots, selectedExtras, customQuantities]);
  const lines = useMemo(() => aggregateShopping(rawRows), [rawRows]);
  const missingRows = rawRows.filter(row => row.qty === null);
  const keepText = useMemo(() => generateKeep(lines, stocks, storeOverrides, prices), [lines, stocks, storeOverrides, prices]);
  const purchasable = useMemo(() => lines.map(line => ({ line, purchase: purchaseInfo(line, stocks, storeOverrides) })).filter(entry => entry.purchase.needed > 0), [lines, stocks, storeOverrides]);
  const purchasableCount = purchasable.length;
  const completeBudget = purchasableCount > 0 && purchasable.every(entry => parseQuantity(prices[entry.line.key]) > 0);
  const canExport = menuValidated && missingRows.length === 0;
  const businessWarnings = useMemo(() => getBusinessWarnings(slots), [slots]);
  const autoFillCount = slots.filter(slot => !slot.recipeId).length;
  const exceptionSlots = slots.filter(slot => getRecipe(slot.recipeId)?.exception);
  const readyCount = slots.filter(slot => getRecipe(slot.recipeId)).length;

  useEffect(() => {
    setCopyStatus("");
    const element = contentRef.current;
    if (element) {
      element.focus({ preventScroll: true });
      element.scrollIntoView({ block: "start" });
    }
  }, [step]);

  function reset() {
    setStep("swipe");
    setDecisions({});
    setDinners(5);
    setLunches(2);
    setDefaultServings(2);
    setSlots([]);
    setSelectedExtras({});
    setCustomQuantities({});
    setStocks({});
    setStoreOverrides({});
    setPrices({});
    setMenuValidated(false);
    setCopyStatus("");
    setMenuError("");
  }

  function startMenu() {
    const total = dinners + lunches;
    const chosen = kept.length ? chooseWeeklyRecipes(kept, total, history, currentWeek) : [];
    const nextSlots = makeSlots(dinners, lunches, defaultServings);
    nextSlots.forEach((slot, index) => { slot.recipeId = chosen[index]?.id || null; });
    setSlots(completeMenuSlots(nextSlots, true, history, currentWeek));
    setMenuValidated(false);
    setMenuError("");
    setStep("menu");
  }

  function updateConfiguration(nextDinners, nextLunches, nextServings) {
    setDinners(nextDinners);
    setLunches(nextLunches);
    setDefaultServings(nextServings);
    setSlots(previous => makeSlots(nextDinners, nextLunches, nextServings, previous));
    setMenuValidated(false);
    setMenuError("");
  }

  function fillAutomatic() {
    setSlots(previous => completeMenuSlots(previous, true, history, currentWeek));
    setMenuValidated(false);
    setMenuError("");
  }

  function updateSlot(slotId, patch) {
    setSlots(previous => previous.map(slot => slot.id === slotId ? { ...slot, ...patch } : slot));
    if (patch.recipeId !== undefined || patch.servings !== undefined) {
      setCustomQuantities(previous => {
        const next = { ...previous };
        Object.keys(next).filter(key => key.startsWith(`${slotId}|`)).forEach(key => delete next[key]);
        return next;
      });
    }
    setMenuValidated(false);
    setMenuError("");
  }

  function validateMenu() {
    const nextSlots = completeMenuSlots(slots, true, history, currentWeek);
    const error = getMenuValidationError(nextSlots);
    setSlots(nextSlots);
    setCopyStatus("");
    if (error) {
      setMenuError(error);
      return;
    }
    if (rememberMenu) {
      const entry = {
        week: currentWeek,
        at: new Date().toISOString(),
        slots: nextSlots.map(slot => ({ type: slot.type, label: slot.label, recipeId: slot.recipeId, servings: slot.servings })),
      };
      setHistory(previous => recordHistory(previous, entry));
    }
    setMenuError("");
    setMenuValidated(true);
    setStep("courses");
  }

  function exportHistory() {
    if (!history.length) return;
    const blob = new Blob([JSON.stringify({ app: "nestor", version: 1, exportedAt: new Date().toISOString(), weeks: history }, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "nestor-historique.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setCopyStatus("Historique exportÃ© en fichier JSON. Importe-le sur un autre appareil si besoin.");
  }

  function importHistory(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const weeks = Array.isArray(parsed) ? parsed : parsed.weeks;
        const next = replaceHistory(weeks);
        setHistory(next);
        setCopyStatus(next.length ? `Historique importÃ© : ${next.length} semaine${next.length > 1 ? "s" : ""} mÃ©morisÃ©e${next.length > 1 ? "s" : ""}.` : "Fichier lu, mais aucune semaine valide trouvÃ©e.");
      } catch (error) {
        setCopyStatus("Import impossible : le fichier nâest pas un export JSON Nestor valide.");
      }
    };
    reader.onerror = () => setCopyStatus("Lecture du fichier impossible.");
    reader.readAsText(file);
  }

  function clearLocalHistory() {
    if (!confirmClearHistory) {
      setConfirmClearHistory(true);
      return;
    }
    setHistory(clearHistory());
    setConfirmClearHistory(false);
    setCopyStatus("Historique local effacÃ©. Rien nâa Ã©tÃ© envoyÃ© ailleurs.");
  }

  function exportBlockReason() {
    if (!menuValidated) return "Valide dâabord le menu Ã  lâÃ©tape 2.";
    if (missingRows.length > 0) return `${missingRows.length} quantitÃ©${missingRows.length > 1 ? "s" : ""} Ã  confirmer dans la section orange avant lâexport.`;
    return "";
  }

  function focusBlocker() {
    const section = document.getElementById("quantites-manquantes");
    if (section) section.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function copyKeep() {
    const reason = exportBlockReason();
    if (reason) {
      setCopyStatus(reason);
      focusBlocker();
      return;
    }
    const success = await copyText(keepText);
    setCopyStatus(success ? "Liste copiÃ©e. Colle-la dans Google Keep." : "Copie bloquÃ©e. SÃ©lectionne le texte dans lâaperÃ§u pour le copier manuellement.");
  }

  function downloadKeep() {
    const reason = exportBlockReason();
    if (reason) {
      setCopyStatus(reason);
      focusBlocker();
      return;
    }
    const blob = new Blob([keepText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "nestor-courses.txt";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setCopyStatus("Fichier texte gÃ©nÃ©rÃ©. Si le tÃ©lÃ©chargement est bloquÃ©, utilise le bouton Copier.");
  }

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#25332d]" style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
      <style>{`:focus-visible { outline: 3px solid #d97745; outline-offset: 2px; border-radius: 0.5rem; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; } }`}</style>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#25332d] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white">Aller au contenu</a>
      <AppHeader step={step} onReset={reset} />
      <div id="contenu" ref={contentRef} tabIndex={-1} className="outline-none">
      {step === "swipe" && <SwipeStep decisions={decisions} onDecision={(id, decision) => setDecisions(previous => ({ ...previous, [id]: decision }))} onFinished={() => setStep("review")} />}

      {step === "review" && (
        <main className="mx-auto max-w-6xl px-5 py-8">
          <section className="rounded-[2rem] bg-[#25332d] p-7 text-white shadow-xl sm:p-10">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#d9b49d]">Shortlist terminÃ©e</p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">{kept.length} idÃ©e{kept.length > 1 ? "s" : ""} retenue{kept.length > 1 ? "s" : ""}.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/70">Tu peux encore modifier les dÃ©cisions. Ensuite, Nestor assemble le menu et calcule les courses Ã  partir des quantitÃ©s sources et de tes validations.</p>
          </section>
          <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {recipes.map(recipe => (
              <article key={recipe.id} className={`rounded-3xl border bg-white p-5 shadow-sm ${decisions[recipe.id] === "keep" ? "border-[#9fc4ae]" : "border-[#e5e7df] opacity-70"}`}>
                <div className="flex items-start justify-between gap-3"><div><Pill tone={decisions[recipe.id] === "keep" ? "green" : "neutral"}>{decisions[recipe.id] === "keep" ? "Retenue" : "ÃcartÃ©e"}</Pill><h2 className="mt-3 text-lg font-extrabold leading-tight">{recipe.title}</h2></div><RecipeImage recipe={recipe} className="h-16 w-16 shrink-0 rounded-2xl object-cover" /></div>
                <p className="mt-3 text-sm leading-6 text-[#617068]">{recipe.adaptation}</p>
                <div className="mt-4 flex items-center justify-between gap-3"><SourceLink url={recipe.url} label="Source" /><button type="button" onClick={() => setDecisions(previous => ({ ...previous, [recipe.id]: decisions[recipe.id] === "keep" ? "skip" : "keep" }))} className="rounded-full border border-[#d8ddd3] px-4 py-2 text-xs font-bold">{decisions[recipe.id] === "keep" ? "Ãcarter" : "Retenir"}</button></div>
              </article>
            ))}
          </div>
          <section className="mt-8 rounded-3xl border border-[#e5e7df] bg-white p-5 shadow-sm">
            <h2 className="font-extrabold">Historique local Â· semaine du {formatWeekLabel(currentWeek)}</h2>
            <p className="mt-1 text-xs leading-5 text-[#7b867e]">ConservÃ© uniquement dans ce navigateur (localStorage) : rien nâest envoyÃ© Ã  Drive, Sheets, Keep ou un autre service. Les recettes vues les {HISTORY_LOOKBACK_WEEKS} derniÃ¨res semaines sont Ã©vitÃ©es quand câest possible, pour que le menu se rÃ©invente chaque semaine.</p>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-[#617068]">Aucune semaine mÃ©morisÃ©e pour lâinstant. Coche Â« MÃ©moriser ce menu Â» lors de la validation pour commencer lâhistorique.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {history.slice(0, 4).map(entry => (
                  <li key={`${entry.week}|${entry.at || ""}`} className="rounded-2xl bg-[#f5f6f1] p-3">
                    <p className="text-xs font-extrabold">Semaine du {formatWeekLabel(entry.week)}</p>
                    <p className="mt-1 text-xs leading-5 text-[#617068]">{entry.slots.map(slot => getRecipe(slot.recipeId)?.title || slot.label).join(" Â· ")}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={exportHistory} disabled={!history.length} className="rounded-full border border-[#d8ddd3] bg-white px-4 py-2 text-xs font-bold disabled:opacity-40">Exporter lâhistorique (.json)</button>
              <button type="button" onClick={() => importRef.current && importRef.current.click()} className="rounded-full border border-[#d8ddd3] bg-white px-4 py-2 text-xs font-bold">Importer un historiqueâ¦</button>
              <input ref={importRef} type="file" accept="application/json,.json" className="hidden" aria-label="Importer un fichier dâhistorique JSON" onChange={importHistory} />
              <button type="button" onClick={clearLocalHistory} disabled={!history.length} className="rounded-full border border-[#e4c9bd] bg-white px-4 py-2 text-xs font-bold text-[#a55345] disabled:opacity-40">{confirmClearHistory ? "Confirmer lâeffacement ?" : "Effacer lâhistorique local"}</button>
            </div>
            {copyStatus && <p role="status" aria-live="polite" className="mt-3 text-xs font-semibold text-[#2f6652]">{copyStatus}</p>}
          </section>
          <section className="mt-8 rounded-3xl border border-[#d8ddd3] bg-white p-5 shadow-xl">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="font-extrabold">Passer au menu de la semaine</h2><p className="mt-1 text-sm text-[#617068]">{dinners} dÃ®ners + {lunches} dÃ©jeuners pour {defaultServings} parts. Tu pourras ajuster chaque repas.</p></div><button type="button" onClick={startMenu} className="rounded-full bg-[#2f6652] px-6 py-3 font-extrabold text-white">Assembler le menu â</button></div>
          </section>
        </main>
      )}

      {step === "menu" && (
        <main className="mx-auto max-w-6xl px-5 py-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-bold uppercase tracking-[0.18em] text-[#b45f36]">Ãtape 2 Â· Le menu</p><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Compose ta semaine.</h1></div><button type="button" onClick={fillAutomatic} className="rounded-full border border-[#d8ddd3] bg-white px-5 py-2.5 text-sm font-bold">ComplÃ©ter automatiquement</button></div>
          <section className="mt-6 grid gap-4 rounded-3xl border border-[#e1e5db] bg-white p-5 sm:grid-cols-3">
            <label className="text-sm font-bold">DÃ®ners<input type="number" inputMode="decimal" min="0" max="7" value={dinners} onChange={event => updateConfiguration(Math.max(0, Math.min(7, Number(event.target.value))), lunches, defaultServings)} className="mt-2 w-full rounded-2xl border border-[#d8ddd3] px-4 py-3 text-base" /></label>
            <label className="text-sm font-bold">DÃ©jeuners<input type="number" inputMode="decimal" min="0" max="4" value={lunches} onChange={event => updateConfiguration(dinners, Math.max(0, Math.min(4, Number(event.target.value))), defaultServings)} className="mt-2 w-full rounded-2xl border border-[#d8ddd3] px-4 py-3 text-base" /></label>
            <label className="text-sm font-bold">Parts par dÃ©faut<input type="number" inputMode="decimal" min="1" max="8" value={defaultServings} onChange={event => updateConfiguration(dinners, lunches, Math.max(1, Math.min(8, Number(event.target.value))))} className="mt-2 w-full rounded-2xl border border-[#d8ddd3] px-4 py-3 text-base" /></label>
          </section>
          <div className="mt-6 space-y-4">
            {slots.map(slot => {
              const recipe = getRecipe(slot.recipeId);
              return (
                <section key={slot.id} className="rounded-3xl border border-[#e1e5db] bg-white p-5 shadow-sm">
                  <div className="grid gap-4 lg:grid-cols-[150px_minmax(0,1fr)_110px] lg:items-start">
                    <div><p className="text-xs font-black uppercase tracking-wider text-[#b45f36]">{slot.type}</p><h2 className="mt-1 font-extrabold">{slot.label}</h2></div>
                    <label className="text-xs font-bold text-[#718074]">Recette<select value={slot.recipeId || ""} onChange={event => updateSlot(slot.id, { recipeId: event.target.value || null })} className="mt-2 w-full rounded-2xl border border-[#d8ddd3] bg-white px-4 py-3 text-sm font-semibold text-[#25332d]"><option value="">Choisir une recetteâ¦</option>{recipes.map(option => {
                      const usedElsewhere = slots.some(other => other.id !== slot.id && other.recipeId === option.id);
                      return <option key={option.id} value={option.id} disabled={usedElsewhere}>{option.title}{option.exception ? " Â· exception" : ""}{usedElsewhere ? " Â· dÃ©jÃ  prÃ©vu" : ""}</option>;
                    })}</select></label>
                    <label className="text-xs font-bold text-[#718074]">Parts<input type="number" inputMode="decimal" min="1" max="12" value={slot.servings} onChange={event => updateSlot(slot.id, { servings: Math.max(1, Math.min(12, Number(event.target.value))) })} className="mt-2 w-full rounded-2xl border border-[#d8ddd3] px-4 py-3 text-sm font-semibold text-[#25332d]" /></label>
                  </div>
                  {recipe && (
                    <div className="mt-4 rounded-2xl bg-[#f5f6f1] p-4">
                      <div className="flex flex-wrap items-center gap-2"><Pill tone={recipe.risk === "ÃlevÃ©" ? "orange" : "neutral"}>{recipe.risk}</Pill><Pill>{recipe.time}</Pill><Pill>{recipe.starch}</Pill></div>
                      <p className="mt-3 text-sm leading-6 text-[#617068]">{recipe.adaptation}</p>
                      <SourceLink url={recipe.url} label="VÃ©rifier la fiche source" />
                      {recipe.exception && <p className="mt-3 rounded-2xl bg-[#fff0e7] p-3 text-sm leading-6 text-[#8b5545]"><strong>Exception :</strong> {recipe.exception} Elle sera confirmÃ©e par le bouton global ci-dessous.</p>}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
          <section className="mt-6 rounded-3xl border border-[#e1e5db] bg-white p-5">
            <h2 className="font-extrabold">Ajouts facultatifs</h2>
            <p className="mt-1 text-sm text-[#617068]">Le kiwi part au MarchÃ© et la purÃ©e prÃªte Ã  lâemploi chez Picard.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">{extras.map(extra => {
              const selected = Boolean(selectedExtras[extra.id]);
              return <button type="button" aria-pressed={selected} key={extra.id} onClick={() => { setSelectedExtras(previous => ({ ...previous, [extra.id]: !selected })); setMenuValidated(false); }} className={`rounded-2xl border p-4 text-left text-sm font-semibold ${selected ? "border-[#9fc4ae] bg-[#e4f1e8] text-[#2f6652]" : "border-[#e1e5db] bg-[#f5f6f1] text-[#425348]"}`}>{selected ? "AjoutÃ©" : "Ajouter"} Â· {extra.name} Â· {extra.store}</button>;
            })}</div>
          </section>
          <section className="relative z-10 mt-8 rounded-3xl border border-[#d8ddd3] bg-white p-5 shadow-xl">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-extrabold">Validation du menu</h2>
                <p className="mt-1 text-sm leading-6 text-[#617068]">{readyCount}/{slots.length} repas prÃªts. Le clic complÃ¨te les {autoFillCount} repas vide{autoFillCount > 1 ? "s" : ""}, confirme les adaptations affichÃ©es{exceptionSlots.length > 0 ? " et les exceptions listÃ©es" : ""}, puis ouvre les courses.</p>
                {exceptionSlots.length > 0 && <p className="mt-2 text-xs leading-5 text-[#8b5545]">Exceptions : {exceptionSlots.map(slot => `${slot.label} Â· ${getRecipe(slot.recipeId).title}`).join(" | ")}</p>}
                {businessWarnings.length > 0 && <div role="status" className="mt-3 rounded-2xl bg-[#fff7ee] p-3 text-xs leading-5 text-[#8b5a3d]"><p className="font-extrabold">Ã noter avant validation :</p>{businessWarnings.map(warning => <p key={warning}>Â· {warning}</p>)}</div>}
                <label className="mt-3 flex items-center gap-2 text-xs font-bold text-[#425348]"><input type="checkbox" checked={rememberMenu} onChange={event => setRememberMenu(event.target.checked)} className="h-4 w-4 accent-[#2f6652]" /> MÃ©moriser ce menu dans lâhistorique local de ce navigateur (rien nâest envoyÃ© en ligne)</label>
              </div>
              <div className="flex w-full flex-col items-stretch sm:w-auto sm:items-end">
                <button type="button" onClick={validateMenu} className="shrink-0 rounded-full bg-[#2f6652] px-6 py-3 font-extrabold text-white shadow-lg">Valider et ouvrir les courses â</button>
                {menuError && <p role="alert" aria-live="assertive" className="mt-3 max-w-md rounded-2xl bg-[#fff0e7] p-3 text-sm font-semibold text-[#a55345]">{menuError}</p>}
              </div>
            </div>
          </section>
        </main>
      )}

      {step === "courses" && (
        <main className="mx-auto max-w-6xl px-5 py-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div><p className="text-sm font-bold uppercase tracking-[0.18em] text-[#b45f36]">Ãtape 3 Â· Les courses</p><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Ta liste, magasin par magasin.</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-[#617068]">Les quantitÃ©s sources sont mises Ã  lâÃ©chelle des parts. Les formats dâachat sont indicatifs. Renseigne les stocks rÃ©els, ajuste les magasins et complÃ¨te les quantitÃ©s signalÃ©es.</p></div><button type="button" onClick={() => { setStep("menu"); setMenuValidated(false); }} className="shrink-0 rounded-full border border-[#d8ddd3] bg-white px-5 py-2.5 text-sm font-bold">Modifier le menu</button></div>

          {missingRows.length > 0 && <section id="quantites-manquantes" tabIndex={-1} className="mt-6 rounded-3xl border border-[#e4c9bd] bg-[#fff7f3] p-5 outline-none"><h2 className="font-extrabold text-[#8b5545]">{missingRows.length} quantitÃ©{missingRows.length > 1 ? "s" : ""} Ã  confirmer</h2><p className="mt-1 text-sm text-[#8b6a5d]">Lâexport reste bloquÃ© tant que ces lignes ne sont pas renseignÃ©es. Les quantitÃ©s demandÃ©es sont les totaux pour le repas indiquÃ©.</p><div className="mt-4 space-y-3">{missingRows.map(row => <div key={row.rowKey} className="rounded-2xl bg-white p-4"><div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px] sm:items-center"><div><p className="text-sm font-extrabold">{row.ingredient.name}</p><p className="mt-1 text-xs text-[#7b867e]">{row.slotLabel} Â· {row.recipeTitle}</p><p className="mt-2 text-xs leading-5 text-[#8b6a5d]">{row.ingredient.note}</p></div><label className="text-xs font-bold">QuantitÃ© totale<div className="mt-1 flex items-center gap-2"><input type="number" inputMode="decimal" min="0" step="any" value={customQuantities[row.rowKey] || ""} onChange={event => setCustomQuantities(previous => ({ ...previous, [row.rowKey]: event.target.value }))} className="w-full rounded-xl border border-[#e4c9bd] px-3 py-2 text-sm" /><span className="text-sm font-semibold">{row.ingredient.unit}</span></div></label></div></div>)}</div></section>}

          <section className="mt-6 rounded-3xl border border-[#e1e5db] bg-white p-5">
            <h2 className="font-extrabold">Stocks et restes</h2>
            <p className="mt-1 text-sm leading-6 text-[#617068]">Renseigne uniquement ce qui est rÃ©ellement disponible. Le stock vide vaut 0. En copiant ou tÃ©lÃ©chargeant la liste, tu confirmes avoir vÃ©rifiÃ© les stocks, les restes et les articles rÃ©currents.</p>
          </section>

          <div className="mt-6 space-y-6">
            {STORES.map(store => {
              const storeLines = lines.filter(line => (storeOverrides[line.key] || line.defaultStore) === store);
              if (!storeLines.length) return null;
              return <section key={store} className="overflow-hidden rounded-3xl border border-[#e1e5db] bg-white shadow-sm"><div className="bg-[#25332d] px-5 py-4 text-white"><h2 className="text-lg font-black">{store}</h2><p className="text-xs text-white/60">{storeLines.length} ligne{storeLines.length > 1 ? "s" : ""}</p></div><div className="divide-y divide-[#edf0e8]">{storeLines.map(line => {
                const purchase = purchaseInfo(line, stocks, storeOverrides);
                return <div key={line.key} className="p-5"><div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_120px_150px_120px_150px] lg:items-center"><div><h3 className="font-extrabold">{line.name}</h3><p className="mt-1 text-xs leading-5 text-[#7b867e]">{line.recipes.join(" Â· ")}</p><p className="mt-1 text-xs font-semibold text-[#425348]">Besoin calculÃ© : {formatQuantity(line.total, line.unit)}{line.missing.length ? " + quantitÃ©s Ã  confirmer" : ""}</p></div><label className="text-xs font-bold text-[#718074]">Stock<input type="number" inputMode="decimal" min="0" step="any" value={stocks[line.key] || ""} placeholder="0" onChange={event => setStocks(previous => ({ ...previous, [line.key]: event.target.value }))} className="mt-1 w-full rounded-xl border border-[#d8ddd3] px-3 py-2 text-sm" /></label><label className="text-xs font-bold text-[#718074]">Magasin<select value={purchase.store} onChange={event => setStoreOverrides(previous => ({ ...previous, [line.key]: event.target.value }))} className="mt-1 w-full rounded-xl border border-[#d8ddd3] bg-white px-3 py-2 text-sm">{STORES.map(option => <option key={option}>{option}</option>)}</select></label><label className="text-xs font-bold text-[#718074]">Prix format (â¬)<input type="number" inputMode="decimal" min="0" step="0.01" value={prices[line.key] || ""} placeholder="Facultatif" onChange={event => setPrices(previous => ({ ...previous, [line.key]: event.target.value }))} className="mt-1 w-full rounded-xl border border-[#d8ddd3] px-3 py-2 text-sm" /></label><div className="rounded-2xl bg-[#eef1e9] p-3 text-center"><p className="text-[11px] font-bold uppercase tracking-wider text-[#718074]">Ã acheter</p><p className="mt-1 text-sm font-black text-[#2f6652]">{purchase.label}</p></div></div></div>;
              })}</div></section>;
            })}
          </div>

          <section className="mt-6 rounded-3xl border border-[#e1e5db] bg-white p-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="font-extrabold">Budget indicatif</h2><p className="mt-1 text-sm text-[#617068]">{completeBudget ? "CalculÃ© uniquement avec les prix que tu as saisis." : "Renseigne le prix de chaque format pour obtenir le budget. Aucun prix nâest inventÃ©."}</p></div>{completeBudget && <p className="text-2xl font-black text-[#2f6652]">{lines.filter(line => purchaseInfo(line, stocks, storeOverrides).needed > 0).reduce((sum, line) => sum + Number(prices[line.key] || 0), 0).toFixed(2).replace(".", ",")} â¬</p>}</div></section>

          <section className="mt-6 rounded-3xl border border-[#e1e5db] bg-white p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div><h2 className="font-extrabold">AperÃ§u au format Google Keep</h2><p className="mt-1 text-sm text-[#617068]">Sections en majuscules, une ligne par article, sans puces ni alertes alimentaires.</p></div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${canExport ? "bg-[#e4f1e8] text-[#2f6652]" : "bg-[#fff0e7] text-[#a55345]"}`}>{canExport ? "PrÃªte Ã  exporter" : missingRows.length > 0 ? `${missingRows.length} quantitÃ©${missingRows.length > 1 ? "s" : ""} manquante${missingRows.length > 1 ? "s" : ""}` : "Menu Ã  valider"}</span>
            </div>
            <textarea readOnly value={keepText} className="mt-4 min-h-[320px] w-full rounded-2xl border border-[#d8ddd3] bg-[#f8f9f5] p-4 font-mono text-sm leading-6 text-[#425348]" />
            {!canExport && <p role="alert" className="mt-3 text-sm font-semibold text-[#a55345]">{exportBlockReason() || "Retour au menu pour le valider."}</p>}
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={copyKeep} aria-disabled={!canExport} className={`rounded-full bg-[#2f6652] px-6 py-3 font-extrabold text-white ${canExport ? "shadow-lg" : "opacity-60"}`}>Stocks vÃ©rifiÃ©s Â· Copier la liste</button>
              <button type="button" onClick={downloadKeep} aria-disabled={!canExport} className={`rounded-full border border-[#d8ddd3] bg-white px-6 py-3 font-extrabold ${canExport ? "" : "opacity-60"}`}>Stocks vÃ©rifiÃ©s Â· TÃ©lÃ©charger .txt</button>
            </div>
            <p role="status" aria-live="polite" className={`mt-3 text-sm font-semibold ${canExport ? "text-[#2f6652]" : "text-[#a55345]"}`}>{copyStatus}</p>
            <p className="mt-3 text-xs leading-5 text-[#7b867e]">Aucun envoi automatique Ã  Google Keep, Drive ou Sheets. Tu colles le texte dans Keep aprÃ¨s lâavoir vÃ©rifiÃ©.</p>
          </section>
        </main>
      )}
      </div>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  componentDidCatch(error) {
    this.setState({ hasError: true, message: error && error.message ? String(error.message) : "Erreur inconnue" });
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f7f5ef] p-6 text-center text-[#25332d]" style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#b45f36]">Nestor a rencontrÃ© une erreur</p>
          <h1 className="text-2xl font-black tracking-tight">Cet Ã©cran a plantÃ©. Aucune donnÃ©e nâa Ã©tÃ© envoyÃ©e.</h1>
          <p className="max-w-md text-sm leading-6 text-[#617068]">{this.state.message}</p>
          <button type="button" onClick={() => this.setState({ hasError: false, message: "" })} className="rounded-full bg-[#2f6652] px-6 py-3 font-extrabold text-white shadow-lg">Recharger lâapplication</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function NestorApp() {
  return <ErrorBoundary><AppContent /></ErrorBoundary>;
}
