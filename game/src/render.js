// Paints the two pictures, the finds, the hint, the cursor, the feedback effects and the end card
// on one canvas. Reads the game state and never changes it. Everything is flat fills and lines,
// drawn in code: no image, font file or sound.
(function () {
  'use strict';

  const SD = window.SpotDiff;
  const C = SD.config;

  const TAU = Math.PI * 2;
  const COLORS = {
    page: '#1d2433',
    label: '#e8ecf5',
    panel: '#f6f1e4',
    panelEdge: '#2b3345',
    outline: '#1c2233',
    found: '#1fa463',
    hint: '#ffc83d',
    hit: '#3ddc84',
    miss: '#e64a4a',
    cursorInk: '#111111',
  };

  /** Draws one object of a picture: its kind, centre, radius and colour. */
  function drawShape(ctx, s) {
    ctx.fillStyle = s.color;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2;
    const { cx, cy, r } = s;

    if (s.kind === 'flower') {
      // Five petals in the object's colour, and a pale centre.
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k * TAU) / 5;
        const px = cx + Math.cos(a) * r * 0.6;
        const py = cy + Math.sin(a) * r * 0.6;
        ctx.moveTo(px + r * 0.4, py);
        ctx.arc(px, py, r * 0.4, 0, TAU);
      }
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.32, 0, TAU);
      ctx.fillStyle = '#fff3c4';
      ctx.fill();
      ctx.stroke();
      return;
    }

    ctx.beginPath();
    if (s.kind === 'disc') {
      ctx.arc(cx, cy, r, 0, TAU);
    } else if (s.kind === 'box') {
      ctx.rect(cx - r, cy - r, r * 2, r * 2);
    } else if (s.kind === 'tri') {
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy + r * 0.8);
      ctx.lineTo(cx - r, cy + r * 0.8);
      ctx.closePath();
    } else if (s.kind === 'diamond') {
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
    } else if (s.kind === 'star') {
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = -Math.PI / 2 + (i * TAU) / 10;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
  }

  /** A circle around a find area, centred on it. */
  function areaCircle(rect) {
    return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, r: Math.max(rect.w, rect.h) / 2 + 6 };
  }

  /** The green marker for a found difference: a tinted disc, a ring and a tick badge. */
  function drawFound(ctx, rect) {
    const { x, y, r } = areaCircle(rect);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = 'rgba(31, 164, 99, 0.18)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = COLORS.found;
    ctx.stroke();

    const bx = x + r * 0.71;
    const by = y - r * 0.71;
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, TAU);
    ctx.fillStyle = COLORS.found;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - 5, by);
    ctx.lineTo(bx - 1.5, by + 4);
    ctx.lineTo(bx + 5, by - 4);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  /** The pulsing dashed ring that shows where the hint points. */
  function drawHint(ctx, rect, hintTime) {
    const { x, y, r } = areaCircle(rect);
    const alpha = 0.55 + 0.45 * Math.abs(Math.sin(hintTime * 9));
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, TAU);
    ctx.setLineDash([10, 7]);
    ctx.lineWidth = 5;
    ctx.strokeStyle = `rgba(255, 200, 61, ${alpha.toFixed(3)})`;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /** The keyboard cursor: a white crosshair with a dark edge, so it shows on any colour. */
  function drawCursor(ctx, cursor) {
    const { x, y } = cursor;
    const arm = 20;
    for (const [width, colour] of [[5, COLORS.cursorInk], [2, '#ffffff']]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, TAU);
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm);
      ctx.lineTo(x, y + arm);
      ctx.stroke();
    }
  }

  /**
   * Feedback effects, each with its age `t` and length `dur` in seconds. A 'hit' flashes and
   * bursts on both pictures (they are the same place); a 'miss' flashes its own picture and
   * draws a red cross at the pick.
   */
  function drawEffects(ctx, effects, side) {
    for (const e of effects) {
      const p = Math.min(1, e.t / e.dur);
      const alpha = 1 - p;
      if (e.type === 'hit') {
        ctx.fillStyle = `rgba(61, 220, 132, ${(0.5 * alpha).toFixed(3)})`;
        ctx.fillRect(e.rect.x, e.rect.y, e.rect.w, e.rect.h);
        const c = areaCircle(e.rect);
        ctx.fillStyle = `rgba(61, 220, 132, ${alpha.toFixed(3)})`;
        for (let k = 0; k < 8; k++) {
          const a = (k * TAU) / 8;
          const d = c.r * (0.3 + 1.2 * p);
          ctx.beginPath();
          ctx.arc(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, 2 + 3 * alpha, 0, TAU);
          ctx.fill();
        }
      } else if (e.type === 'miss' && e.side === side) {
        ctx.fillStyle = `rgba(230, 74, 74, ${(0.28 * alpha).toFixed(3)})`;
        ctx.fillRect(0, 0, C.PANEL_W, C.PANEL_H);
        const arm = 14;
        ctx.lineCap = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = `rgba(230, 74, 74, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(e.x - arm, e.y - arm);
        ctx.lineTo(e.x + arm, e.y + arm);
        ctx.moveTo(e.x + arm, e.y - arm);
        ctx.lineTo(e.x - arm, e.y + arm);
        ctx.stroke();
        ctx.lineCap = 'butt';
      }
    }
  }

  /** One picture: its panel, its objects, then the finds, hint, cursor and effects over them. */
  function drawPanel(ctx, game, side, effects) {
    const puzzle = game.puzzle;
    const shapes = side === 'left' ? puzzle.left : puzzle.right;
    ctx.fillStyle = COLORS.panel;
    ctx.fillRect(0, 0, C.PANEL_W, C.PANEL_H);
    for (const s of shapes) drawShape(ctx, s);

    puzzle.diffs.forEach((d) => {
      if (game.found[d.id]) drawFound(ctx, d.rect);
    });
    if (game.hintTime > 0 && game.hintId >= 0 && !game.found[game.hintId]) {
      drawHint(ctx, puzzle.diffs[game.hintId].rect, game.hintTime);
    }
    if (side === 'right' && game.keyboard && !game.done) drawCursor(ctx, game.cursor);
    drawEffects(ctx, effects, side);

    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.strokeRect(1, 1, C.PANEL_W - 2, C.PANEL_H - 2);
  }

  /** The end card, drawn over both pictures once every difference is found. */
  function drawEndCard(ctx, game) {
    const W = C.LOGICAL_W;
    const H = C.LOGICAL_H;
    ctx.fillStyle = 'rgba(12, 15, 24, 0.62)';
    ctx.fillRect(0, 0, W, H);

    const w = 560;
    const h = 210;
    const x = (W - w) / 2;
    const y = (H - h) / 2;
    ctx.beginPath();
    ctx.moveTo(x + 18, y);
    ctx.arcTo(x + w, y, x + w, y + h, 18);
    ctx.arcTo(x + w, y + h, x, y + h, 18);
    ctx.arcTo(x, y + h, x, y, 18);
    ctx.arcTo(x, y, x + w, y, 18);
    ctx.closePath();
    ctx.fillStyle = '#fff8e6';
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.page;
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText('All differences found!', W / 2, y + 66);
    ctx.font = '600 26px system-ui, sans-serif';
    ctx.fillText(`Time ${SD.state.formatTime(SD.state.displayTime(game))}`, W / 2, y + 118);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Includes ${Math.round(game.penalty)} s of penalties. Press R to play again.`, W / 2, y + 164);
  }

  /** Builds the renderer for `canvas`: sizes its backing store and returns { draw(game, effects) }. */
  function create(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(C.LOGICAL_W * dpr);
    canvas.height = Math.round(C.LOGICAL_H * dpr);
    const ctx = canvas.getContext('2d');

    function draw(game, effects) {
      ctx.setTransform(canvas.width / C.LOGICAL_W, 0, 0, canvas.height / C.LOGICAL_H, 0, 0);
      ctx.fillStyle = COLORS.page;
      ctx.fillRect(0, 0, C.LOGICAL_W, C.LOGICAL_H);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.label;
      ctx.font = '600 20px system-ui, sans-serif';
      ctx.fillText('Original', C.LEFT_X, C.PANEL_TOP / 2);
      ctx.fillText('Find the differences here', C.RIGHT_X, C.PANEL_TOP / 2);

      ctx.save();
      ctx.translate(C.LEFT_X, C.PANEL_TOP);
      drawPanel(ctx, game, 'left', effects);
      ctx.restore();

      ctx.save();
      ctx.translate(C.RIGHT_X, C.PANEL_TOP);
      drawPanel(ctx, game, 'right', effects);
      ctx.restore();

      if (game.done) drawEndCard(ctx, game);
    }

    return { draw };
  }

  SD.render = Object.freeze({ create });
})();
