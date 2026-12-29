# Dune Convoy — Desert Warfare

[Play on GitHub Pages](https://amerh89.github.io/dune-convoy/) · [Asset credits](ATTRIBUTION.md)

![Convoy at the first ambush, captured in Chromium](docs/battle.jpg)

Escort cargo through five desert regions and 50 missions. Build roadside defenses before the convoy reaches each ambush. Your vehicles fight automatically. You decide when to halt, which attackers to prioritize and where to spend your limited cash.

## First patrol

1. In landscape, select **Start convoy**. Tap a **+** platform and choose a machine gun. Tap the gun to upgrade or change priority. Level three offers a choice between power and range.
2. Tap **Move**. The lead truck holds at contested checkpoints. **Boost** changes road speed. **1× / 2×** changes the pace of the entire battle. A manual halt expires after 12 seconds.
3. Tap an enemy to focus fire, or tap a damaged convoy vehicle to repair. Choose **Support**, select an ability, tap its target and confirm. Tactical selection suspends combat. Use **×** to cancel.
4. Drag to scout, pinch or scroll to zoom and tap the locator to return. Defenses left behind refund 65% of their total investment. Put the proceeds into the next checkpoint.
5. Keep the cargo alive. Campaign wins unlock missions. Spend permanent credits in the garage and research lab. Check the pause screen for the bonus objective.

**Modes** includes Endless Survival, a normalized UTC Daily Challenge, five consecutive Boss Rush fights and Hardcore with no vehicle recovery. Difficulty, graphics and audio controls are in Settings.

## Install and save

In iPhone Safari open the game, tap Share, choose Add to Home Screen, enable Open as Web App if available and tap Add. Launch once with connectivity so the offline cache can finish. Play in landscape. Close all game windows and reopen online to pick up an installed update.

Progress is local to the browser or installed app. Continue starts the next available campaign mission. Unfinished battles are not saved. Use Settings to export a backup before moving devices, switching between Safari and a Home Screen app or clearing site data. The versioned save includes a local recovery copy.

## Development

Use Node.js 24 and npm.

    npm ci
    npm run dev
    npm run check
    npm test
    npm run build
    npm run preview -- --port 4141

Open the printed URL with the /dune-convoy/ suffix. With preview running, run npm run smoke in another terminal. This Playwright test uses Chromium at /usr/bin/chromium, touches the production UI, checks outcome and save state, and reloads offline. Screenshots go to test-results. GAME_URL overrides the test target. Use an isolated browser profile for testing.

- src/engine.ts runs deterministic 60 Hz combat. src/engine.test.ts exercises campaign balance, weapons, modes and failure paths.
- src/art.ts bakes procedural terrain and caches vehicle sprites. src/render.ts composites the battlefield into a Phaser canvas texture. src/main.ts drives the Phaser scene, camera, gestures and HUD.
- src/menu.ts and src/save.ts manage screens and progression. src/audio.ts handles music and Web Audio effects.
- cache.mjs generates a build-specific offline asset list. A waiting worker takes over after prior clients close. It removes only old game caches, leaving local storage intact.

## Publishing

Set repository Settings → Pages → Build and deployment → Source to GitHub Actions. Push to main or run Deploy Dune Convoy from Actions. The build installs locked dependencies, type-checks, runs simulation and save tests, builds Vite and publishes dist via the official Pages actions. Browser smoke testing is separate. If renaming the repository update vite.config.ts and the test URL.

## Verification limits

Desktop Chromium touch emulation does not establish physical iPhone frame rate, WebKit behavior, safe-area insets or Home Screen storage behavior. Check on device before a commercial release. This edition uses synthesized effects and visual radio cues without recorded dialogue. Mission layouts are seeded variations. Local scores and saves have no server validation.
