// main.js — Gobble Gauntlet: boot, game state, the update loop, and
// the screen flow (title -> stage select -> intro -> play -> upgrade
// -> caught/escaped).
//
// You are a turkey in the week before Thanksgiving. Gather corn to
// open the escape gate, outrun the farmer (and Biscuit the dog), hide
// in corn rows and under tables, keep out of the oven's mouth and out
// from under the falling carving knives. Clear five stages — farmyard,
// cornfield, barn, kitchen, feast hall — picking an upgrade after
// each, and the turkey lives to gobble another day.

import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { makeRng, seedFromUrl } from './rng.js';
import { STAGES, UPGRADES, PAR_TIMES, ARENA, movementSolids } from './stages.js';
import {
  TURKEY_RADIUS,
  FARMER_RADIUS,
  DOG_RADIUS,
  updateFarmer,
  updateDog,
  dropScent,
  turkeyHidden,
  makeKnife,
  updateKnife,
} from './actors.js';
import { collideCircle, clampToArena, pointInRects, circleRectOverlap } from './world.js';
import { drawScene, drawTitle, drawStageSelect, drawStageIntro, drawPaused, drawUpgrade, drawEnd, TAIL_COLORS } from './render.js';
import { shotFromUrl, freshStageState, applyShot } from './shots.js';

const WALK_SPEED = 196;
const DASH_SPEED = 410;
const DASH_TIME = 0.22;
const DASH_RECHARGE = 1.4;
const BEST_KEY = 'gobble-gauntlet-best-v2';
const PROGRESS_KEY = 'gobble-gauntlet-progress-v2';

// Tail unlocks by best score: a reason to run again.
function tailForScore(score) {
  if (score >= 6000) return TAIL_COLORS[4];
  if (score >= 4000) return TAIL_COLORS[3];
  if (score >= 2500) return TAIL_COLORS[2];
  if (score >= 1000) return TAIL_COLORS[1];
  return TAIL_COLORS[0];
}

function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { score: parsed.score | 0, distance: Number(parsed.distance) || 0 };
    }
  } catch (err) {
    // Storage may be unavailable (private mode); bests just do not persist.
  }
  return { score: 0, distance: 0 };
}

function saveBest(best) {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(best));
  } catch (err) {
    // Non-fatal: the run still counts on screen.
  }
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        unlockedStage: Math.min(STAGES.length - 1, Math.max(0, parsed.unlockedStage | 0)),
        clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages.filter((n) => Number.isInteger(n)) : [],
      };
    }
  } catch (err) {
    // Fresh progress is fine.
  }
  return { unlockedStage: 0, clearedStages: [] };
}

function saveProgress(game) {
  try {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ unlockedStage: game.unlockedStage, clearedStages: game.clearedStages }),
    );
  } catch (err) {
    // Non-fatal.
  }
}

function freshUpgrades() {
  return { swift: 0, lungs: 0, magnet: 0, quiet: 0, thick: 0, beak: 0 };
}

function makeGame(rng) {
  const best = loadBest();
  const progress = loadProgress();
  return {
    screen: 'title',
    frozen: false,
    time: 0,
    score: 0,
    stageIndex: 0,
    stage: STAGES[0],
    turkey: null,
    farmer: null,
    dog: null,
    pickups: [],
    knives: [],
    knifeTimer: 0,
    particles: [],
    floaters: [],
    corn: 0,
    gateOpen: false,
    stageTime: 0,
    heatTime: 0,
    flash: 0,
    shake: 0,
    best,
    tail: tailForScore(best.score),
    newTail: null,
    unlockedStage: progress.unlockedStage,
    clearedStages: progress.clearedStages,
    upgrades: freshUpgrades(),
    upgradeChoices: [],
    pendingStage: null,
    rng,
  };
}

function startStage(game, stageIndex, keepScore) {
  const state = freshStageState(stageIndex, game.rng);
  const feathers = game.turkey ? game.turkey.feathers : 3;
  const distanceRun = game.turkey ? game.turkey.distanceRun : 0;
  Object.assign(game, state);
  if (keepScore) {
    game.turkey.feathers = Math.min(5, feathers + 1); // a breather between stages
    game.turkey.distanceRun = distanceRun;
  }
  game.particles = [];
  game.floaters = [];
  game.flash = 0;
  game.shake = 0;
  game.heatTime = 0;
  game.screen = 'intro';
}

function burstFeathers(game, x, y, count, tail) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 90;
    game.particles.push({
      kind: 'feather',
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 30,
      rot: Math.random() * Math.PI,
      life: 0.9,
      maxLife: 0.9,
      color: i % 2 ? tail.main : tail.tip,
      size: 6,
    });
  }
}

function addFloater(game, text, x, y, color) {
  game.floaters.push({ text, x, y, life: 1, maxLife: 1, color });
}

// The turkey loses a feather: burst, sound, shake, brief invulnerability.
// Returns true when that was the last feather.
function damageTurkey(game, sound, reason) {
  const t = game.turkey;
  if (t.invuln > 0) return false;
  t.feathers -= 1;
  t.invuln = 2;
  game.shake = 10;
  game.flash = 0.3;
  burstFeathers(game, t.x, t.y, 10, game.tail);
  if (reason === 'caught') sound.caughtSting();
  else sound.gobble();
  addFloater(game, reason === 'oven' ? 'ROASTED!' : reason === 'knife' ? 'OUCH!' : 'CAUGHT!', t.x, t.y - 34, '#ff5a3c');
  return t.feathers <= 0;
}

function endRun(game, escaped, sound) {
  game.screen = escaped ? 'escaped' : 'caught';
  const oldTail = game.tail;
  if (game.score > game.best.score) game.best.score = game.score;
  if (game.turkey.distanceRun > game.best.distance) game.best.distance = game.turkey.distanceRun;
  saveBest(game.best);
  game.tail = tailForScore(game.best.score);
  game.newTail = game.tail !== oldTail ? game.tail.name : null;
  if (escaped) sound.escapeFanfare();
}

function stageCleared(game, sound) {
  const idx = game.stageIndex;
  if (!game.clearedStages.includes(idx)) game.clearedStages.push(idx);
  game.unlockedStage = Math.max(game.unlockedStage, Math.min(STAGES.length - 1, idx + 1));
  saveProgress(game);
  const timeBonus = Math.max(0, Math.round((PAR_TIMES[idx] - game.stageTime) * 5));
  game.score += 300 + game.turkey.feathers * 50 + timeBonus;
  if (timeBonus > 0) addFloater(game, `TIME BONUS +${timeBonus}`, game.turkey.x, game.turkey.y - 40, '#b8860b');
  sound.stageClear();
  if (idx >= STAGES.length - 1) {
    endRun(game, true, sound);
    return;
  }
  // Offer three distinct upgrades, then run the next stage.
  game.upgradeChoices = game.rng.shuffle(UPGRADES).slice(0, 3);
  game.pendingStage = idx + 1;
  game.screen = 'upgrade';
}

function applyUpgrade(game, upgrade, sound) {
  game.upgrades[upgrade.id] = (game.upgrades[upgrade.id] || 0) + 1;
  if (upgrade.id === 'thick') game.turkey.feathers = Math.min(5, game.turkey.feathers + 1);
  sound.upgradePick();
  startStage(game, game.pendingStage, true);
}

function updateTurkey(game, input, dt, sound) {
  const t = game.turkey;
  const stage = game.stage;
  const solids = movementSolids(stage);

  // Steering: keyboard wins, then hold-mouse-to-run.
  let dir = input.keyVector();
  if (!dir && input.pointer.down && input.pointer.seen) {
    const dx = input.pointer.x - t.x;
    const dy = input.pointer.y - t.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) dir = { x: dx / d, y: dy / d };
  }

  // Flutter-dash.
  const recharge = DASH_RECHARGE * Math.pow(0.6, game.upgrades.lungs);
  if (input.takePressed(' ') && t.dashCharge >= 1 && dir) {
    t.dashTime = DASH_TIME;
    t.dashCharge = 0;
    sound.dashWhoosh();
    burstFeathers(game, t.x, t.y, 4, game.tail);
  }
  if (t.dashCharge < 1) t.dashCharge = Math.min(1, t.dashCharge + dt / recharge);
  if (t.dashTime > 0) t.dashTime -= dt;
  if (t.invuln > 0) t.invuln -= dt;
  if (t.boostTime > 0) t.boostTime -= dt;

  const walk = WALK_SPEED * (1 + 0.12 * game.upgrades.swift) * (t.boostTime > 0 ? 1.3 : 1);
  const speed = t.dashTime > 0 ? DASH_SPEED : walk;
  if (dir) {
    t.vx = dir.x * speed;
    t.vy = dir.y * speed;
    t.face = dir.x !== 0 ? (dir.x > 0 ? 1 : -1) : t.face;
    t.runPhase += dt * (t.dashTime > 0 ? 16 : 11);
  } else {
    t.vx = 0;
    t.vy = 0;
  }

  const oldX = t.x;
  const oldY = t.y;
  let nx = t.x + t.vx * dt;
  let ny = t.y + t.vy * dt;
  const solved = collideCircle(nx, ny, TURKEY_RADIUS, solids);
  nx = solved.x;
  ny = solved.y;
  const clamped = clampToArena(nx, ny, TURKEY_RADIUS, ARENA);
  t.x = clamped.x;
  t.y = clamped.y;
  t.distanceRun += Math.hypot(t.x - oldX, t.y - oldY) / 46;

  t.hidden = turkeyHidden(t, stage) && t.dashTime <= 0;
  dropScent(t, dt);

  // Oven heat: standing in the glow roasts a feather every second.
  if (pointInRects(t.x, t.y, stage.hotZones, 0)) {
    game.heatTime += dt;
    if (game.heatTime >= 1) {
      game.heatTime = 0;
      if (damageTurkey(game, sound, 'oven')) endRun(game, false, sound);
    }
  } else {
    game.heatTime = 0;
  }
}

function updateKnives(game, dt, sound) {
  const stage = game.stage;
  if (stage.knifeEvery > 0) {
    game.knifeTimer -= dt;
    if (game.knifeTimer <= 0) {
      game.knifeTimer = stage.knifeEvery * (0.8 + game.rng.next() * 0.5);
      // Knives fall near the turkey, telegraphed by the red ring.
      const t = game.turkey;
      const x = t.x + game.rng.range(-120, 120);
      const y = t.y + game.rng.range(-100, 100);
      game.knives.push(makeKnife(x, y));
      sound.knifeWhistle();
    }
  }
  const t = game.turkey;
  game.knives = game.knives.filter((k) => {
    const alive = updateKnife(k, dt);
    if (k.phase === 'fall' && k.t < dt) sound.knifeWhistle();
    if (k.phase === 'stuck' && k.t < dt) {
      sound.knifeClang();
      if (Math.hypot(t.x - k.x, t.y - k.y) < TURKEY_RADIUS + 8) {
        if (damageTurkey(game, sound, 'knife')) endRun(game, false, sound);
      } else if (Math.hypot(t.x - k.x, t.y - k.y) < 70) {
        game.score += 25;
        addFloater(game, 'CLOSE! +25', k.x, k.y - 26, '#c62f22');
      }
    }
    return alive;
  });
}

function updatePickups(game, sound) {
  const t = game.turkey;
  const magnetRange = 34 + 26 * game.upgrades.magnet;
  for (const p of game.pickups) {
    if (p.taken) continue;
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    if (p.kind === 'corn' && d < magnetRange && d > 1) {
      p.x += ((t.x - p.x) / d) * 3;
      p.y += ((t.y - p.y) / d) * 3;
    }
    if (d < TURKEY_RADIUS + 12) {
      p.taken = true;
      if (p.kind === 'corn') {
        game.corn++;
        const pts = Math.round(100 * (1 + 0.5 * game.upgrades.beak));
        game.score += pts;
        sound.cornDing();
        addFloater(game, `+${pts}`, p.x, p.y - 18, '#2e7d32');
        if (!game.gateOpen && game.corn >= game.stage.cornNeeded) {
          game.gateOpen = true;
          sound.gateOpen();
          addFloater(game, 'GATE OPEN!', p.x, p.y - 44, '#2e7d32');
        }
      } else if (p.kind === 'feather') {
        t.feathers = Math.min(5, t.feathers + 1);
        game.score += 150;
        sound.featherChime();
        addFloater(game, '+1 FEATHER', p.x, p.y - 18, '#b8860b');
      } else if (p.kind === 'pie') {
        t.boostTime = 4;
        game.score += 75;
        sound.cornDing();
        addFloater(game, 'PIE POWER!', p.x, p.y - 18, '#e07b24');
      }
    }
  }
}

function updateEffects(game, dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    p.rot += dt * 3;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  if (game.flash > 0) game.flash -= dt * 1.4;
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 30);
}

function updatePlay(game, input, dt, sound) {
  game.stageTime += dt;
  updateTurkey(game, input, dt, sound);
  if (game.screen !== 'play') return;
  const sightScale = Math.pow(0.8, game.upgrades.quiet);
  const wasChase = game.farmer.mode === 'chase';
  updateFarmer(game.farmer, game.turkey, game.stage, dt, game.gateOpen, sightScale);
  if (!wasChase && game.farmer.mode === 'chase') sound.alarmSting();
  updateDog(game.dog, game.turkey, game.stage, dt, game.rng);
  if (game.dog && game.dog.mode === 'chase' && game.dog.barkTimer <= 0) {
    sound.dogBark();
    game.dog.barkTimer = 2.2;
  }
  updateKnives(game, dt, sound);
  if (game.screen !== 'play') return;
  updatePickups(game, sound);
  updateEffects(game, dt);

  const t = game.turkey;
  // Caught by the farmer or the dog.
  const caughtByFarmer = Math.hypot(t.x - game.farmer.x, t.y - game.farmer.y) < TURKEY_RADIUS + FARMER_RADIUS - 6;
  const caughtByDog = game.dog && Math.hypot(t.x - game.dog.x, t.y - game.dog.y) < TURKEY_RADIUS + DOG_RADIUS - 6;
  if (caughtByFarmer || caughtByDog) {
    if (damageTurkey(game, sound, 'caught')) {
      endRun(game, false, sound);
      return;
    }
    // Knock the turkey away so one catch is not a chain.
    const foe = caughtByFarmer ? game.farmer : game.dog;
    const dx = t.x - foe.x;
    const dy = t.y - foe.y;
    const d = Math.hypot(dx, dy) || 1;
    t.x += (dx / d) * 46;
    t.y += (dy / d) * 46;
    const solved = collideCircle(t.x, t.y, TURKEY_RADIUS, movementSolids(game.stage));
    t.x = solved.x;
    t.y = solved.y;
  }
  // Through the gate? Brushing the gateposts with a wing counts.
  if (game.gateOpen && circleRectOverlap(t.x, t.y, TURKEY_RADIUS - 6, game.stage.gate)) {
    stageCleared(game, sound);
  }
}

function draw(ctx, game) {
  ctx.clearRect(0, 0, 960, 640);
  ctx.fillStyle = '#f7ead2';
  ctx.fillRect(0, 0, 960, 640);
  switch (game.screen) {
    case 'title':
      drawTitle(ctx, game);
      break;
    case 'stages':
      drawStageSelect(ctx, game);
      break;
    case 'intro':
      drawStageIntro(ctx, game);
      break;
    case 'play':
      drawScene(ctx, game);
      break;
    case 'paused':
      drawPaused(ctx, game);
      break;
    case 'upgrade':
      drawUpgrade(ctx, game);
      break;
    case 'caught':
      drawEnd(ctx, game, false);
      break;
    case 'escaped':
      drawEnd(ctx, game, true);
      break;
    default:
      drawScene(ctx, game);
  }
}

function boot() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const input = new Input(canvas);
  const sound = new SoundBank();
  const rng = makeRng(seedFromUrl(window.location.search));
  const game = makeGame(rng);
  // Pose the title backdrop with stage 1 behind it.
  Object.assign(game, freshStageState(0, rng));
  game.screen = 'title';

  const shot = shotFromUrl(window.location.search);
  if (shot) {
    applyShot(game, shot, rng);
    draw(ctx, game);
    window.__shotReady = true;
    return;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.time += dt;

    if (input.takePressed('m')) {
      sound.ensure();
      sound.toggleMute();
    }
    const confirm = input.takePressed('enter') || input.takeClick();

    switch (game.screen) {
      case 'title':
        if (input.takePressed('s')) {
          game.screen = 'stages';
          sound.ensure();
          sound.uiClick();
        } else if (confirm) {
          sound.ensure();
          game.score = 0;
          game.upgrades = freshUpgrades();
          startStage(game, 0, false);
        }
        break;
      case 'stages': {
        if (input.takePressed('escape')) {
          game.screen = 'title';
          break;
        }
        let picked = -1;
        for (let i = 0; i < STAGES.length; i++) {
          if (input.takePressed(String(i + 1))) picked = i;
        }
        if (input.pointer.clicked) {
          // Card geometry mirrors drawStageSelect.
          const cardW = 138;
          const gap = 12;
          const startX = 480 - (STAGES.length * cardW + (STAGES.length - 1) * gap) / 2;
          for (let i = 0; i < STAGES.length; i++) {
            const x = startX + i * (cardW + gap);
            if (input.pointer.x >= x && input.pointer.x <= x + cardW && input.pointer.y >= 230 && input.pointer.y <= 420) {
              picked = i;
            }
          }
        }
        if (picked >= 0 && picked <= game.unlockedStage) {
          sound.ensure();
          game.score = 0;
          game.upgrades = freshUpgrades();
          startStage(game, picked, false);
        } else if (confirm) {
          sound.ensure();
          game.score = 0;
          game.upgrades = freshUpgrades();
          startStage(game, 0, false);
        }
        break;
      }
      case 'intro':
        if (confirm) {
          sound.ensure();
          game.screen = 'play';
        }
        break;
      case 'play':
        if (input.takePressed('p')) {
          game.screen = 'paused';
          break;
        }
        updatePlay(game, input, dt, sound);
        break;
      case 'paused':
        if (input.takePressed('p') || input.takePressed('enter')) game.screen = 'play';
        else if (input.takePressed('q')) game.screen = 'title';
        break;
      case 'upgrade': {
        let picked = -1;
        for (let i = 0; i < game.upgradeChoices.length; i++) {
          if (input.takePressed(String(i + 1))) picked = i;
        }
        if (input.pointer.clicked) {
          const cardW = 220;
          const gap = 16;
          const startX = 480 - (3 * cardW + 2 * gap) / 2;
          for (let i = 0; i < game.upgradeChoices.length; i++) {
            const x = startX + i * (cardW + gap);
            if (input.pointer.x >= x && input.pointer.x <= x + cardW && input.pointer.y >= 272 && input.pointer.y <= 422) {
              picked = i;
            }
          }
        }
        if (picked >= 0) applyUpgrade(game, game.upgradeChoices[picked], sound);
        break;
      }
      case 'caught':
      case 'escaped':
        if (confirm) {
          game.score = 0;
          game.upgrades = freshUpgrades();
          game.newTail = null;
          startStage(game, 0, false);
        }
        break;
      default:
        break;
    }

    draw(ctx, game);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
