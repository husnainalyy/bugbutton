/**
 * Recipe box, the example app of the demo on the landing page. The film shows the same one. It is a
 * plain page with our script on it, the way an owner would add it. Its server is pretended in here:
 * saving fails until the page is opened with ?fixed. The error, the request and the report are real.
 */
const REASON = "Could not find the 'servings' column of 'recipes' in the schema cache";

const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Recipe box</title>
<style>
*{box-sizing:border-box}html{height:100%;background:#fff}
body{margin:0;min-height:100%;background:#fff;color:#121212;font:400 16px/1.35 "DM Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
header{display:flex;align-items:center;justify-content:space-between;height:60px;padding:0 24px;background:#ff4a26;color:#fff;font-size:22px;font-weight:800;letter-spacing:-.04em}
header i{width:28px;height:28px;border-radius:50%;background:#ffd60a}
main{display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:28px;padding:26px 24px 90px}
h1{margin:0 0 4px;font-size:36px;line-height:1;font-weight:800;letter-spacing:-.05em}
label{display:block;margin:15px 0 6px;font-size:14px;font-weight:600}
input,textarea{display:block;width:100%;height:46px;padding:0 14px;border:2px solid #121212;border-radius:9px;background:#fff;color:inherit;font:inherit}
textarea{height:74px;padding:11px 14px;resize:none}
input:focus,textarea:focus{outline:3px solid #ffd60a;outline-offset:0}
button{display:inline-flex;align-items:center;justify-content:center;min-width:148px;height:50px;margin-top:20px;padding:0 24px;border:0;border-radius:10px;background:#ff4a26;color:#fff;font-family:inherit;font-size:18px;line-height:1;font-weight:700;letter-spacing:-.02em;cursor:pointer}
button:hover{background:#e83a17}button:focus-visible{outline:3px solid #121212;outline-offset:3px}
button[data-saved]{background:#0c6b48}
svg{display:block;width:100%;max-width:270px;margin:14px auto 0}
@media (max-width:560px){main{display:block;padding:20px 20px 90px}svg{display:none}header{height:52px;padding:0 20px}h1{font-size:30px}.wide{display:none}label{margin-top:11px}button{width:100%;margin-top:18px}}
@media (max-height:500px){.wide{display:none}}
@media (max-height:400px){h1{display:none}header{height:44px}main{padding-top:6px}.pair{display:grid;grid-template-columns:2fr 1fr;gap:12px}svg{max-width:190px;margin-top:8px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style></head>
<body>
<header>Recipe box<i></i></header>
<main>
<form novalidate>
<h1>New recipe</h1>
<div class="pair"><div><label for="title">Title</label><input id="title" value="Tomato soup" autocomplete="off"></div>
<div><label for="servings">Servings</label><input id="servings" value="4" inputmode="numeric" autocomplete="off"></div></div>
<div class="wide"><label for="ingredients">Ingredients</label><textarea id="ingredients">Tomatoes, onion, basil, salt</textarea></div>
<button id="save">Save recipe</button>
</form>
<svg viewBox="0 0 304 304" aria-hidden="true"><circle cx="152" cy="152" r="152" fill="#ffd60a"/><circle cx="152" cy="152" r="124" fill="#fff"/><circle cx="152" cy="152" r="104" fill="#ff4a26"/><path d="M84 176a72 72 0 0 1 112-82" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/><g fill="#0c6b48"><path d="M152 164c-10-34 6-62 44-68 8 38-10 64-44 68z"/><path d="M152 164c34-10 62 6 68 44-38 8-64-10-68-44z"/><path d="M152 164c10 34-6 52-32 58-12-30 4-52 32-58z"/></g></svg>
</main>
<script>
// Save can be pressed before the rest has loaded. Then the press waits, and the form never leaves the page.
let early = false;
let onSave = () => { early = true; };
document.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  onSave();
});
const fixed = location.search === "?fixed";
history.replaceState(null, "", "/recipes/new");
const network = window.fetch;
window.fetch = (url, init) => url !== "/api/recipes" ? network(url, init) : new Promise((done) => setTimeout(() => done(fixed
  ? Response.json({ saved: true }, { status: 201 })
  : Response.json({ error: ${JSON.stringify(REASON)} }, { status: 500 })), 450));
</script>
<script src="/widget.js" data-demo="Save does nothing"></script>
<script>
const save = document.getElementById("save");
async function saveRecipe() {
  save.textContent = "Saving";
  const answer = await fetch("/api/recipes", { method: "POST" });
  save.textContent = "Save recipe";
  const { error } = await answer.json();
  if (!error) {
    save.textContent = "Recipe saved";
    save.setAttribute("data-saved", "");
    return parent.postMessage({ type: "bugbutton:demo", what: "saved" }, location.origin);
  }
  // The bug: the app writes the reason where no visitor looks, and shows nothing.
  console.error("Failed to save recipe: " + error);
  setTimeout(() => dispatchEvent(new Event("bugbutton:look")), 60);
}
onSave = () => { if (save.textContent !== "Saving") saveRecipe(); };
if (early) save.click();
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") parent.postMessage({ type: "bugbutton:demo", what: "leave" }, location.origin);
});
</script>
</body></html>`;

export const dynamic = "force-static";

export function GET() {
  return new Response(PAGE, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
