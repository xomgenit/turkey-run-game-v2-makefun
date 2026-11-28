// actors.js — who lives in the arena, and how the chasers think.
//
// The turkey is the player. The farmer patrols his stage, chases on
// sight, searches the last place he saw feathers, and tries to cut
// the turkey off at the gate when it opens. Biscuit the dog follows
// the scent trail instead of sight, so hiding in corn fools the
// farmer but only slows the dog. Falling carving knives are telegraphed
// hazards: a red ring warns, the knife drops, then it sticks.

import { ARENA, sightBlockers, movementSolids } from './stages.js';
import { clamp, distance, collideCircle, clampToArena, hasLineOfSight, pointInRects, pointIsFree } from './world.js';

export const TURKEY_RADIUS = 22;
export const FARMER_RADIUS = 20;
export const DOG_RADIUS = 16;
export const SIGHT_RANGE = 280;
export const DOG_SNIFF_RANGE = 340;

export function makeTurkey(start) {
  return {
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    face: 1,
    feathers: 3,
    dashCharge: 1,
    dashTime: 0,
    invuln: 0,
    boostTime: 0,
    hidden: false,
    distanceRun: 0,
    runPhase: 0,
    scent: [],
    scentTimer: 0,
  };
}

export function makeFarmer(start, stage) {
  return {
    x: start.x,
    y: start.y,
    face: -1,
    mode: 'patrol',
    patrolIndex: 0,
    patrol: stage.patrol,
    lastSeen: null,
    searchTimer: 0,
    seesTurkey: false,
    spotFlash: 0,
    runPhase: 0,
    knifeTimer: 2,
    throwCooldown: 0,
  };
}

export function makeDog(start) {
  if (!start) return null;
  return {
    x: start.x,
    y: start.y,
    face: 1,
    mode: 'sniff',
    target: null,
    barkTimer: 0,
    runPhase: 0,
    seesTurkey: false,
  };
}

// Scatter corn, golden feathers and pies on free floor, away from the
// starts and the gate so every stage asks for a real run.
export function scatterPickups(stage, rng) {
  const solids = movementSolids(stage);
  const pickups = [];
  const keepOut = [stage.turkeyStart, stage.farmerStart, ...(stage.dogStart ? [stage.dogStart] : [])];
  function place(kind, count) {
    let guard = 0;
    let placed = 0;
    while (placed < count && guard < 600) {
      guard++;
      const x = rng.range(ARENA.x + 40, ARENA.x + ARENA.w - 40);
      const y = rng.range(ARENA.y + 40, ARENA.y + ARENA.h - 40);
      if (!pointIsFree(x, y, 20, solids, ARENA)) continue;
      if (pointInRects(x, y, stage.hotZones, 24)) continue;
      let ok = true;
      for (const k of keepOut) if (Math.hypot(x - k.x, y - k.y) < 110) ok = false;
      const g = stage.gate;
      if (Math.hypot(x - (g.x + g.w / 2), y - (g.y + g.h / 2)) < 90) ok = false;
      for (const p of pickups) if (Math.hypot(x - p.x, y - p.y) < 56) ok = false;
      if (!ok) continue;
      pickups.push({ kind, x, y, bob: rng.range(0, Math.PI * 2), taken: false });
      placed++;
    }
  }
  place('corn', stage.cornTotal);
  place('feather', stage.featherTotal);
  place('pie', stage.pieTotal);
  return pickups;
}

export function makeKnife(x, y) {
  return { x, y, phase: 'warn', t: 0, warnTime: 0.85, fallTime: 0.16, stickTime: 1.4 };
}

export function updateKnife(knife, dt) {
  knife.t += dt;
  if (knife.phase === 'warn' && knife.t >= knife.warnTime) {
    knife.phase = 'fall';
    knife.t = 0;
  } else if (knife.phase === 'fall' && knife.t >= knife.fallTime) {
    knife.phase = 'stuck';
    knife.t = 0;
  } else if (knife.phase === 'stuck' && knife.t >= knife.stickTime) {
    knife.phase = 'gone';
  }
  return knife.phase !== 'gone';
}

// Move a body toward a target at a speed, sliding around furniture.
export function steerToward(body, target, speed, dt, solids, radius) {
  const dx = target.x - body.x;
  const dy = target.y - body.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return true;
  const step = Math.min(d, speed * dt);
  let nx = body.x + (dx / d) * step;
  let ny = body.y + (dy / d) * step;
  const solved = collideCircle(nx, ny, radius, solids);
  nx = solved.x;
  ny = solved.y;
  const clamped = clampToArena(nx, ny, radius, ARENA);
  body.x = clamped.x;
  body.y = clamped.y;
  if (dx !== 0) body.face = dx > 0 ? 1 : -1;
  body.runPhase += dt * (speed > 160 ? 13 : 9);
  return d <= Math.max(10, step + 2);
}

// Can the farmer see the turkey right now? Range, sight line, hiding.
export function farmerSees(farmer, turkey, stage, sightScale = 1) {
  const d = distance(farmer, turkey);
  if (d > SIGHT_RANGE * sightScale) return false;
  if (turkey.hidden && d > 70) return false;
  return hasLineOfSight(farmer, turkey, sightBlockers(stage));
}

// The farmer's brain: patrol -> chase -> search -> guard the gate.
export function updateFarmer(farmer, turkey, stage, dt, gateOpen, sightScale = 1) {
  const solids = movementSolids(stage);
  const sees = farmerSees(farmer, turkey, stage, sightScale);
  farmer.seesTurkey = sees;
  if (farmer.spotFlash > 0) farmer.spotFlash -= dt;
  if (farmer.throwCooldown > 0) farmer.throwCooldown -= dt;

  if (sees) {
    if (farmer.mode !== 'chase') farmer.spotFlash = 0.6;
    farmer.mode = 'chase';
    farmer.lastSeen = { x: turkey.x, y: turkey.y };
    farmer.searchTimer = 0;
  }

  if (farmer.mode === 'chase') {
    if (!sees) {
      farmer.mode = 'search';
      farmer.searchTimer = 2.6;
    } else {
      // Cut the corner: aim a little ahead of the turkey's run.
      const lead = {
        x: turkey.x + turkey.vx * 0.22,
        y: turkey.y + turkey.vy * 0.22,
      };
      steerToward(farmer, lead, stage.chaseSpeed, dt, solids, FARMER_RADIUS);
      return;
    }
  }

  if (farmer.mode === 'search') {
    farmer.searchTimer -= dt;
    const target = farmer.lastSeen || farmer.patrol[farmer.patrolIndex];
    const arrived = steerToward(farmer, target, stage.farmerSpeed * 1.15, dt, solids, FARMER_RADIUS);
    if (arrived || farmer.searchTimer <= 0) {
      farmer.mode = gateOpen ? 'guard' : 'patrol';
      farmer.lastSeen = null;
    }
    return;
  }

  if (farmer.mode === 'guard' && gateOpen) {
    const g = stage.gate;
    const post = { x: g.x + g.w / 2, y: g.y + g.h + 46 };
    steerToward(farmer, post, stage.farmerSpeed * 1.2, dt, solids, FARMER_RADIUS);
    return;
  }

  // Patrol: walk the stage's loop, pausing a beat at each point.
  farmer.mode = 'patrol';
  const point = farmer.patrol[farmer.patrolIndex % farmer.patrol.length];
  if (steerToward(farmer, point, stage.farmerSpeed, dt, solids, FARMER_RADIUS)) {
    farmer.patrolIndex++;
  }
}

// Biscuit follows the scent trail the turkey drops while running.
// Hiding does not erase scent, but a hidden turkey drops none. The
// wander pick uses the run's seeded rng so runs stay reproducible.
export function updateDog(dog, turkey, stage, dt, rng) {
  if (!dog) return;
  const solids = movementSolids(stage);
  if (dog.barkTimer > 0) dog.barkTimer -= dt;
  const d = distance(dog, turkey);
  dog.seesTurkey = d < 150 && hasLineOfSight(dog, turkey, sightBlockers(stage));

  let target = null;
  if (dog.seesTurkey) {
    target = { x: turkey.x, y: turkey.y };
    dog.mode = 'chase';
  } else if (turkey.scent.length > 0 && d < DOG_SNIFF_RANGE + 220) {
    // Follow the oldest scent point still ahead of the dog.
    target = turkey.scent[0];
    dog.mode = 'sniff';
    if (Math.hypot(dog.x - target.x, dog.y - target.y) < 26) turkey.scent.shift();
  } else {
    dog.mode = 'wander';
    if (!dog.target || Math.hypot(dog.x - dog.target.x, dog.y - dog.target.y) < 20) {
      const p = rng ? rng.pick(stage.patrol) : stage.patrol[0];
      dog.target = { x: p.x, y: p.y };
    }
    target = dog.target;
  }
  const speed = dog.mode === 'chase' ? stage.dogSpeed * 1.18 : stage.dogSpeed;
  steerToward(dog, target, speed, dt, solids, DOG_RADIUS);
}

// Drop a scent crumb every so often while the turkey runs in the open.
export function dropScent(turkey, dt) {
  turkey.scentTimer -= dt;
  if (turkey.scentTimer <= 0 && !turkey.hidden) {
    turkey.scentTimer = 0.45;
    turkey.scent.push({ x: turkey.x, y: turkey.y });
    if (turkey.scent.length > 26) turkey.scent.shift();
  }
  if (turkey.hidden && turkey.scent.length > 0) turkey.scent.shift();
}

// Is the turkey standing in a hide zone (corn row, under a table)?
export function turkeyHidden(turkey, stage) {
  return pointInRects(turkey.x, turkey.y, stage.hideZones, 2);
}

export function clampSpeed(v, max) {
  const s = Math.hypot(v.x, v.y);
  if (s <= max || s === 0) return v;
  return { x: (v.x / s) * max, y: (v.y / s) * max };
}

export { clamp };
