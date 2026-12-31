---
name: "nestor-swipe-menus"
title: "Nestor : le swipe des menus"
type: "react"
---

import React, { useEffect, useRef, useState } from "react";
import { motion, useAnimation, useMotionValue, useTransform } from "framer-motion";

const recipes = [
  {
    id: "one-pot-poulet-orzo",
    title: "One pot crémeux au poulet & orzo",
    image: "https://static.jow.fr/1024x1024/recipes/WAEv3Zg6MaIWZw.jpg",
    url: "https://jow.fr/recipes/one-pot-cremeux-au-poulet-et-orzo-98h7lm8p5kbvmb4n0y1f",
    source: "Jow",
    time: "19 min",
    servings: "1 part · base Jow",
    rating: "4,5/5",
    reviews: "331 notes",
    tags: ["one-pot", "rapide", "à adapter"],
    ingredients: ["Orzo", "Poulet", "Épinards", "Tomates séchées", "Crème fraîche", "Ail", "Bouillon"],
    adaptation: "Retirer l’ail, vérifier le bouillon et remplacer la crème par une alternative validée."
  },
  {
    id: "one-pot-feta-brocoli",
    title: "One pot pâtes, feta & brocolis",
    image: "https://static.jow.fr/1024x1024/recipes/AHu0Mlk6hu8g1A.jpg",
    url: "https://jow.fr/recipes/one-pot-pates-feta-et-brocolis-8t3odbbv2fc30y0l07zk",
    source: "Jow",
    time: "35 min",
    servings: "1 part · base Jow",
    rating: "4,6/5",
    reviews: "292 notes",
    tags: ["one-pot", "four", "> 30 min"],
    ingredients: ["Penne", "Feta", "Brocoli", "Oignon rouge", "Lardons", "Crème liquide"],
    adaptation: "Retirer l’oignon et les lardons ; feta et crème à valider. Les 35 min demandent une exception explicite."
  },
  {
    id: "one-pot-rigatoni",
    title: "One pot de rigatoni à l’arrabbiata",
    image: "https://static.jow.fr/1024x1024/recipes/34rOJDgBv4gcvQ.jpg",
    url: "https://jow.fr/recipes/one-pot-de-rigatoni-a-l-arrabbiata-8xtd9k6sb1mo03ey1615",
    source: "Jow",
    time: "19 min",
    servings: "1 part · base Jow",
    rating: "4,4/5",
    reviews: "273 notes",
    tags: ["one-pot", "relevé", "à adapter"],
    ingredients: ["Rigatoni", "Sauce arrabbiata", "Petits pois", "Échalote", "Crème fraîche", "Parmesan"],
    adaptation: "Retirer l’échalote, vérifier la sauce arrabbiata et adapter la crème et le parmesan."
  },
  {
    id: "galette-complete",
    title: "Galette complète",
    image: "https://static.jow.fr/1024x1024/recipes/W40exe5YldaZmA.jpg",
    url: "https://jow.fr/recipes/galette-complete-81pfd91j1lkg00ws06qy",
    source: "Jow",
    time: "8 min",
    servings: "1 part · base Jow",
    rating: "4,8/5",
    reviews: "4 495 notes",
    tags: ["galette", "dépannage", "signature"],
    ingredients: ["Galette bretonne", "Œuf", "Jambon blanc", "Fromage râpé", "Beurre"],
    adaptation: "Plat de dépannage à valider : œuf, fromage, beurre et composition de la galette à vérifier."
  },
  {
    id: "galette-poulet",
    title: "Galette complète au blanc de poulet",
    image: "https://static.jow.fr/1024x1024/recipes/dCzW0PjSdbtN9w.jpg",
    url: "https://jow.fr/recipes/galette-complete-au-blanc-de-poulet-8xqlk0fz7pg003h608na",
    source: "Jow",
    time: "8 min",
    servings: "1 part · base Jow",
    rating: "4,8/5",
    reviews: "642 notes",
    tags: ["galette", "dépannage", "rapide"],
    ingredients: ["Galette bretonne", "Blanc de poulet", "Œuf", "Fromage râpé", "Beurre"],
    adaptation: "Variante de dépannage à valider : œuf, fromage, beurre et galette de sarrasin à vérifier."
  },
  {
    id: "galette-chevre-epinards",
    title: "Galette chèvre, épinards & œuf",
    image: "https://static.jow.fr/1024x1024/recipes/w00pPpf5J335vg.jpg",
    url: "https://jow.fr/recipes/galette-chevre-epinards-et-oeuf-9d3ngcv4mf6f6e7m14h2",
    source: "Jow",
    time: "19 min",
    servings: "1 part · base Jow",
    rating: "4,7/5",
    reviews: "17 notes",
    tags: ["galette", "signature", "à adapter"],
    ingredients: ["Galette bretonne", "Chèvre", "Épinards", "Œuf", "Échalote", "Ail", "Crème fraîche"],
    adaptation: "Retirer l’ail et l’échalote ; tester la crème de soja et valider le chèvre et l’œuf."
  },
  {
    id: "lasagnes-epinards-chevre",
    title: "Lasagnes aux épinards & au chèvre frais",
    image: "https://jevaisvouscuisiner.com/wp-content/uploads/2026/09/lasagnes-epinards-bechamel.jpg",
    url: "https://jevaisvouscuisiner.com/lasagnes-epinards-et-chevre-frais/04/2015/",
    source: "Je vais vous cuisiner",
    time: "70 min",
    servings: "6 à 8 parts",
    rating: "Note non indiquée",
    reviews: "Recette de blog",
    tags: ["signature", "lasagnes", "à adapter"],
    ingredients: ["Lasagnes", "Épinards", "Chèvre frais", "Béchamel", "Crème fraîche", "Gruyère"],
    adaptation: "Plat signature à retravailler : béchamel, crème et gruyère à adapter, portions à réduire et blé à surveiller."
  },
  {
    id: "quiche-chevre-epinards",
    title: "Quiche chèvre & épinards",
    image: "https://static.jow.fr/1024x1024/recipes/WgXg1IF7xibdPw.jpg",
    url: "https://jow.fr/recipes/quiche-chevre-epinards-89nzh3fuhktx84vm06ld",
    source: "Jow",
    time: "66 min",
    servings: "1 quiche · base Jow",
    rating: "4,6/5",
    reviews: "2 047 notes",
    tags: ["quiche", "signature", "exception"],
    ingredients: ["Pâte brisée", "Œufs", "Crème fraîche", "Chèvre", "Épinards"],
    adaptation: "Tester la crème de soja ; chèvre et pâte brisée à valider. Les 66 min demandent une exception."
  },
  {
    id: "curry-courgettes-riz",
    title: "Curry de courgettes & riz",
    image: "https://static.jow.fr/1024x1024/recipes/gYxrOwNXH1IiKw.jpg",
    url: "https://jow.fr/recipes/curry-de-courgettes-et-riz-901oeplgfupc02s40wii",
    source: "Jow",
    time: "19 min",
    servings: "1 part · base Jow",
    rating: "4,5/5",
    reviews: "1 379 notes",
    tags: ["base validée", "curry", "riz limité"],
    ingredients: ["Courgette", "Riz", "Curry", "Lait de coco", "Cacahuète", "Menthe"],
    adaptation: "Version Nestor validée : ajouter du tofu ferme et passer à 4 parts ; garder un seul repas avec riz."
  },
  {
    id: "crevettes-courgettes",
    title: "Riz cantonais, crevettes & courgettes",
    image: "https://static.jow.fr/1024x1024/recipes/O2YXVaRzoJVZuw.jpg",
    url: "https://jow.fr/recipes/riz-cantonais-crevettes-et-courgettes-8ztl7xvuffdc02y7116k",
    source: "Jow",
    time: "15 min",
    servings: "1 part · base Jow",
    rating: "4,5/5",
    reviews: "484 notes",
    tags: ["base validée", "crevettes", "quinoa"],
    ingredients: ["Riz cantonais", "Crevettes", "Courgette", "Sauce soja sucrée", "Sésame"],
    adaptation: "Version Nestor validée : remplacer le riz cantonais par du quinoa et vérifier la sauce soja."
  },
  {
    id: "cabillaud-moutarde",
    title: "Cabillaud, écrasé & sauce moutarde",
    image: "https://static.jow.fr/1024x1024/recipes/sfZR9MyBF06iPA.jpg",
    url: "https://jow.fr/recipes/ecrase-de-pommes-de-terre-et-cabillaud-sauce-moutarde-8q6kifzlc0wi9yb103q1",
    source: "Jow",
    time: "27 min",
    servings: "1 part · base Jow",
    rating: "4,6/5",
    reviews: "239 notes",
    tags: ["poisson", "sauce", "à adapter"],
    ingredients: ["Pommes de terre", "Cabillaud", "Vin blanc", "Crème liquide", "Moutarde", "Persil"],
    adaptation: "Remplacer le vin et la crème par une sauce citron-moutarde validée ; la purée Picard reste une option."
  },
  {
    id: "poulet-legumes-verts",
    title: "Poulet & poêlée de légumes verts",
    image: "https://static.jow.fr/1024x1024/recipes/eYprBR1JrRtUsw.jpg",
    url: "https://jow.fr/recipes/poulet-et-poelee-de-legumes-verts-8nplly4cg5xf70hj0hr6",
    source: "Jow",
    time: "17 min",
    servings: "1 part · base Jow",
    rating: "4,4/5",
    reviews: "259 notes",
    tags: ["poulet", "légumes", "rapide"],
    ingredients: ["Poulet", "Courgette", "Petits pois", "Artichauts marinés", "Basilic"],
    adaptation: "Ajouter une sauce simple maison, vérifier les artichauts marinés et choisir le féculent pour varier."
  }
];

function Pill({ children, dark = false }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${dark ? "bg-white/15 text-white backdrop-blur-md" : "bg-[#edf0e8] text-[#425348]"}`}>
      {children}
    </span>
  );
}

function SourceLink({ url, label, className = "" }) {
  const [showFallback, setShowFallback] = useState(false);
  const [copied, setCopied] = useState(false);

  function openSource() {
    setCopied(false);
    try {
      const opened = window.open(url, "_blank");
      if (opened) {
        opened.opener = null;
        return;
      }
    } catch (error) {
      // Le repli ci-dessous reste disponible si le sandbox bloque le nouvel onglet.
    }
    setShowFallback(true);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      return;
    } catch (error) {
      // Repli pour les navigateurs qui refusent l’API Clipboard dans le canvas.
    }
    const textarea = document.createElement("textarea");
    textarea.value = url;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    let success = false;
    try {
      success = document.execCommand("copy");
    } catch (error) {
      success = false;
    }
    textarea.remove();
    setCopied(Boolean(success));
  }

  return (
    <div className="inline-flex max-w-full flex-col items-start">
      <button type="button" onPointerDown={event => event.stopPropagation()} onClick={openSource} className={className}>{label}</button>
      {showFallback && (
        <div className="mt-3 w-80 max-w-full rounded-2xl border border-[#e4c9bd] bg-[#fff7f3] p-4 text-left shadow-lg">
          <p className="text-xs font-bold leading-5 text-[#8b5545]">Le nouvel onglet est bloqué par l’app. Copie le lien puis colle-le dans ton navigateur :</p>
          <input readOnly value={url} onFocus={event => event.target.select()} className="mt-3 w-full rounded-xl border border-[#e4c9bd] bg-white px-3 py-2 text-xs text-[#5f4a42]" aria-label="URL de la recette source" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" onClick={copyLink} className="rounded-full bg-[#2f6652] px-4 py-2 text-xs font-bold text-white">Copier le lien</button>
            <a href={url} target="_blank" rel="noreferrer" className="text-xs font-bold text-[#b45f36] underline underline-offset-4">Réessayer</a>
          </div>
          <p className="mt-2 text-xs text-[#8b6a5d]">{copied ? "Lien copié." : "Tu peux aussi sélectionner le lien ci-dessus manuellement."}</p>
        </div>
      )}
    </div>
  );
}

function RecipeImage({ recipe, alt, className = "" }) {
  const [src, setSrc] = useState(recipe.image);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    setSrc(recipe.image);
    setStatus("loading");

    async function embedPhoto() {
      try {
        const response = await fetch(recipe.image, {
          mode: "cors",
          credentials: "omit",
        });
        if (!response.ok) throw new Error(`Photo HTTP ${response.status}`);
        const blob = await response.blob();
        if (!blob.type.startsWith("image/")) throw new Error("La réponse n’est pas une image");
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
        if (!active) return;
        setSrc(dataUrl);
        setStatus("embedded");
      } catch (error) {
        if (active) setStatus("direct");
      }
    }

    embedPhoto();
    return () => {
      active = false;
    };
  }, [recipe.image]);

  if (status === "loading") {
    return (
      <div className={`${className} flex items-center justify-center bg-[#e8e1d8] p-4 text-center text-xs font-semibold text-[#6f6258]`}>
        Incorporation de la vraie photo…
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className={`${className} flex items-center justify-center bg-[#e8e1d8] p-4 text-center text-xs font-semibold leading-5 text-[#6f6258]`}>
        Photo distante bloquée par la preview. La fiche source reste disponible.
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || recipe.title}
      draggable="false"
      onError={() => {
        if (status === "embedded") {
          setSrc(recipe.image);
          setStatus("direct");
        } else {
          setStatus("failed");
        }
      }}
      className={className}
    />
  );
}

function ReviewCard({ recipe, decision, onChange }) {
  return (
    <article className="overflow-hidden rounded-3xl border border-[#e5e7df] bg-white shadow-sm">
      <div className="relative h-44 overflow-hidden">
        <RecipeImage recipe={recipe} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
          <h3 className="text-lg font-bold leading-tight">{recipe.title}</h3>
          <span className="shrink-0 rounded-full bg-white/20 px-3 py-1 text-xs backdrop-blur-md">{recipe.time}</span>
        </div>
      </div>
      <div className="p-5">
        <div className="flex flex-wrap gap-2">{recipe.tags.map(tag => <Pill key={tag}>{tag}</Pill>)}</div>
        <p className="mt-4 text-sm leading-6 text-[#617068]">{recipe.adaptation}</p>
        <div className="mt-5 flex items-center justify-between gap-3">
          <SourceLink url={recipe.url} label="Voir la source" className="text-sm font-semibold text-[#b45f36] underline decoration-[#d9a58d] underline-offset-4" />
          <button onClick={() => onChange(recipe.id, decision === "keep" ? "skip" : "keep")} className="rounded-full border border-[#d8ddd3] px-4 py-2 text-xs font-bold text-[#425348] transition hover:bg-[#f2f4ee]">
            {decision === "keep" ? "Écarter" : "Retener"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function App() {
  const [index, setIndex] = useState(0);
  const [decisions, setDecisions] = useState({});
  const [finished, setFinished] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const [reviewTab, setReviewTab] = useState("keep");
  const locked = useRef(false);
  const controls = useAnimation();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 300], [-14, 14]);
  const keepOpacity = useTransform(x, [25, 140], [0, 1]);
  const skipOpacity = useTransform(x, [-140, -25], [1, 0]);
  const current = recipes[index] || recipes[recipes.length - 1];
  const kept = recipes.filter(recipe => decisions[recipe.id] === "keep");
  const skipped = recipes.filter(recipe => decisions[recipe.id] === "skip");

  useEffect(() => {
    controls.start({ opacity: 1, scale: 1, x: 0, transition: { duration: 0.2 } });
  }, [current.id]);

  useEffect(() => {
    const onKeyDown = event => {
      if (finished) return;
      if (event.key === "ArrowRight") swipe("right");
      if (event.key === "ArrowLeft") swipe("left");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, finished, leaving]);

  async function swipe(direction) {
    if (locked.current || finished) return;
    locked.current = true;
    setLeaving(direction);
    try {
      await controls.start({
        x: direction === "right" ? 560 : -560,
        opacity: 0,
        scale: 0.96,
        transition: { duration: 0.22, ease: "easeIn" }
      });
      const id = current.id;
      setDecisions(previous => ({ ...previous, [id]: direction === "right" ? "keep" : "skip" }));
      if (index === recipes.length - 1) setFinished(true);
      else setIndex(value => value + 1);
      x.set(0);
      controls.set({ x: 0, opacity: 1, scale: 1 });
    } finally {
      setLeaving(null);
      locked.current = false;
    }
  }

  function reset() {
    setIndex(0);
    setDecisions({});
    setFinished(false);
    setReviewTab("keep");
    setLeaving(null);
    x.set(0);
    controls.set({ x: 0, opacity: 1, scale: 1 });
  }

  function changeDecision(id, decision) {
    setDecisions(previous => ({ ...previous, [id]: decision }));
  }

  if (finished) {
    const visibleRecipes = reviewTab === "keep" ? kept : skipped;
    return (
      <div className="min-h-screen bg-[#f7f5ef] px-5 py-6 text-[#25332d]" style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
        <div className="mx-auto max-w-6xl">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#d97745] text-xl font-black text-white">n</div>
              <div><p className="font-extrabold tracking-tight">nestor</p><p className="text-xs text-[#7b867e]">Le swipe des menus</p></div>
            </div>
            <button onClick={reset} className="rounded-full border border-[#d8ddd3] bg-white px-4 py-2 text-sm font-bold transition hover:bg-[#eef1e9]">Recommencer</button>
          </header>

          <main className="mt-8">
            <section className="rounded-[2rem] bg-[#25332d] p-7 text-white shadow-xl sm:p-10">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#d9b49d]">Shortlist terminée</p>
              <h1 className="mt-3 max-w-2xl text-3xl font-black tracking-tight sm:text-5xl">{kept.length} idée{kept.length > 1 ? "s" : ""} à faire mûrir.</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-white/70 sm:text-base">Tu as écarté {skipped.length} recette{skipped.length > 1 ? "s" : ""}. Rien n’a été envoyé dans Drive, dans le Sheet ou dans Keep.</p>
            </section>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <div className="flex rounded-full bg-[#e9ede4] p-1">
                <button onClick={() => setReviewTab("keep")} className={`rounded-full px-5 py-2 text-sm font-bold transition ${reviewTab === "keep" ? "bg-white shadow-sm" : "text-[#718074]"}`}>Retenues · {kept.length}</button>
                <button onClick={() => setReviewTab("skip")} className={`rounded-full px-5 py-2 text-sm font-bold transition ${reviewTab === "skip" ? "bg-white shadow-sm" : "text-[#718074]"}`}>Écartées · {skipped.length}</button>
              </div>
              <p className="text-xs text-[#7b867e]">Tu peux encore changer une décision.</p>
            </div>

            {visibleRecipes.length > 0 ? (
              <section className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {visibleRecipes.map(recipe => <ReviewCard key={recipe.id} recipe={recipe} decision={decisions[recipe.id]} onChange={changeDecision} />)}
              </section>
            ) : (
              <div className="mt-6 rounded-3xl border border-dashed border-[#cfd6c9] bg-white/60 p-10 text-center text-[#718074]">Aucune recette dans cette vue pour le moment.</div>
            )}

            <section className="mt-8 rounded-3xl border border-[#e1e5db] bg-[#eef1e9] p-6">
              <h2 className="font-extrabold">Et ensuite ?</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-[#5f6f64]">Nestor assemble la shortlist en 5 dîners + 2 déjeuners pour 2, en vérifiant les féculents, les temps et les adaptations. Tu valides le menu complet avant toute historisation ou liste de courses. Les fiches retenues pourront alors être conservées dans Knowledge Nestor.</p>
            </section>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f5ef] text-[#25332d]" style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#d97745] text-xl font-black text-white shadow-lg shadow-orange-200">n</div>
          <div><p className="font-extrabold tracking-tight">nestor</p><p className="text-xs text-[#7b867e]">Le swipe des menus</p></div>
        </div>
        <div className="hidden text-right text-xs leading-5 text-[#7b867e] sm:block">Prototype local<br />Aucun envoi Drive · Sheets · Keep</div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#b45f36]">À toi de choisir</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Qu’est-ce qui donne envie ?</h1>
          </div>
          <div className="text-sm font-semibold text-[#718074]">Carte {index + 1} sur {recipes.length}</div>
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#e3e7de]">
          <div className="h-full rounded-full bg-[#d97745] transition-all duration-300" style={{ width: `${((index + 1) / recipes.length) * 100}%` }} />
        </div>

        <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section>
            <div className="relative mx-auto w-full max-w-[430px]">
              <motion.div
                key={current.id}
                drag={leaving ? false : "x"}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.75}
                dragSnapToOrigin
                onDragEnd={(_, info) => {
                  if (info.offset.x > 110) swipe("right");
                  else if (info.offset.x < -110) swipe("left");
                }}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={controls}
                style={{ x, rotate }}
                className="relative h-[620px] cursor-grab overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-2xl shadow-[#d8d4c8] active:cursor-grabbing"
              >
                <div className="relative h-[57%] overflow-hidden bg-[#dfe5d8]">
                  <RecipeImage recipe={current} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-black/25" />
                  <div className="absolute left-5 right-5 top-5 flex flex-wrap gap-2">
                    {current.tags.map(tag => <Pill key={tag} dark>{tag}</Pill>)}
                  </div>
                  <motion.div style={{ opacity: keepOpacity }} className="pointer-events-none absolute left-6 top-20 rounded-2xl border-4 border-[#b8f5d0] px-4 py-2 text-2xl font-black uppercase tracking-widest text-[#b8f5d0] -rotate-12">Retenir</motion.div>
                  <motion.div style={{ opacity: skipOpacity }} className="pointer-events-none absolute right-6 top-20 rounded-2xl border-4 border-[#ffd0c7] px-4 py-2 text-2xl font-black uppercase tracking-widest text-[#ffd0c7] rotate-12">Écarter</motion.div>
                  <div className="absolute bottom-5 left-5 right-5 text-white">
                    <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-white/70">{current.source}</p>
                    <h2 className="text-3xl font-black leading-tight tracking-tight">{current.title}</h2>
                  </div>
                </div>
                <div className="flex h-[43%] flex-col p-5">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-[#f5f6f1] p-3"><p className="text-lg font-extrabold">{current.time}</p><p className="mt-1 text-[11px] text-[#7b867e]">Temps total</p></div>
                    <div className="rounded-2xl bg-[#f5f6f1] p-3"><p className="text-sm font-extrabold leading-5">{current.servings}</p><p className="mt-1 text-[11px] text-[#7b867e]">Portions</p></div>
                    <div className="rounded-2xl bg-[#f5f6f1] p-3"><p className="text-lg font-extrabold">{current.rating}</p><p className="mt-1 text-[11px] text-[#7b867e]">{current.reviews}</p></div>
                  </div>
                  <p className="mt-4 line-clamp-2 text-sm leading-6 text-[#617068]">{current.ingredients.join(" · ")}</p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                    <SourceLink url={current.url} label="Voir la recette source" className="text-sm font-bold text-[#b45f36] underline decoration-[#d9a58d] underline-offset-4" />
                    <span className="text-xs text-[#9aa39b]">Glisser ↔</span>
                  </div>
                </div>
              </motion.div>

              <div className="mt-6 flex items-center justify-center gap-4">
                <button onClick={() => swipe("left")} disabled={Boolean(leaving)} className="flex h-14 items-center gap-2 rounded-full border border-[#e4c9bd] bg-white px-6 font-extrabold text-[#a55345] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#fff7f3] disabled:opacity-50" aria-label="Écarter cette recette">← Écarter</button>
                <button onClick={() => swipe("right")} disabled={Boolean(leaving)} className="flex h-14 items-center gap-2 rounded-full bg-[#2f6652] px-7 font-extrabold text-white shadow-lg shadow-green-200 transition hover:-translate-y-0.5 hover:bg-[#285944] disabled:opacity-50" aria-label="Retenir cette recette">Retenir →</button>
              </div>
              <p className="mt-4 text-center text-xs text-[#8a948c]">Astuce : les flèches ← et → du clavier fonctionnent aussi.</p>
            </div>
          </section>

          <aside className="space-y-5">
            <section className="rounded-[1.75rem] border border-[#e5e7df] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-black uppercase tracking-[0.16em] text-[#b45f36]">Fiche express</p>
                <Pill>{current.source}</Pill>
              </div>
              <h2 className="mt-4 text-xl font-extrabold leading-tight">{current.title}</h2>
              <div className="mt-5">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#7b867e]">Ingrédients de la source</h3>
                <div className="mt-3 flex flex-wrap gap-2">{current.ingredients.map(ingredient => <Pill key={ingredient}>{ingredient}</Pill>)}</div>
              </div>
              <div className="mt-5 rounded-2xl bg-[#fff5ee] p-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#b45f36]">Adaptation à valider</h3>
                <p className="mt-2 text-sm leading-6 text-[#725c50]">{current.adaptation}</p>
              </div>
              <SourceLink url={current.url} label="Ouvrir la fiche complète ↗" className="mt-5 inline-flex text-sm font-bold text-[#2f6652] underline decoration-[#a8c5b8] underline-offset-4" />
            </section>

            <section className="rounded-[1.75rem] bg-[#25332d] p-6 text-white">
              <h2 className="font-extrabold">Le geste Nestor</h2>
              <div className="mt-4 space-y-3 text-sm leading-6 text-white/70">
                <p><span className="mr-2 font-bold text-[#d9b49d]">→</span>À droite : je retiens l’idée.</p>
                <p><span className="mr-2 font-bold text-[#d9b49d]">←</span>À gauche : je l’écarte.</p>
                <p><span className="mr-2 font-bold text-[#d9b49d]">✓</span>Je relis la shortlist à la fin.</p>
              </div>
              <div className="mt-5 border-t border-white/10 pt-4 text-xs leading-5 text-white/50">Les plats signatures ne sont pas réputés compatibles par défaut. Chaque adaptation reste à valider avant le menu final.</div>
            </section>

            <section className="flex items-center justify-between rounded-2xl border border-[#e5e7df] bg-white/70 px-5 py-4">
              <div><p className="text-xs text-[#7b867e]">Déjà retenues</p><p className="text-2xl font-black">{kept.length}</p></div>
              <div className="flex -space-x-2">{kept.slice(-4).map(recipe => <RecipeImage key={recipe.id} recipe={recipe} alt="" className="h-10 w-10 rounded-full border-2 border-white object-cover" />)}</div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
