/**
 * Hedgeway collector: a Google Apps Script web app that writes each map a player
 * finishes into a Google Sheet, one row per session and map.
 *
 * Set-up (see the README for the full steps):
 *   1. Create a Google Sheet, then Extensions > Apps Script, and paste this file in.
 *   2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *   3. Copy the web app address (it ends in /exec) into DATA_ENDPOINT in index.html.
 *
 * The game sends one small JSON message per map. Sending the same map again replaces
 * its row, so retries never create duplicates. An "unfinished" message (the player hid
 * or closed the page part-way) never replaces a finished row.
 */

const SHEET_NAME = 'hedgeway';
const CELL_LIMIT = 45000;   // a Sheets cell holds at most 50,000 characters
const HEADER = [
  'row_id', 'received_at', 'status', 'participant_code', 'age_band', 'session_id', 'started_at', 'game_version',
  'level', 'flags', 'completed', 'map_study_s', 'walk_time_s', 'distance_cells', 'shortest_route_cells', 'path_ratio',
  'flag_times_s', 'leg_times_s', 'leg_distances_cells', 'leg_shortest_cells',
  'pointing_error_deg', 'pointing_abs_error_deg', 'pointing_time_s', 'pointing_true_bearing_deg', 'pointing_response_bearing_deg',
  'input', 'left_during', 'screen_px', 'trajectory', 'trajectory_2', 'trajectory_3'
];
const STATUS_COL = HEADER.indexOf('status') + 1;

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const text = e && e.postData && e.postData.contents;
    if (!text || text.length > 400000) return reply({ ok: false, error: 'empty or too large' });
    const d = JSON.parse(text);
    const r = d && d.record;
    if (!d || d.game !== 'hedgeway' || !r) return reply({ ok: false, error: 'not a hedgeway record' });
    if (!/^[A-Z0-9]{4,12}$/.test(String(d.session_id)) || !/^[\w-]{1,30}$/.test(String(r.level))) return reply({ ok: false, error: 'bad session or level id' });
    const status = ['complete', 'skipped', 'unfinished'].indexOf(d.status) >= 0 ? d.status : 'unfinished';

    const p = r.pointing || {};
    const path = JSON.stringify(Array.isArray(r.trajectory) ? r.trajectory : []);
    const rowId = d.session_id + '/' + r.level;
    const row = [
      rowId, new Date(), status, asText(d.participant_code, 60), asText(d.age_band, 20), asText(d.session_id, 12), asText(d.started_at, 40), asText(d.version, 20),
      r.level, num(r.flags), r.completed ? 1 : 0, num(r.map_study_s), num(r.walk_time_s), num(r.distance_cells), num(r.shortest_route_cells), num(r.path_ratio),
      list(r.flag_times_s), list(r.leg_times_s), list(r.leg_distances_cells), list(r.leg_shortest_cells),
      num(p.error_deg), num(p.abs_error_deg), num(p.time_s), num(p.true_bearing_deg), num(p.response_bearing_deg),
      asText(r.input, 40), asText(r.left_during, 20), list(d.screen_px, 'x'),
      path.slice(0, CELL_LIMIT), path.slice(CELL_LIMIT, 2 * CELL_LIMIT), path.slice(2 * CELL_LIMIT, 3 * CELL_LIMIT)
    ];

    lock.waitLock(20000);
    const sheet = getSheet();
    const last = sheet.getLastRow();
    const found = last > 1
      ? sheet.getRange(2, 1, last - 1, 1).createTextFinder(rowId).matchEntireCell(true).findNext()
      : null;
    if (found) {
      const was = String(sheet.getRange(found.getRow(), STATUS_COL).getValue());
      if (status === 'unfinished' && (was === 'complete' || was === 'skipped')) return reply({ ok: true, kept: 'finished row' });
      sheet.getRange(found.getRow(), 1, 1, row.length).setValues([row]);
    } else {
      sheet.appendRow(row);
    }
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

// Opening the web app address in a browser shows that it is alive.
function doGet() {
  return reply({ ok: true, service: 'hedgeway collector' });
}

function getSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADER);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Free text typed by a player: cut to length and forced to plain text, so it can never
// run as a formula and codes such as 007 keep their zeros.
function asText(v, max) {
  if (v === null || v === undefined || v === '') return '';
  return "'" + String(v).slice(0, max);
}
function num(v) {
  return typeof v === 'number' && isFinite(v) ? v : '';
}
function list(v, sep) {
  if (!Array.isArray(v) || !v.length) return '';
  return "'" + v.filter(function (x) { return typeof x === 'number' && isFinite(x); }).join(sep || ';');
}
function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
