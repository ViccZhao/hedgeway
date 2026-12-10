# Hedgeway

A short first-person wayfinding game set in a garden hedge maze, made for spatial navigation research.

**Play it:** https://vicczhao.github.io/hedgeway/

## How it works

One practice round, then three maps that get a little bigger each time (about six minutes).

1. Study a top-down map for as long as you like.
2. Walk to the numbered flags in order, from memory. The map is hidden while you walk.
3. At the last flag, turn to point back to where you started.

Controls: arrow keys (or W, A, D), or the on-screen buttons on a phone or tablet.

It is a research game, not a medical test, and it cannot diagnose anything.

## What it records

Nothing is sent anywhere. At the end, the player copies their results and sends them to the researcher.

Per map:

- map study time, walking time and the time each flag was reached
- distance walked and the shortest route through the flags (in map cells)
- `path_ratio`: distance walked divided by the shortest route. The shortest route is counted in grid steps, so a near-perfect run scores slightly under 1 because players cut corners.
- pointing error in degrees, signed (positive = clockwise) and absolute
- the path walked, sampled twice a second (in the full JSON data only)

"Copy summary" gives one CSV line per map. "Copy full data" gives JSON with the paths, the maps and a `units` block that explains every field.

## Changing the maps

The whole game is the single file `index.html`. The maps are plain text grids in `LEVEL_DEFS` near the top of the script (`#` hedge, `.` path, `S` start, `1`-`9` flags, `R`/`B`/`W` landmark walls). Every map is checked when the page loads: each flag must be reachable.
