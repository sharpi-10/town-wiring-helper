# Town Wiring Helper

A small website that helps you build wired features in the Roblox game **Town** (by DecodeUnicode / Hapless Studios): doors, lifts, buttons, shutters, cameras, vaults and hatches.

Pick a build, type in a few sizes, and it gives you a numbered checklist with the exact R1, R2, Image ID and colour for every part. It also has a colour planner, a wire type reference, a commands cheat sheet, a troubleshooter and a tracker for your own base (preloaded with the Security HQ sample).

The site only shows information. It has no scripts, macros or anything that runs inside Roblox. It makes no network requests and has no trackers.

Town Wiring Helper is fan-made. It isn't made by or affiliated with Hapless Studios or Roblox.

## Open it

1. Keep all the files together in one folder.
2. Double-click `index.html`. It opens in your browser and works offline.

Your ticks, edits and colour plan are saved in your browser (`localStorage`). They stay on that computer and in that browser only. To move them or keep a backup, go to **My base** and press **Export**. That downloads a `.json` file you can load again with **Import**.

Some browsers block saving for pages opened from a file. If that happens, the site shows a yellow note at the top. Everything still works; just export before you close the tab.

To check the maths, double-click `tests.html`. It should say every test passed.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | The page shell. |
| `styles.css` | All the styling: dark theme by default, light theme, phone layout, print layout, animations. |
| `data.js` | **Every game fact**, each with a confidence level and a source. Edit this when Town changes. |
| `logic.js` | Pure calculations: recipes, lift travel, the colour planner, the plain-text export. No page code. |
| `app.js` | The user interface: pages, diagrams, saving, export and import. |
| `tests.html` | Opens in a browser and runs the checks on `data.js` and `logic.js`. |
| `README.md` | This file. |

There's no build step and nothing to install.

## Put it on GitHub Pages (free)

GitHub Pages hosts the site for free from a public repository.

1. Sign in at [github.com](https://github.com) (or create a free account).
2. Click **+** (top right), then **New repository**. Name it, e.g. `town-wiring-helper`, leave it **Public**, and click **Create repository**.
3. On the new repository's page, click **uploading an existing file** (or **Add file → Upload files**).
4. Drag in all seven files (`index.html`, `styles.css`, `data.js`, `logic.js`, `app.js`, `tests.html`, `README.md`). Click **Commit changes**.
5. Go to **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, pick the branch **main** and the folder **/ (root)**, then click **Save**.
6. Wait a minute or two, then refresh the Pages settings. Your site's address appears at the top. It looks like `https://YOUR-USERNAME.github.io/town-wiring-helper/`.

To update the site later, upload the changed files again in the same way. Pages redeploys on its own.

## Update data.js when Town changes

All game facts live in `data.js`, so most updates only touch that one file. Open it in any text editor (Notepad, TextEdit in plain-text mode, VS Code).

### Confidence levels

Every fact has a `confidence` and a `source`:

| `confidence` | Means | Shown as |
| --- | --- | --- |
| `"official"` | From the official Town Wiki | Green badge |
| `"community"` | From community guides | Blue badge |
| `"unverified"` | Not confirmed | Amber badge: "Not confirmed - test in game" |

`source` must be one of the keys in `sources` at the top of `data.js` (e.g. `"wiki-commands"`, `"community"`). To add a new source, add an entry there and add its key to `sourceOrder` so it shows on the Sources page.

Only add facts you've seen in a source. If you haven't confirmed something, mark it `"unverified"` rather than guessing.

### Common changes

**A value changed** (say the wire transparency): edit `wire.transparency`. Recipes, steps, the parts table and the copy-as-text output all read it from there.

**A command changed or was added**: edit the `commands` list. Each entry has `cmd` (as shown), `alias`, `copy` (what the copy button puts on your clipboard), `desc`, `confidence` and `source`.

**A wire type was confirmed or changed**: edit its entry in `wireTypes`. Notes each carry their own `confidence`, so you can promote one note from `"unverified"` to `"official"` without touching the rest. If a type number changes, also update `T` near the top of the wire types section, which the recipes use.

**Something on the "Not yet checked" list got answered**: in the site, tick it on My base and type what you found. To change the facts themselves, update the matching entry in `data.js` and its confidence.

**A new colour**: add it to `palette` with its Roblox BrickColor `name`, `code` and `rgb`. The swatch is only a preview; the name is what matters in Town.

**Recheck date**: update `checked` (e.g. `"March 2027"`). It shows in the sidebar, on the Sources page and at the bottom of every copied checklist.

### After any change

1. Open `tests.html`. Every test should pass. A failure names the recipe and what's missing.
2. Open `index.html` and look at the page you changed.
3. If the site is on GitHub Pages, upload the changed file.

### Changing a recipe

Recipe steps and layouts live in `logic.js` under "Recipes". Each recipe lists its form `fields` and has a `build()` function that returns the parts table, steps, warnings and a diagram. Values such as R1 numbers, keybinds and the -500 transparency come from `data.js`, so you rarely need to change `logic.js` when Town updates a number.

## Sources

Facts checked December 2026.

- Official Town Wiki: https://hapless.studio/wiki (pages for the interactable door, signal-activated door, elevator with doors, nested wiring, wire types 1, 3, 5 and 7, and commands)
- Unofficial wiring guide (snqwq): https://gist.github.com/snqwq/5c9938d2c629511e66b69951e9aafe27
- Town docs wiring guide (Paryx-games): https://github.com/Paryx-games/town-docs
- Video, The Basics Of Wiring: https://www.youtube.com/watch?v=A9GtZphoMh8
- Swatch colours: Roblox's BrickColor table in the Roblox creator-docs repository on GitHub

The official wiki renders with JavaScript, so a plain download of a page often comes back empty. Open it in a browser to read it.
