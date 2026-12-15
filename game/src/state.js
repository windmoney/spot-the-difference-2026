// The round's rules and clock: which differences are found, the penalties, the timer, the hint
// and the keyboard cursor. Pure logic, no DOM, so the same calls work in the game and in shots.
(function () {
  'use strict';

  const SD = window.SpotDiff;
  const C = SD.config;

  /** A fresh round on `puzzle`: nothing found, the timer not yet started. */
  function createGame(puzzle) {
    const first = SD.puzzle.cellCentre(0);
    const total = puzzle.diffs.length;
    return {
      puzzle,
      total,
      found: puzzle.diffs.map(() => false),
      remaining: total,
      elapsed: 0, // seconds of play
      penalty: 0, // seconds added for wrong picks and hints
      started: false, // the timer runs from the first pick or hint
      done: false,
      hintId: -1,
      hintTime: 0, // seconds left to show the hint ring
      cell: 0, // the grid cell the Tab key last moved the cursor to
      cursor: { x: first.x, y: first.y }, // in the right picture's coordinates
      keyboard: false, // the cursor is drawn only once the keyboard has been used
    };
  }

  /** The id of the difference whose find area holds (x, y), or -1. */
  function diffAt(puzzle, x, y) {
    for (const d of puzzle.diffs) {
      const r = d.rect;
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return d.id;
    }
    return -1;
  }

  /** Marks difference `id` found; true when that changed anything. Finishes the round on the last one. */
  function markFound(game, id) {
    if (game.found[id]) return false;
    game.found[id] = true;
    game.remaining -= 1;
    if (game.hintId === id) game.hintTime = 0;
    if (game.remaining === 0) game.done = true;
    return true;
  }

  /**
   * A pick at (x, y) in one picture's coordinates. Returns { kind, ... }:
   * 'hit' (a new find, with its id and rect), 'repeat' (an area already found, no penalty),
   * 'miss' (a penalty), or 'ignored' (the round is over).
   */
  function pick(game, x, y) {
    if (game.done) return { kind: 'ignored' };
    game.started = true;
    const id = diffAt(game.puzzle, x, y);
    if (id >= 0) {
      if (game.found[id]) return { kind: 'repeat', id };
      markFound(game, id);
      return { kind: 'hit', id, rect: game.puzzle.diffs[id].rect };
    }
    game.penalty += C.MISS_PENALTY;
    return { kind: 'miss', x, y };
  }

  /**
   * Shows where the lowest-numbered unfound difference is. It costs HINT_PENALTY seconds, but
   * asking again while the ring is still showing is free. Returns that difference, or null.
   */
  function hint(game) {
    if (game.done) return null;
    game.started = true;
    if (game.hintTime > 0 && game.hintId >= 0) return game.puzzle.diffs[game.hintId];
    const next = game.found.indexOf(false);
    if (next < 0) return null;
    game.hintId = next;
    game.hintTime = C.HINT_SHOW;
    game.penalty += C.HINT_PENALTY;
    return game.puzzle.diffs[next];
  }

  /** Advances the clock and the hint ring by `dt` seconds. */
  function tick(game, dt) {
    if (game.started && !game.done) game.elapsed += dt;
    if (game.hintTime > 0) game.hintTime = Math.max(0, game.hintTime - dt);
  }

  /** Moves the cursor by (dx, dy) logical pixels, kept inside the picture. */
  function moveCursor(game, dx, dy) {
    game.cursor.x = Math.min(C.PANEL_W - 1, Math.max(0, game.cursor.x + dx));
    game.cursor.y = Math.min(C.PANEL_H - 1, Math.max(0, game.cursor.y + dy));
    game.keyboard = true;
  }

  /** Jumps the cursor to the next (step 1) or previous (step -1) grid cell's centre, wrapping. */
  function cycleCursor(game, step) {
    const count = C.COLS * C.ROWS;
    game.cell = (game.cell + step + count) % count;
    const c = SD.puzzle.cellCentre(game.cell);
    game.cursor = { x: c.x, y: c.y };
    game.keyboard = true;
  }

  /** The score the timer shows: play time plus every penalty, in seconds. */
  function displayTime(game) {
    return game.elapsed + game.penalty;
  }

  /** Seconds as mm:ss.t (tenths). */
  function formatTime(seconds) {
    const tenths = Math.floor(seconds * 10 + 1e-9);
    const minutes = Math.floor(tenths / 600);
    const secs = Math.floor(tenths / 10) % 60;
    const pad2 = (n) => String(n).padStart(2, '0');
    return `${pad2(minutes)}:${pad2(secs)}.${tenths % 10}`;
  }

  SD.state = Object.freeze({
    createGame,
    diffAt,
    markFound,
    pick,
    hint,
    tick,
    moveCursor,
    cycleCursor,
    displayTime,
    formatTime,
  });
})();
