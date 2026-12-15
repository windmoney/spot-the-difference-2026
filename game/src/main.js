// Boot and the loop. The page reads ?seed=N (the puzzle; a random one when absent) and
// ?shot=start|play|end (a staged state for a screenshot, painted once, see shots.js).
// Otherwise the loop runs: input becomes actions, the state advances, effects age and the
// renderer paints. Each round is a fresh state on the same puzzle, so Restart replays it.
(function () {
  'use strict';

  const SD = window.SpotDiff;
  const C = SD.config;
  const S = SD.state;

  const MAX_FRAME = 0.1; // seconds: a stalled tab does not jump the clock
  const HIT_TIME = 0.7;
  const MISS_TIME = 0.5;

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
  const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1000000) + 1;

  const canvas = document.getElementById('game');
  const counterEl = document.getElementById('counter');
  const timerEl = document.getElementById('timer');
  const seedEl = document.getElementById('seed');
  const hintBtn = document.getElementById('hint');
  const restartBtn = document.getElementById('restart');
  const statusEl = document.getElementById('status');

  const puzzle = SD.puzzle.generate(seed);
  const renderer = SD.render.create(canvas);
  let game = S.createGame(puzzle);
  let effects = [];
  let lastShown = { counter: '', timer: '' };

  seedEl.textContent = `Seed ${seed}`;

  function announce(text) {
    statusEl.textContent = text;
  }

  /** The DOM readouts: only touched when their text changes. */
  function updateReadouts() {
    const counter = `Differences left: ${game.remaining} of ${game.total}`;
    if (counter !== lastShown.counter) {
      counterEl.textContent = counter;
      lastShown.counter = counter;
    }
    const timer = `Time ${S.formatTime(S.displayTime(game))}`;
    if (timer !== lastShown.timer) {
      timerEl.textContent = timer;
      lastShown.timer = timer;
    }
  }

  function restart() {
    game = S.createGame(puzzle);
    effects = [];
    announce(`New round on seed ${seed}. ${game.total} differences to find.`);
  }

  /** Acts on a result from state.pick and adds the matching feedback. */
  function handlePick(result, side, x, y) {
    if (result.kind === 'hit') {
      effects.push({ type: 'hit', rect: result.rect, t: 0, dur: HIT_TIME });
      if (game.done) {
        announce(`All ${game.total} differences found in ${S.formatTime(S.displayTime(game))}.`);
      } else {
        announce(`Found one. ${game.remaining} left.`);
      }
    } else if (result.kind === 'miss') {
      effects.push({ type: 'miss', side, x, y, t: 0, dur: MISS_TIME });
      announce(`No difference there. ${C.MISS_PENALTY} seconds added.`);
    } else if (result.kind === 'repeat') {
      announce('That one is already found.');
    }
  }

  /** A press at a point of the canvas: it counts on either picture, the same place on both. */
  function onPointer(x, y) {
    game.keyboard = false;
    const side = pictureAt(x, y);
    if (side === null) return;
    const local = side.local;
    handlePick(S.pick(game, local.x, local.y), side.name, local.x, local.y);
  }

  /** Which picture a canvas point is over, and the point in its own coordinates; null in the gaps. */
  function pictureAt(x, y) {
    const y0 = C.PANEL_TOP;
    if (y < y0 || y >= y0 + C.PANEL_H) return null;
    for (const [name, x0] of [['left', C.LEFT_X], ['right', C.RIGHT_X]]) {
      if (x >= x0 && x < x0 + C.PANEL_W) return { name, local: { x: x - x0, y: y - y0 } };
    }
    return null;
  }

  function onKey(action) {
    if (action.name === 'move') {
      const step = action.big ? C.CURSOR_STEP_BIG : C.CURSOR_STEP;
      S.moveCursor(game, action.dx * step, action.dy * step);
    } else if (action.name === 'cycle') {
      S.cycleCursor(game, action.step);
    } else if (action.name === 'pick') {
      game.keyboard = true;
      handlePick(S.pick(game, game.cursor.x, game.cursor.y), 'right', game.cursor.x, game.cursor.y);
    } else if (action.name === 'hint') {
      showHint();
    } else if (action.name === 'restart') {
      restart();
    }
  }

  function showHint() {
    const d = S.hint(game);
    if (d === null) return;
    announce('Hint: look inside the dashed ring.');
  }

  if (shot !== null) {
    if (!SD.shots.stage(shot, game)) {
      announce(`Unknown shot "${shot}".`);
    }
    renderer.draw(game, effects);
    updateReadouts();
    window.__shotReady = true;
  } else {
    SD.input.attach(canvas, {
      pointer: onPointer,
      mouseMoved: () => {
        game.keyboard = false;
      },
      key: onKey,
    });
    hintBtn.addEventListener('click', () => {
      hintBtn.blur();
      game.keyboard = false;
      showHint();
    });
    restartBtn.addEventListener('click', () => {
      restartBtn.blur();
      restart();
    });

    let last = performance.now();
    function frame(now) {
      const dt = Math.min(MAX_FRAME, (now - last) / 1000);
      last = now;
      S.tick(game, dt);
      for (const e of effects) e.t += dt;
      effects = effects.filter((e) => e.t < e.dur);
      renderer.draw(game, effects);
      updateReadouts();
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
    announce(`Seed ${seed}: ${game.total} differences. Click or tap one in the right picture, or use the keys.`);
  }
})();
