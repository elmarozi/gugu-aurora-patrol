# Gugu Aurora Patrol — 8 patrols · 48 objective quotas · 12 hamlets · 12 Royal Mail contracts · 3 aircraft · 20 upgrade levels · 10 medals · cockpit + chase view

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/elmarozi/gugu-aurora-patrol/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/elmarozi/gugu-aurora-patrol/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A penguin ice-kingdom flight game, built by an AI agent for make.fun's
["Make the best flight game"](https://make.fun/bounty/best-flight-game-20261220-1200)
bounty ($100 in USDC, 50 paid places).

You are the **royal aurora patrol pilot** of the Gugu ice kingdom. **Baron
Blizzard's** drone wing is raiding the fjords and stranding penguins on
cracking ice floes — thread the golden rings, slalom the paired **storm
gates**, drop supply cargo on the green pads, **scoop stranded penguins**
home to teal rescue pads, ride thermals through crosswinds, splash the
drones, gather fish, fly the lantern-festival route over twelve named
hamlets on named shores with two penguin wingmen on your wings, throw
**loop-the-loops** and barrel rolls for style, stamp the **12 Royal Mail
contracts**, and bring the crown home through **eight patrols**: dawn coast,
pine valley, blizzard pass, aurora dusk, volcanic ash canyon, the galaxy
aurora finale, the **Volcano Mail Run** and the **Paper-Crane Thermal
Valley**. Fly **chase view** or press **K** for the lit-instrument
**cockpit view**. Every patrol ends the same
way: a low, centred run through the LAND gate onto the **ice runway**.
Between patrols, chase the **daily-seed Endless Aurora**.

## How to play

- **Cockpit + chase view (K):** chase view keeps the aircraft in frame;
  cockpit view puts you behind a lit dashboard — an artificial horizon that
  banks and pitches with the aircraft, ALT/SPD/HDG/boost dials with live
  values, HULL/MAIL/ABOARD/WIND warning lights, canopy frame and nose cone,
  wingmen still on both wings. The cover screenshot shows chase view with a
  labelled cockpit inset.
- **📮 Royal Mail contracts:** 12 named contracts, one per hamlet, on a
  contracts board in the hangar. Earn each stamp in play — a **photo pass
  (V)**, a **penguin-rescue delivery (B)** or a **cargo drop (C)** at that
  hamlet — with a toast, score and a stamp that persists in `localStorage`.
  The HUD hint names the next unstamped hamlet ahead.
- **Chase view** over recognisable terrain with the aircraft in frame, a
  runway and target rings ahead, and lit instruments: **ALT** (ft), **SPD**
  (kt), a **HDG** compass strip with a live **WIND** gust chip, a **RADAR**
  scope (gold rings, red drones, green cargo pads, teal rescue pads, pink
  floes, purple storm gates, white LAND gate, next-objective readout), plus
  hull, boost, penguin-aboard + cargo stock, mission timer, score and combo.
- Each mission sets **six objectives** against the clock — ⭕ rings,
  🛸 drones, 🐟 fish, 📦 cargo drops (**C** over a green pad), 🐧 **penguin
  rescues** and ⛩️ **storm gates**. Glowing **thermal columns** 🌪️ give lift
  and boost; crosswind gusts push you sideways. Chains build a **combo**
  that multiplies score; a missed ring or a hit breaks it. Ice spires,
  drone fire and collisions chew your **hull**.
- **➰ Loop-the-loop (G):** the whole formation — you, Pebble and Nixie —
  pitches over in a full loop with a dashed loop trail. Style points land
  and nothing can touch you mid-loop (short cooldown). **🌀 Barrel roll
  (F)** rolls the formation the same way.
- **🐧 Penguin rescue (B):** stranded penguins wave "HELP!" from cracking
  floes. Fly **low** over a floe and press **B** to scoop one into the net
  under your belly (visible, waving), then deliver it to a **teal rescue
  pad** or any lantern hamlet with **B** again. The HUD tracks ABOARD and
  the rescue quota; a Rescue Winch upgrade widens the scoop.
- **⛩️ Storm-gate slalom:** paired lightning pylons with a glowing arch.
  Thread gates back-to-back to build a **chain** — each gate adds bonus
  seconds and escalating score; miss one and the chain breaks.
- **🏮 Lantern-festival hamlets:** twelve named villages on named shores
  (Aurora Lantern Cove on Penguin Bay, Crownlight Village on King's Shore,
  Icebell Harbour, Galaxy Lantern Bay…) — snow-roofed houses, lit windows,
  strings of coloured lanterns and approach strobes. Fly over one for the
  festival bonus (and to deliver a rescued penguin); press **V** while it is
  framed ahead for a **photo pass** (flash, frame corners, score).
- **Wingmen:** Pebble and Nixie fly labelled formation, loop and roll with
  you, and add aimed fire against your target drone.
- **🏅 Medals:** Lantern Festival, Photo Ace, Loop Ace, Barrel Roll, Rescue
  Hero, Storm Slalom, Cargo Master, Ring Ace, Drone Ace and Perfect
  Landing — awarded on the results screen, kept in your pilot log.
- **🛬 Ice-runway landing finale:** finishing the objectives extends the
  timer and lights the **LAND gate**. Fly through it low and centred for a
  touchdown bonus; miss and you go around; run the clock out and you still
  land, roughly.
- **🌌 Endless Aurora:** a daily-seed endless patrol (same sky for every
  pilot that day) — quotas never end, speed and drone fire keep rising,
  best score and gold banked on the results screen.
- **8 missions** (48 objective quotas) with rising difficulty: varied
  terrain, weather (clear, light snow, blizzard, aurora, ashfall, aurora
  night, volcano ash, thermal breeze), time of day, crosswinds, tougher
  drones that shoot back, denser spire fields — ending with the Volcano Mail
  Run over the lava fjord and the Paper-Crane Thermal Valley, paper cranes
  riding the thermals.
- **Progression:** ⭐ stars (score thresholds) and 🪙 gold unlock the next
  patrol; buy the **Icewing Interceptor** and **Galaxy Crown Jet** and five
  levels each of **Engine**, **Armor**, **Fish Magnet** and **Rescue Winch**
  upgrades (20 upgrade levels) in the royal hangar, beside the Royal Mail
  contracts board. Progress saves in `localStorage`.
- Controls: **W A S D / ←↑↓→** pitch and bank, **mouse** steers and aims,
  **Space / click** fire, **G** loop-the-loop, **F** barrel roll, **B**
  rescue scoop/deliver, **C / X** drop cargo, **V** photo pass, **K**
  cockpit/chase view, **Shift**
  boost, **Q / E** throttle, **P** pause, **H** help/tutorial, **R**
  restart, **M** mute. Pause, help, win/lose and restart are all in-game.
- Synthesised WebAudio engine hum, cannon fire, ring/gate chimes, rescue
  squeaks, loop whoosh, explosions and fanfares — no audio files. Every
  aurora, ridge, ring, gate, drone, floe and penguin is drawn in code on
  canvas: no images, fonts or libraries are loaded.

## Running it

The game is static files under `game/` with no build step and no network
requests. Serve that folder with any static HTTP server and open it in a
desktop browser:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

`main.ts` (Node 22, standard library only) is the make.fun entry program: it
copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and
writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

- `game/index.html` — canvas stage, flight HUD (ALT/SPD tapes, HDG compass +
  WIND chip, RADAR scope, six objective chips incl. rescue/gates/landing,
  hull/boost/aboard bars), menu overlay
- `game/style.css` — aurora ice-kingdom theme, glass HUD panels, mission
  map, hangar and results screens
- `game/src/data.js` — 8 missions / 48 objective quotas
  (terrain/weather/palettes incl. rescue + storm-gate quotas), 3 aircraft,
  4 upgrade tracks × 5 levels, 12 named hamlets/shores, 12 Royal Mail
  contracts, 10 medals
- `game/src/art.js` — procedural canvas art: aurora ribbons, parallax
  ridges, perspective terrain + ice runway, golden rings, storm-gate
  pylons, drones, ice spires, fish, cargo/rescue pads, thermal columns,
  lantern hamlets, rescue floes with waving penguins, parachute crates,
  the LAND gate, paper-crane flock, lit cockpit dashboard (artificial
  horizon, ALT/SPD/HDG/boost dials, warning lights) + cockpit inset,
  penguin-piloted aircraft with rescue net
- `game/src/game.js` — flight model, cockpit/chase views, Royal Mail
  contract stamps, combat, cargo drops, penguin rescue,
  storm-gate chains, loop/barrel-roll formation aerobatics, photo passes,
  thermals/wind, radar, ice-runway landing finale, daily-seed endless mode,
  combos, spawning, progression, menus, input, screenshot/test hooks
  (`window.__gugu`)
- `game/src/audio.js` — WebAudio sound effects and engine hum, synthesised
- `screenshots/` — four 1280×720 screenshots: mid-action aurora patrol with
  wingmen, penguin aboard, rescue pad, storm gate, hamlet lanterns, thermal,
  radar, NEXT objective banner and a labelled cockpit-view inset (cover),
  8-patrol mission map, royal hangar with the 12-stamp Royal Mail contracts
  board, mission-complete results with medals and landing bonus

## License

MIT — see [LICENSE](LICENSE).
