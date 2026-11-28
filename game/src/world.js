// world.js — the small geometry kit every actor shares.
//
// Circles for bodies, rectangles for furniture. Collision is resolved
// by pushing the circle out of each rectangle it overlaps, sight is a
// segment test against the tall rectangles, and hide zones are plain
// point-in-rectangle checks. Nothing here knows about screens or
// scoring; actors.js and main.js build the game on top of it.

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Push a circle out of every solid rectangle it overlaps, twice, so a
// corner between two rectangles still settles. Returns the new spot.
export function collideCircle(x, y, r, solids) {
  for (let pass = 0; pass < 2; pass++) {
    for (const s of solids) {
      const nx = clamp(x, s.x, s.x + s.w);
      const ny = clamp(y, s.y, s.y + s.h);
      const dx = x - nx;
      const dy = y - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 0.0001) {
        const d = Math.sqrt(d2);
        x = nx + (dx / d) * r;
        y = ny + (dy / d) * r;
      } else {
        // Center inside the rectangle: leave by the nearest edge.
        const left = x - s.x;
        const right = s.x + s.w - x;
        const top = y - s.y;
        const bottom = s.y + s.h - y;
        const m = Math.min(left, right, top, bottom);
        if (m === left) x = s.x - r;
        else if (m === right) x = s.x + s.w + r;
        else if (m === top) y = s.y - r;
        else y = s.y + s.h + r;
      }
    }
  }
  return { x, y };
}

export function clampToArena(x, y, r, arena) {
  return {
    x: clamp(x, arena.x + r, arena.x + arena.w - r),
    y: clamp(y, arena.y + r, arena.y + arena.h - r),
  };
}

// Does the segment a->b cross this rectangle? (Liang-Barsky clip.)
function segmentHitsRect(ax, ay, bx, by, rect) {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  const edges = [
    [-dx, ax - rect.x],
    [dx, rect.x + rect.w - ax],
    [-dy, ay - rect.y],
    [dy, rect.y + rect.h - ay],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return true;
}

// Line of sight between two points, blocked by tall furniture only.
export function hasLineOfSight(from, to, blockers) {
  for (const b of blockers) {
    if (segmentHitsRect(from.x, from.y, to.x, to.y, b)) return false;
  }
  return true;
}

// Does a circle touch this rectangle? Used for the escape gate, so
// brushing the gateposts with a wing still counts as through.
export function circleRectOverlap(x, y, r, rect) {
  const nx = clamp(x, rect.x, rect.x + rect.w);
  const ny = clamp(y, rect.y, rect.y + rect.h);
  return Math.hypot(x - nx, y - ny) <= r;
}

export function pointInRects(x, y, rects, margin = 0) {
  for (const r of rects) {
    if (x >= r.x - margin && x <= r.x + r.w + margin && y >= r.y - margin && y <= r.y + r.h + margin) {
      return true;
    }
  }
  return false;
}

// A point is usable for a pickup when it sits inside the arena and
// clear of every solid by the pickup's own radius.
export function pointIsFree(x, y, r, solids, arena) {
  if (x < arena.x + r || x > arena.x + arena.w - r || y < arena.y + r || y > arena.y + arena.h - r) {
    return false;
  }
  for (const s of solids) {
    const nx = clamp(x, s.x, s.x + s.w);
    const ny = clamp(y, s.y, s.y + s.h);
    if (Math.hypot(x - nx, y - ny) < r) return false;
  }
  return true;
}
