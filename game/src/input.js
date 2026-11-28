// input.js — keyboard and mouse, one small class.
//
// Gobble Gauntlet is played with WASD / arrow keys or by holding the
// mouse (the turkey runs toward the pointer). Space flutter-dashes,
// Enter confirms screens, P pauses, M mutes, 1-5 pick stages and
// upgrades. The class only records state; main.js decides what it
// means each frame, and one-shot presses are consumed exactly once.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.pointer = { x: 0, y: 0, down: false, seen: false, clicked: false };
    this._onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
    this._onPointerMove = (e) => {
      const p = this.toGame(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.seen = true;
    };
    this._onPointerDown = (e) => {
      const p = this.toGame(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.down = true;
      this.pointer.seen = true;
      this.pointer.clicked = true;
    };
    this._onPointerUp = () => {
      this.pointer.down = false;
    };
    // Losing focus must not leave a key stuck down mid-run.
    this._onBlur = () => {
      this.keys.clear();
      this.pointer.down = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
  }

  // Pointer events arrive in CSS pixels; the game thinks in 960x640.
  toGame(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 960,
      y: ((e.clientY - rect.top) / rect.height) * 640,
    };
  }

  // Current run direction from the keyboard, or null when no key is held.
  keyVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  takePressed(key) {
    if (this.pressed.has(key)) {
      this.pressed.delete(key);
      return true;
    }
    return false;
  }

  takeClick() {
    if (this.pointer.clicked) {
      this.pointer.clicked = false;
      return true;
    }
    return false;
  }

  // Called once at the end of every frame so one-shots never linger.
  endFrame() {
    this.pressed.clear();
    this.pointer.clicked = false;
  }
}
