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

Per map:

- map study time and walking time
- when each flag was reached (`flag_times_s`, a running total) and how long each flag took to find (`leg_times_s`)
- distance walked, in total and per flag, and the shortest route for each (in map cells)
- `path_ratio`: distance walked divided by the shortest route. The shortest route is counted in grid steps, so a near-perfect run scores slightly under 1 because players cut corners.
- pointing error in degrees, signed (positive = clockwise) and absolute
- the path walked: position and heading twice a second (`trajectory`, in the full JSON data)
- `status`: `complete`, `skipped` (the player pressed Skip, offered after two minutes) or `unfinished` (the page was hidden or closed part-way)

"Copy summary" gives one CSV line per map. "Copy full data" gives JSON with the paths, the maps and a `units` block that explains every field.

## Where the data is stored

**In the player's browser, always.** Every session is saved in the browser after each finished or skipped map, and when the page is hidden or closed, so a player who stops early still leaves what they did. The start screen shows a "Saved results" button once something is stored; it lists every session on that device and can copy them all as CSV or JSON, or delete them.

This is a safety net, not an archive: clearing the browser's data removes it, and on a shared device the next person can open the list.

**In a Google Sheet you own, optionally.** With the default settings nothing leaves the player's device. To have every player's results arrive in one place:

1. Create a Google Sheet. Open Extensions > Apps Script and replace the sample code with [`collector/Code.gs`](collector/Code.gs).
2. Deploy > New deployment > Web app. Set "Execute as" to yourself and "Who has access" to Anyone. Approve the permission prompt.
3. Copy the web app address (it ends in `/exec`) into `DATA_ENDPOINT` near the top of the script in `index.html`, and publish the change.

From then on each map a player finishes is sent as one row per session and map, including the path walked. Sending a map twice replaces its row. If sending fails, the player is told and asked to copy the results instead, and the game tries again on their next visit.

Only sessions whose player saw the "your results are sent" notice on the start screen are ever sent (`send_notice_shown` in the data). Sessions recorded while sending was off stay on the device, even after it is switched on.

Before switching this on:

- The start screen then tells players their results are sent to the research team. Make sure that matches your consent wording and your institution's rules for research data.
- The collector address is visible in the page source, so anyone could post made-up rows to it. The script checks the shape of each message but cannot tell a real player from a fake one.

## Changing the maps

The whole game is the single file `index.html`. The maps are plain text grids in `LEVEL_DEFS` near the top of the script (`#` hedge, `.` path, `S` start, `1`-`9` flags, `R`/`B`/`W` landmark walls). Every map is checked when the page loads: each flag must be reachable.
