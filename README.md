# After Hours

A first-person open-world game that runs in the browser. 18+. All brands, products and effects are invented.

**Play:** https://4-20.duckdns.org

## Changing the game
Edit anything on the `main` branch (on github.com or from your computer). About two minutes later the site has the new version. Refresh the page to get it.

If an edit breaks the build, the site keeps the last good version and the **Actions** tab shows what went wrong.

| Where | What |
|---|---|
| `src/catalog.js` | every item, price and effect |
| `src/world.js` | the town and its buildings |
| `src/main.js` | controls, camera and how it all fits together |
| `src/ui.js`, `src/style.css` | menus and screen |
| `server/server.ts` | multiplayer server |

`server/server.ts` does **not** update by itself. It runs on Railway and has to be deployed there.

The `gh-pages` branch is written by the publisher. Don't edit `index.html` there, it gets overwritten.

## Build on your own computer
    npm ci
    node build.mjs     # writes dist/after-hours.html
