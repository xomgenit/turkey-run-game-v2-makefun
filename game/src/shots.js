// shots.js — deterministic screenshot poses.
//
// Opening the game with ?shot=cover|title|stages|end (plus &seed=N)
// poses a frozen, composed frame instead of starting a live run, so
// the screenshots in screenshots/ are real renders of the game's own
// code in a browser, composed to show each screen at its most
// complete. main.js checks for the parameter and skips the update
// loop in shot mode; drawing continues from the posed state.

import { STAGES, UPGRADES } from './stages.js';
import { makeTurkey, makeFarmer, makeDog, scatterPickups, makeKnife } from './actors.js';

export function shotFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  return ['cover', 'title', 'stages', 'end'].includes(shot) ? shot : null;
}

// Build a fresh run state for a stage (shared with main.js).
export function freshStageState(stageIndex, rng) {
  const stage = STAGES[stageIndex];
  return {
    stageIndex,
    stage,
    turkey: makeTurkey(stage.turkeyStart),
    farmer: makeFarmer(stage.farmerStart, stage),
    dog: makeDog(stage.dogStart),
    pickups: scatterPickups(stage, rng),
    knives: [],
    knifeTimer: stage.knifeEvery ? stage.knifeEvery * 0.6 : 0,
    corn: 0,
    gateOpen: false,
    stageTime: 0,
  };
}

export function applyShot(game, shot, rng) {
  game.frozen = true;
  game.time = 12.5; // a fixed moment, so glows and bobs compose the same
  if (shot === 'title') {
    Object.assign(game, freshStageState(0, rng));
    game.screen = 'title';
    game.turkey.x = 300;
    game.turkey.y = 430;
    game.farmer.x = 700;
    game.farmer.y = 260;
    game.score = 0;
    game.best = { score: 5210, distance: 640 };
    return;
  }
  if (shot === 'cover') {
    // The cover: mid-chase in the kitchen — oven glowing, a knife
    // telegraphed over the turkey, corn half gathered, the farmer's
    // vision cone locked on, dash spent, minimap live.
    Object.assign(game, freshStageState(3, rng));
    game.screen = 'play';
    game.score = 2480;
    game.corn = 5;
    game.clearedStages = [0, 1, 2];
    game.unlockedStage = 3;
    game.turkey.x = 560;
    game.turkey.y = 420;
    game.turkey.face = 1;
    game.turkey.vx = 250;
    game.turkey.vy = -30;
    game.turkey.dashTime = 0.18;
    game.turkey.dashCharge = 0.5;
    game.turkey.feathers = 3;
    game.turkey.distanceRun = 388;
    game.turkey.runPhase = 3.2;
    game.turkey.scent = [
      { x: 470, y: 445 },
      { x: 500, y: 438 },
      { x: 530, y: 430 },
    ];
    game.farmer.x = 412;
    game.farmer.y = 392;
    game.farmer.face = 1;
    game.farmer.mode = 'chase';
    game.farmer.seesTurkey = true;
    game.farmer.spotFlash = 0.5;
    game.farmer.runPhase = 2.1;
    const falling = makeKnife(640, 396);
    falling.phase = 'fall';
    falling.t = 0.06;
    // Warning ring sits just ahead of the dashing turkey (not dead
    // centre under the sprite) so the telegraph reads at a glance
    // and at contact-sheet size.
    const warning = makeKnife(606, 402);
    warning.t = 0.7;
    const stuck = makeKnife(260, 440);
    stuck.phase = 'stuck';
    game.knives = [falling, warning, stuck];
    game.flash = 0.12;
    game.floaters = [
      { text: '+100', x: 500, y: 366, life: 0.8, maxLife: 1, color: '#2e7d32' },
      { text: 'CLOSE! +25', x: 676, y: 340, life: 0.7, maxLife: 1, color: '#c62f22' },
    ];
    game.particles = [
      { kind: 'feather', x: 522, y: 436, vx: -30, vy: -20, rot: 0.6, life: 0.7, maxLife: 1, color: '#b34a1f', size: 6 },
      { kind: 'feather', x: 505, y: 450, vx: -45, vy: -5, rot: 1.4, life: 0.6, maxLife: 1, color: '#f2b33d', size: 6 },
      { kind: 'spark', x: 592, y: 404, vx: 20, vy: -30, rot: 0, life: 0.5, maxLife: 0.8, color: '#ffd94d', size: 4 },
      { kind: 'leaf', x: 540, y: 452, vx: -20, vy: 10, rot: 0.9, life: 0.6, maxLife: 1, color: '#e07b24', size: 6 },
    ];
    return;
  }
  if (shot === 'stages') {
    Object.assign(game, freshStageState(0, rng));
    game.screen = 'stages';
    game.clearedStages = [0, 1];
    game.unlockedStage = 2;
    game.score = 1930;
    game.turkey.x = 480;
    game.turkey.y = 430;
    game.farmer.x = 240;
    game.farmer.y = 240;
    game.upgradeChoices = [UPGRADES[0], UPGRADES[3], UPGRADES[4]];
    return;
  }
  if (shot === 'end') {
    Object.assign(game, freshStageState(4, rng));
    game.screen = 'escaped';
    game.score = 6210;
    game.corn = 7;
    game.gateOpen = true;
    game.clearedStages = [0, 1, 2, 3, 4];
    game.unlockedStage = 4;
    game.turkey.distanceRun = 742;
    game.best = { score: 6210, distance: 742 };
    game.newTail = 'Golden Harvest';
    return;
  }
}
