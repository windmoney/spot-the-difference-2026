// Turns mouse, touch and keyboard input into game actions. It knows the keys, not the rules:
// main.js decides what each action does.
(function () {
  'use strict';

  const SD = window.SpotDiff;
  const C = SD.config;

  /** The action a key means, or null. Tab and arrows are captured, so the page keeps focus on the game. */
  function actionFor(e) {
    switch (e.key) {
      case 'ArrowLeft': return { name: 'move', dx: -1, dy: 0, big: e.shiftKey };
      case 'ArrowRight': return { name: 'move', dx: 1, dy: 0, big: e.shiftKey };
      case 'ArrowUp': return { name: 'move', dx: 0, dy: -1, big: e.shiftKey };
      case 'ArrowDown': return { name: 'move', dx: 0, dy: 1, big: e.shiftKey };
      case 'Tab': return { name: 'cycle', step: e.shiftKey ? -1 : 1 };
      case 'Enter':
      case ' ':
      case 'Spacebar': return { name: 'pick' };
      case 'h':
      case 'H': return { name: 'hint' };
      case 'r':
      case 'R': return { name: 'restart' };
      default: return null;
    }
  }

  /** A pointer position in the canvas's logical coordinates (what the game draws in). */
  function logicalPoint(canvas, e) {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - box.left) * C.LOGICAL_W) / box.width,
      y: ((e.clientY - box.top) * C.LOGICAL_H) / box.height,
    };
  }

  /**
   * Connects input to `handlers`: pointer(x, y) for a press on the canvas, mouseMoved() when the
   * mouse moves over it, and key(action) for a game key (see actionFor). Keys with Ctrl, Meta or
   * Alt are left to the browser.
   */
  function attach(canvas, handlers) {
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      const p = logicalPoint(canvas, e);
      handlers.pointer(p.x, p.y);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') handlers.mouseMoved();
    });

    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const action = actionFor(e);
      if (action === null) return;
      e.preventDefault();
      if (!e.repeat || action.name === 'move' || action.name === 'cycle') handlers.key(action);
    });
  }

  SD.input = Object.freeze({ attach, actionFor });
})();
