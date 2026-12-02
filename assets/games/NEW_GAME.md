# Start a new game

Instructions for an AI starting a new browser game in this folder. The person only fills in **The idea** below; everything else here is how games are built, tested, documented and published on this site. Read the whole file before writing code.

## The idea

<!-- Write your game idea here: what the player does, the goal, the feel, anything you already know you want.
     One sentence is enough; more detail gives a closer result. -->

- **Idea:**
- **Name (optional):**
- **Must have (optional):**
- **Must not have (optional):**

If the idea is missing or too vague to start, ask the person for it before doing anything else. Otherwise, make sensible choices for everything not stated, list them briefly in your first reply, and build.

## Where things go

This repository is a Jekyll site on GitHub Pages (`yairk3.github.io`, theme `minima`). Each game lives in its own folder:

```
assets/games/<game_name>/      ← snake_case, e.g. assets/games/space_garden/
├── index.html                 ← entry page: markup, CDN tags, small inline loader
├── style.css                  ← all styles
├── js/NN-section.js           ← one file per section, loaded in order (01-…, 02-…)
├── CLAUDE.md                  ← notes for the next AI: current state, layout, rules
└── CHANGELOG.md               ← short history of changes a player would notice
```

- The game's URL is `/assets/games/<game_name>/`. Use only relative paths inside the folder so it can move as a whole.
- Don't put game files outside its folder. Don't touch other games.
- Jekyll ignores files and folders whose names start with `_` or `.`, so never name game files that way.
- `.js` and `.css` files without front matter are copied to the site as they are; no build step runs.

## How to build it

**No build step.** Plain HTML, CSS and JavaScript that run straight from the folder. No npm, no bundler, no TypeScript, no framework that needs compiling.

**Libraries** load from a CDN with an exact, pinned version (never `latest`). Prefer cdnjs (`https://cdnjs.cloudflare.com/ajax/libs/...`), then `cdn.jsdelivr.net/npm/`. Fonts come from Google Fonts. For 3D, the existing game uses three.js r128 (`https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`, add-ons from `https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/...`); reuse it unless the idea needs something else. A 2D game can use a plain `<canvas>`.

**Code layout.** For a small game one inline `<script>` is fine. Once it grows past a few hundred lines, split it into `js/NN-section.js` files loaded by a small inline loader in `index.html`, as classic scripts that share one global scope:

```html
<div id="loading"><span id="loadTxt">Loading…</span></div>
<script>
const $=id=>document.getElementById(id);
let failed=false;
window.addEventListener('error',e=>{failed=true;const l=$('loading');if(l&&l.isConnected)l.textContent='Something went wrong: '+e.message;});
(async function(){
 const BASE='js/',VER='YYYY-MM-DDa';// bump VER whenever any js/ or css file changes
 const FILES=[['01-utils.js'],['02-data.js','Loading data…'],['03-game.js'],['04-loop.js']];// [file, optional loading message]
 for(const[f]of FILES){const l=document.createElement('link');l.rel='preload';l.as='script';l.href=BASE+f+'?v='+VER;document.head.appendChild(l);}
 for(const[f,msg]of FILES){
  if(msg){$('loadTxt').textContent=msg;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}
  await new Promise((ok,bad)=>{const s=document.createElement('script');s.src=BASE+f+'?v='+VER;s.async=false;s.onload=ok;s.onerror=()=>bad(new Error('Could not load '+f));document.body.appendChild(s);})
   .catch(e=>{failed=true;$('loading').textContent=e.message;});
  if(failed)return;
 }
})();
</script>
```

Rules that come with this layout:
- A file can use anything declared in earlier files, but not anything from a later file **while it is loading** (calling later code from inside functions is fine). Constants that early code needs at load time belong in the earliest file that uses them.
- Top-level names are global: they must not clash with non-configurable `window` properties (`top`, `window`, `document`, `location`, …). Wrap self-contained modules in an IIFE `(()=>{ … })();` so their internals stay private, and share state through a few named globals.
- Link the stylesheet as `style.css?v=VER` with the same tag. Bump `VER` on every change, or browsers will run a mix of cached old files and new ones.

## Game rules that always apply

- **Saves:** use `localStorage` under a key unique to the game, e.g. `<game_name>_v1`. Wrap every read and write in `try/catch`. Merge loaded data over defaults (`Object.assign(defaults, saved)`) so new fields don't break old saves. Keep old saves loading; if the format must change, migrate it rather than wiping it.
- **Deterministic worlds:** anything generated (maps, levels, item positions) must come from a seeded random generator, never `Math.random()`, so the world is identical on every load and saved progress still matches it. `Math.random()` is fine for effects and sounds.
- **Fair and finishable:** the player must always be able to reach the goal (nothing unreachable, nothing that respawns forever unless that's the design).
- **Input:** support mouse and keyboard; add touch if it fits. Clear held keys on window `blur`, on `visibilitychange`, when pointer lock ends, and when a key-down has `metaKey` (macOS drops key-ups released while ⌘ is held, which makes the player keep walking). If you use pointer lock, fall back to drag-to-look when it isn't available (it fails inside some iframes).
- **Embedding:** the game is also shown in an iframe on the projects page. It must fit any size (handle `resize`), start with a click-to-play screen, and not need focus to load.
- **Performance:** keep 60 fps on a laptop. No per-frame loops over every object and no per-frame allocations in hot paths; prefer instanced or merged meshes; reduce resolution or quality automatically when frames drop.
- **Pause and settings:** Esc pauses; offer sound on/off and, for 3D, a quality setting.
- **Debug handle:** expose `window.__g` (or `__gA`, `__gB` per module) with the state and functions needed to test from the console.

## Pitfalls already hit in this repo

- Inserting a `// comment` into the middle of a minified line comments out the rest of the line. Use `/* … */` mid-line, and re-check the line afterwards.
- three.js `InstancedMesh.setColorAt` sizes its colour buffer from the mesh's *current* `count`; create `instanceColor` with the full capacity before setting `count = 0`. Don't share a material between instanced meshes with and without instance colours.
- Large coplanar planes a few centimetres apart z-fight (stripes) when seen from far away. Keep layers well apart and scale the camera's near plane with height if the player can fly.
- Ground decals and paint must sit below small objects lying on the ground, or they hide them.
- A world that changes between loads silently breaks saves; store a small signature of the generated world with the save and refuse mismatched data.

## Testing (do this before every commit)

1. **Serve locally**, e.g. `python3 -m http.server 8765 --directory <repo root>` (or the `site-static` entry in `.claude/launch.json` if it exists), and open `http://localhost:8765/assets/games/<game_name>/` in the browser.
2. **Parse check** every JS file, e.g. from the page console: `for (const f of files) new Function(await (await fetch('js/'+f)).text())`. A syntax error in one file otherwise just shows a loading error.
3. **Play it**: start, play through the core loop, open every menu, pause, resize, reload and confirm the save comes back. Read the console for errors.
4. **Check the iframe** on `/projects.html` still works.
5. Remove any test saves you created from `localStorage` afterwards.

Say plainly in your report what you tested and what you couldn't.

## Publishing on the site

- Add the game to `projects.md` as a card inside the `<div class="games">` grid: a link to `/assets/games/<game_name>/` containing a 16:9 (640×360) cover picture `/assets/images/<gamename>_thumbnail.png` (name without underscores, e.g. `libertysoldier_thumbnail.png`) and the game's name, like the existing cards. Ask the person for the cover picture (or make one) and save it there.
- Add the game's docs to the `exclude:` list in `_config.yml` so they aren't published:
  ```yaml
  exclude:
    - assets/games/<game_name>/CLAUDE.md
    - assets/games/<game_name>/CHANGELOG.md
  ```
- `.DS_Store` files are git-ignored; never commit them.

## Docs and commits

- **`CLAUDE.md`** in the game folder describes the game as it is now: what it is, the file layout, how modules talk to each other, the rules above that matter for it, save keys and debug handles. Update it in the same commit whenever the layout, a module's role or a rule changes. No history in it.
- **`CHANGELOG.md`**: one line per change a player would notice or per structural code change, under a `## YYYY-MM-DD` heading, newest first, starting with `New:`, `Changed:`, `Fixed:`, `Removed:` or `Code:`.
- **Commits** say what changed in the game and where, e.g. "Space Garden: add day/night cycle and seed shop". Never "update game". Commit only when the person asks; push only when they ask.

## First steps, in order

1. Read **The idea**. If it's missing, ask for it.
2. Pick the folder name and a short plan (core loop, controls, win/lose, look). Share it in a few lines, then start.
3. Build the smallest playable version first, test it, then add features.
4. Write `CLAUDE.md` and `CHANGELOG.md`, add the game to `projects.md` and the docs to `_config.yml`.
5. Test as described above, then report what you built and tested.
