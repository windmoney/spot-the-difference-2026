// Shared constants for the spot-the-difference game. Classic script: it adds one namespace,
// window.SpotDiff, that the other files in game/src/ read. Nothing here touches the DOM.
(function () {
  'use strict';

  const SD = (window.SpotDiff = window.SpotDiff || {});

  // The canvas is one fixed logical size; it is scaled by CSS and backed by devicePixelRatio.
  const PANEL_W = 606; // a picture: COLS cells of CELL_W
  const PANEL_H = 600; // ROWS cells of CELL_H
  const PANEL_TOP = 44; // room above the pictures for their labels
  const GUTTER = 40;
  const MARGIN_X = 14;

  const base = {
    LOGICAL_W: 1280,
    LOGICAL_H: 664,
    PANEL_W,
    PANEL_H,
    PANEL_TOP,
    GUTTER,
    MARGIN_X,
    LEFT_X: MARGIN_X,
    RIGHT_X: MARGIN_X + PANEL_W + GUTTER,

    // Each picture is a grid of objects, at most one per cell, so objects never overlap.
    COLS: 6,
    ROWS: 5,
    CELL_W: 101,
    CELL_H: 120,
    EMPTY_CELLS: 4, // cells left empty in the original; 'added' differences go in these

    // Objects: radius 22 to 30 px, centre jittered by up to 6 px inside its cell.
    KINDS: ['disc', 'box', 'tri', 'diamond', 'star', 'flower'],
    PALETTE: ['#e4572e', '#29335c', '#f3a712', '#4f9d69', '#7b6cf6', '#2ec4b6', '#ef476f', '#8d5524'],

    // The differences, one per entry, each in its own cell: 7 in all, shuffled per seed.
    DIFF_PLAN: ['added', 'added', 'missing', 'colour', 'colour', 'moved', 'resized'],
    MOVE_PX: 12, // a 'moved' object shifts this far sideways
    RESIZE_FACTOR: 0.55, // a 'resized' object keeps this fraction of its radius
    DIFF_PAD: 6, // a find counts this far outside the changed area

    // Scoring and timing, in seconds.
    MISS_PENALTY: 2,
    HINT_PENALTY: 5,
    HINT_SHOW: 3,

    // Cursor steps in logical pixels (Shift for the large step).
    CURSOR_STEP: 10,
    CURSOR_STEP_BIG: 40,
  };

  SD.config = Object.freeze(base);
})();
