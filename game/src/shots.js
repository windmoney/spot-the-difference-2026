// ?shot=start|play|end (with &seed=N): stages one state of the round so a screenshot can show it.
// The state is set directly, with fixed times and no animation, and main.js paints it once.
//   start  nothing found, the timer at zero
//   play   three differences found, a hint ring on the next one, the keyboard cursor shown
//   end    every difference found, the end card over the pictures
(function () {
  'use strict';

  const SD = window.SpotDiff;
  const S = SD.state;

  /** Stages `name` on `game`. Returns false for a name it does not know. */
  function stage(name, game) {
    if (name === 'start') return true;

    if (name === 'play') {
      [0, 1, 2].forEach((id) => S.markFound(game, id));
      game.started = true;
      game.elapsed = 42.3;
      game.penalty = 2;
      const next = game.found.indexOf(false);
      game.hintId = next;
      game.hintTime = 2.2;
      const target = SD.puzzle.cellCentre(game.puzzle.diffs[next].cell);
      game.cursor = { x: target.x, y: target.y };
      game.keyboard = true;
      return true;
    }

    if (name === 'end') {
      game.found.forEach((_, id) => S.markFound(game, id));
      game.started = true;
      game.elapsed = 61.7;
      game.penalty = 4;
      game.done = true;
      return true;
    }

    return false;
  }

  SD.shots = Object.freeze({ stage });
})();
