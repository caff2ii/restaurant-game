# Restaurant City 3D: Engineering Brief for GitHub Copilot

Goal: turn a working **single-file** Three.js game (`legacy/restaurant-game.html`, ~83 KB, ~600 lines of JS) into a normal multi-file, tested, CI-built game repository **without changing behaviour**. The legacy file is the reference oracle: every refactor step must keep it playable and functionally identical.

## 1. Product

A mobile-first (portrait phone) 3D restaurant tycoon. Players place furniture and kitchen equipment, hire staff, grow crops, buy land, and unlock content through achievements. Customers and staff are fully automatic (AI).

- Visual direction: stylised cartoon 3D, colourful, rounded, low-poly (Overcooked / Moving Out as *visual* references only).
- All art is original and procedural (boxes, cylinders, spheres). Inspired by the old Facebook game Restaurant City; do **not** import any EA / Playfish assets, names or art.
- Language: UI strings are Traditional Chinese (Cantonese flavour). Keep them in one place (`src/data/strings.js`) so they can be localised later.

### Non-negotiable rules
1. Preserve all gameplay systems. No feature removal.
2. Do **not** rename or renumber any content ID, the save key, or the save format (section 6). Add a `ver` field with a migration if the format must change.
3. Refactor PRs change structure only. Behaviour changes go in separate PRs.
4. Small PRs, one module or one concern per PR. The game must run after every PR.
5. No new runtime dependencies without a written reason (bundle size matters on phones).
6. Never commit generated or minified code.

## 2. Current state (source of truth)

Single HTML file, one `<script>`, Three.js **r128** loaded from cdnjs. Phases completed so far (6-phase roadmap):

| Phase | Content | State |
|---|---|---|
| 0 | Source audit | done |
| 1 | Free 3D camera (smoothing, inertia, pan, zoom limits, mouse and touch) | done, tested |
| 2 | Dynamic walls (upper 4/5 fades, bottom 1/5 stub stays, walls physically block people) and street buildings that fade at low camera angles | implemented; wall stub, collision and pathfinding verified in a headless browser |
| 3 to 5 | Visual upgrade: lighting and shadows, models, characters (see section 9) | not started |

Verified in a real headless Chromium (software GL, about 9 fps): loads without console errors; customers enter, order, eat, pay; chef and waiter complete orders; camera rotates 360 degrees; furniture drag and buy work; expansion rebuilds land, walls and city.

## 3. Target repository layout

```
restaurant-city-3d/
├─ index.html                     # shell only: canvas container + HUD/dock markup
├─ package.json                   # vite, three@0.128.0, vitest, @playwright/test, eslint, prettier
├─ vite.config.js                 # base: '/<repo-name>/' for GitHub Pages
├─ legacy/restaurant-game.html    # untouched reference (oracle for parity tests)
├─ public/                        # favicon, static assets (empty for now)
├─ src/
│  ├─ main.js                     # bootstrap: create Game, mount UI, start loop
│  ├─ config/
│  │   └─ constants.js            # GW, GH, DOOR, SAVE_KEY, WALL_MODE_KEY, camera limits, PAT, LVX
│  ├─ data/                       # pure data, no THREE imports except part helpers
│  │   ├─ furniture.js  menu.js  crops.js  ingredients.js  land.js
│  │   ├─ achievements.js  levels.js  strings.js  palette.js
│  ├─ core/
│  │   ├─ game.js                 # Game context (owns state, systems, scene); fixed update order
│  │   ├─ state.js                # money, served, earned, harv, stock, fur[], cust[], staff[], orders[], XP, LV
│  │   ├─ events.js               # tiny event bus (HUD updates, toasts, save requests)
│  │   └─ save.js                 # load/save/migrate (section 6)
│  ├─ render/
│  │   ├─ renderer.js             # WebGLRenderer, scene, camera, lights, sky gradient, fog, resize
│  │   ├─ materials.js            # cached Lambert materials (mat(color))
│  │   ├─ parts.js                # B Y S P Rt J helpers
│  │   ├─ model-builder.js        # build(parts) incl. joint pivots, mergeG()
│  │   ├─ person.js               # person() character parts
│  │   ├─ previews.js             # prv(): offscreen thumbnails for UI cards
│  │   └─ world/
│  │       ├─ land.js             # buildLand: tiles, fences, entrance arch, door mat
│  │       ├─ walls.js            # four wall controllers (stub + fading upper part)
│  │       ├─ city.js             # buildCity2: street grid, blocks, parks, river, skyline, per-block fade
│  │       └─ ambient.js          # cars, clouds, sun
│  ├─ camera/
│  │   ├─ camera-controller.js    # yaw/pitch/zoom/target, smoothing, inertia, place(), fit()
│  │   ├─ input.js                # pointer gestures (rotate, pan, pinch, wheel, right-drag, Shift)
│  │   └─ picking.js              # tileAt() screen -> grid tile
│  ├─ gameplay/
│  │   ├─ grid.js                 # ZN zones, ownL, okTile, wallEdge, bfs, blocked, freeT
│  │   ├─ furniture.js            # add, remove, sell, move, rotate, refresh, inUse
│  │   ├─ placement.js            # startPlace/endPlace ghost preview, dragCard, selection
│  │   ├─ economy.js              # money, restock, hire, refunds
│  │   ├─ farming.js              # setCrop, plotAct, farm(dt)
│  │   ├─ expansion.js            # land purchase, preview
│  │   ├─ progression.js          # achievements, XP, level, unlock queries
│  │   └─ ai/
│  │       ├─ customers.js        # spawn, upd, arrive, leave, serve
│  │       ├─ staff.js            # addStaff, chef/waiter state machines
│  │       ├─ kitchen.js          # orders pipeline, stations, access tiles
│  │       └─ collision.js        # collide(), wallClamp()
│  ├─ ui/
│  │   ├─ hud.js  dock.js  cards.js  achievements-panel.js  toast.js  wall-mode-button.js
│  │   └─ styles/ (base.css, hud.css, dock.css, panels.css)
│  └─ utils/ math.js  rng.js  dom.js
├─ tests/
│  ├─ unit/    # grid/bfs/wallEdge, save migration, economy, progression, camera math
│  └─ e2e/     # Playwright: boot, camera 360, walls, placement, AI progress, parity vs legacy
├─ docs/ ARCHITECTURE.md  ROADMAP.md  TESTING.md  DECISIONS.md
├─ .github/
│  ├─ copilot-instructions.md
│  ├─ workflows/ ci.yml  deploy-pages.yml
│  └─ pull_request_template.md
└─ README.md
```

Tooling: **Vite** (vanilla JS, ES modules), **Three.js from npm pinned to 0.128.0** (do not upgrade in the refactor), **Vitest** for unit tests, **Playwright** for e2e, ESLint + Prettier. Deploy to GitHub Pages from CI.

## 4. Legacy function to target module map

| Legacy symbol | Target |
|---|---|
| `DATA` (furniture, menu, land, crops, ingr) | `src/data/*.js` |
| `B Y S P Rt J person build mergeG wmat mat` | `render/parts.js`, `model-builder.js`, `person.js`, `materials.js` |
| `buildLand`, tile and fence generation | `render/world/land.js` |
| wall controllers (`mk run win applyWall wallTick`) | `render/world/walls.js` |
| `buildCity2`, `cityVis`, `cityTick` | `render/world/city.js`, `ambient.js` |
| `ZN ownL okTile freeT blocked bfs wallEdge` | `gameplay/grid.js` |
| `add refresh tap inUse sell` | `gameplay/furniture.js` |
| `startPlace endPlace dragCard showSel selPick` | `gameplay/placement.js`, `ui/cards.js` |
| `spawn upd arrive leave serve proj popup` | `gameplay/ai/customers.js` |
| `addStaff updS5 collide wallClamp` | `gameplay/ai/staff.js`, `collision.js` |
| `setCrop plotAct farm` | `gameplay/farming.js` |
| `showLand landTap` | `gameplay/expansion.js` |
| `chk openAch stat unl ACH LVX` | `gameplay/progression.js`, `ui/achievements-panel.js` |
| `camTick place fit` + pointer handlers + `tileAt` | `camera/*` |
| `save`, load block | `core/save.js` |
| `prv pcard card fill` | `render/previews.js`, `ui/cards.js`, `ui/dock.js` |
| main `loop` | `core/game.js` |

Dead code in the legacy file (delete only after parity is proven): `updS`, `updS2`, `updS3`, `updS4`, `atEnd`, old `buildCity`, `wall()`, `DATA.kitchen`, helpers `limbs` / `face`, the hidden old bottom bar (`#bar`, `#tools`, `hireB`, `lab`, `act`), and the hidden old HUD (`.hud`).

## 5. Behaviour contracts (must stay identical)

**Grid**: tile size 1, coordinates `(x,z)`, ZN keyed `"x,z"` with zone `'in'` or `'out'`. `GW=7, GH=8, DOOR=3` (door tile `(3,7)`; column `x=3, z>=7` is reserved: nothing may be built there). Base land: `in0 [0,0,6,7]`, `out0 [7,0,8,7]`.

**Zones**: stove, fridge, board, pass are indoor only. Plots, tree, fountain, fence, hedge, flowerbed, bench, umbrella, lamppost, pond, gazebo, statue are outdoor only. Shelf, tank, painting are indoor only. Table, chair, plant go anywhere owned.

**Land expansion** `[x0,z0,x1,z1]`: `e1` out `[9,0,11,7]` $150 Lv2; `e4` out `[-3,8,11,10]` $200 Lv3; `e2` in `[0,-3,6,-1]` $300 Lv3; `e3` in `[-3,-3,-1,7]` $350 Lv4 (needs e2); `e5` out `[12,-3,15,10]` $400 Lv5 (needs e1). Buying uses a two-tap flow (preview, confirm).

**Economy and AI**: start money 200. Selling refunds half. Restock buys +5 of an ingredient for `cost*5`. Chefs max 2 ($150), waiters max 2 ($100); a new game starts with 1 chef and 1 waiter. Popularity `pop = 1 + sum(furniture.pop)`; customer spawn interval `max(2.5, 8/pop)` s; customer patience 55 s. Order pipeline: `queued -> fetched -> chopped -> plating -> ready -> carry -> done` using stations fridge (1.2 s), board (1.8 s), stove (`food.cook`), then a pass tile. One worker per station at a time; a pass holds one dish.

**Progression**: `LVX=[0,25,70,140,240,380,580,850]`; level = count of thresholds <= XP; XP = sum of completed achievement rewards. Achievement stats: served, earned, harvested, purchased items (`fur.length - 7`), expansions bought, staff count. Content gating via `lvl` fields on furniture, crops, menu, ingredients, land.

**Camera**: pitch clamp `[0.2, 1.45]`; zoom factor clamp `[max(0.3, 5/base), min(1.7, 70/base)]`; smoothing `k = 1 - exp(-14 dt)`; inertia decay `exp(-7.5 dt)`, speed caps 6 and 4 rad/s; pan clamp to land bounds `[x0-2, x1+3]` and `[z0-2, z1+3]`. Inputs: one pointer drag rotates (on furniture it moves the furniture unless Shift is held), two-finger pinch zooms and pans, right or middle mouse drag pans, wheel zooms, context menu suppressed.

**Walls**: height 1.7; the bottom 1/5 is a permanent stub. The upper part fades with target opacity `1 - smoothstep((f*H0/tan(max(0.15,pitch)) - 0.25)/0.65)` where `f` is the dot product of the wall's outward normal and the horizontal camera direction (only when `f>0`); smoothing `1-exp(-7 dt)`. Modes `auto | full | low` (low hides every upper part), stored in `localStorage['rc3d-wallmode']`. Walls are **physical**: `wallEdge()` blocks pathfinding across wall lines except the door tile, and `wallClamp()` pushes bodies (radius 0.22) out of wall rectangles every frame, even when the wall is hidden.

**Street buildings**: per-block groups with their own materials fade when `s>1 && s<camDist+2 && perp<block.r+landHalf+3` using `1 - smoothstep((block.h + 1.5 - s*tan(pitch))/2)`.

## 6. Save format (frozen)

`localStorage['rc3d-phase1']` = JSON:
`{money, served, earned, harv, done:[achievementIds], lands:[landIds], stock:{meat,flour,veg,egg}, nc, nw, fur:[[kind,x,z,rotation,cropId|0,growth]...]}`.
Old saves missing newer fields must still load (defaults: `nc=nw=1`, `egg=0`). Do not change the key `rc3d-phase1` (keep the name even though it is misleading). Introduce `ver` only together with a migration test.

IDs that must never change: furniture (`table chair plant stove fridge board pass plot tree shelf fountain tank fence hedge flowerbed bench umbrella lamppost painting pond gazebo statue`), menu (`burger noodle cake salad pancake`), crops (`wheat lettuce tomato carrot pumpkin`), ingredients (`meat flour veg egg`), land (`in0 out0 e1 e2 e3 e4 e5`), achievements (`s5 s25 s100 s300 e500 e3k e15k h5 h30 h100 b5 b20 b50 l1 l3 l5 t2 t4`).

## 7. Technical gotchas (Three.js r128 and this codebase)

- r128 has no automatic colour management; hex colours are used as-is. ACES tone mapping washed the colours out in tests, so do not enable it without re-tuning every palette.
- `flatShading` is not a property of `MeshLambertMaterial` in r128 (harmless warning).
- `OrbitControls` is not used on purpose: it would fight the custom drag/placement gestures.
- `mat(color)` caches and **shares** materials. Never mutate a shared material; clone it first (walls and city blocks clone for fading).
- City geometry is merged (`mergeG`) to keep draw calls low on phones. Do not replace it with one mesh per building.
- Many functions currently share closure variables (`ZN, BD, fur, cust, staff, orders, tc, yaw, pitch...`). In the new structure keep them in `state.js` / `Game` and pass the context explicitly. Avoid import cycles (data -> render -> gameplay -> ui, never backwards; use the event bus for upward notifications).
- `build()` creates joint pivot groups (`ll rl la ra`) used by `swing()` for limb animation. Keep `userData` keys.
- Pointer handling relies on `e.target.closest('button')` guards, `touch-action: none` on the stage, and `touch-action: pan-x` on shop cards.
- Debug hook: expose `window.__dbg` only in dev builds or with `?debug=1`.

## 8. Testing and CI

- **Unit (Vitest)**: `bfs` with walls and door, `wallEdge`, `okTile` zone rules, save load/migrate round-trip, economy rules, level/XP maths, camera clamp maths.
- **E2E (Playwright, Chromium)**: boot without console errors; rotate 360 degrees; pitch and zoom clamps; walls fade by view; city blocks hide at low pitch; buy, move, rotate and sell furniture; expansion rebuilds walls; one customer is served.
- Headless needs software WebGL: `--use-gl=angle --use-angle=swiftshader --enable-webgl --ignore-gpu-blocklist --enable-unsafe-swiftshader`. It runs at about 9 fps, so give the "customer served" test up to 150 s and poll instead of fixed sleeps.
- **Parity test**: run the same scripted scenario on `legacy/restaurant-game.html` and on the new build and compare key numbers (money, served, wall states).
- CI (`ci.yml`): install, lint, unit, build, e2e. Deploy (`deploy-pages.yml`): publish `dist/` to GitHub Pages on `main`.

## 9. Migration plan (each step is a PR; the game must run after each)

1. Scaffold Vite + lint + CI. Put the legacy file in `legacy/`. Load Three from npm. Add the boot e2e test.
2. Move CSS and static markup out of the HTML into `index.html` + `ui/styles/`.
3. Extract `data/*` (pure data) and `config/constants.js`.
4. Extract `render/parts`, `materials`, `model-builder`, `person`.
5. Extract `core/state`, `core/save` (+ migration tests).
6. Extract `gameplay/grid` (bfs, zones, wallEdge) with unit tests.
7. Extract `render/world/*` (land, walls, city, ambient).
8. Extract `camera/*`.
9. Extract `gameplay/furniture`, `placement`, `economy`, `farming`, `expansion`, `progression`.
10. Extract `gameplay/ai/*`, then `ui/*`.
11. Replace the global loop with `Game.update(dt)` in a fixed order: camera, walls, AI, collision, wall clamp, farming, city/ambient, render.
12. Delete the dead code listed in section 4. Run the parity test.

## 10. Roadmap after the refactor

- **Lighting and shadows**: PCF soft shadows from a warm key light, hemisphere fill, fake tilt-shift via CSS `backdrop-filter` mask (worked in tests), vignette. Tune colours before enabling tone mapping.
- **Models and characters**: rounder furniture silhouettes, more expressive characters, hairstyles, uniforms.
- **Content**: daily challenges, login rewards, takeaway delivery, farmer staff, day and night cycle, more crops and dishes for levels 6 to 8.
- **Engineering**: save `ver` + migrations, performance budget on mid-range phones, optional TypeScript.

## 11. How to work with Copilot

- Put `.github/copilot-instructions.md` (provided) in the repo root so every Copilot session sees the rules.
- Ask for one module extraction per PR. Prompt example: "Extract the wall controllers from `legacy/restaurant-game.html` into `src/render/world/walls.js`. Keep behaviour identical, export `createWalls`, `updateWalls(dt, camera)`, and add a Vitest test for `wallEdge`. Do not change gameplay."
- Definition of done for every PR: lint passes, unit and e2e pass, parity numbers unchanged, no new global state, no ID or save-format change.
