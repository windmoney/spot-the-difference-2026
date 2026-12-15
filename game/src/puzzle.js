// Builds a puzzle from a seed: an original picture (a grid of coloured shapes, some cells left
// empty) and a right-hand picture copied from it with one change per difference. Pure data, no DOM.
//
// Every difference sits in its own grid cell, so their find areas never overlap. Coordinates are
// local to a picture: (0,0) is its top-left corner, and the same point means the same place in both.
(function () {
  'use strict';

  const SD = window.SpotDiff;
  const C = SD.config;
  const { createRandom } = SD.random;

  /** The centre of grid cell `cell` (0 is top-left, read left to right, then down). */
  function cellCentre(cell) {
    return {
      x: (cell % C.COLS) * C.CELL_W + C.CELL_W / 2,
      y: Math.floor(cell / C.COLS) * C.CELL_H + C.CELL_H / 2,
    };
  }

  function makeShape(rng, cell) {
    const c = cellCentre(cell);
    return {
      id: cell,
      kind: rng.pick(C.KINDS),
      cx: c.x + rng.int(-6, 6),
      cy: c.y + rng.int(-6, 6),
      r: rng.int(22, 30),
      color: rng.pick(C.PALETTE),
    };
  }

  function bounds(s) {
    return { x: s.cx - s.r, y: s.cy - s.r, w: s.r * 2, h: s.r * 2 };
  }

  function unite(a, b) {
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    const x2 = Math.max(a.x + a.w, b.x + b.w);
    const y2 = Math.max(a.y + a.h, b.y + b.h);
    return { x, y, w: x2 - x, h: y2 - y };
  }

  /** The find area: the changed bounds, grown by DIFF_PAD and kept inside the picture. */
  function pad(r) {
    const x = Math.max(0, r.x - C.DIFF_PAD);
    const y = Math.max(0, r.y - C.DIFF_PAD);
    const x2 = Math.min(C.PANEL_W, r.x + r.w + C.DIFF_PAD);
    const y2 = Math.min(C.PANEL_H, r.y + r.h + C.DIFF_PAD);
    return { x, y, w: x2 - x, h: y2 - y };
  }

  /**
   * The puzzle for `seed`: { seed, width, height, left, right, diffs }. `left` and `right` are the
   * shapes of each picture ({ id, kind, cx, cy, r, color }, id = grid cell); `diffs[i]` has
   * { id: i, kind, cell, rect } where rect is the area a click must land in to count.
   */
  function generate(seed) {
    const rng = createRandom(seed);
    const cellCount = C.COLS * C.ROWS;
    const cells = Array.from({ length: cellCount }, (_, i) => i);
    const emptyCells = rng.shuffle(cells).slice(0, C.EMPTY_CELLS);

    const left = [];
    for (const cell of cells) {
      if (!emptyCells.includes(cell)) left.push(makeShape(rng, cell));
    }
    const leftById = new Map(left.map((s) => [s.id, s]));

    const adds = C.DIFF_PLAN.filter((kind) => kind === 'added').length;
    if (emptyCells.length < adds) throw new Error('puzzle: not enough empty cells for the added differences');

    const right = new Map(left.map((s) => [s.id, { ...s }]));
    const freeEmpty = rng.shuffle(emptyCells);
    const freeFilled = rng.shuffle(left.map((s) => s.id));
    const plan = rng.shuffle(C.DIFF_PLAN);
    const diffs = [];

    plan.forEach((kind, id) => {
      if (kind === 'added') {
        const cell = freeEmpty.pop();
        const shape = makeShape(rng, cell);
        right.set(cell, shape);
        diffs.push({ id, kind, cell, rect: pad(bounds(shape)) });
        return;
      }

      const cell = freeFilled.pop();
      const before = leftById.get(cell);
      const after = right.get(cell);
      let area;
      if (kind === 'missing') {
        right.delete(cell);
        area = bounds(before);
      } else if (kind === 'colour') {
        after.color = rng.pick(C.PALETTE.filter((colour) => colour !== before.color));
        area = bounds(before);
      } else if (kind === 'moved') {
        after.cx += rng.sign() * C.MOVE_PX;
        area = unite(bounds(before), bounds(after));
      } else if (kind === 'resized') {
        after.r = Math.round(before.r * C.RESIZE_FACTOR);
        area = bounds(before);
      } else {
        throw new Error(`puzzle: unknown difference kind ${kind}`);
      }
      diffs.push({ id, kind, cell, rect: pad(area) });
    });

    const rightShapes = [...right.values()].sort((a, b) => a.id - b.id);
    return { seed, width: C.PANEL_W, height: C.PANEL_H, left, right: rightShapes, diffs };
  }

  SD.puzzle = Object.freeze({ generate, cellCentre });
})();
