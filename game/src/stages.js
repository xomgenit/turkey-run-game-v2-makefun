// stages.js — the five stages of Gobble Gauntlet, as data, plus the
// upgrade deck offered between stages.
//
// The escape runs farmyard -> cornfield -> barn -> kitchen -> feast
// hall, and each stage changes the floor, the cover and the threat:
// fences and hay outdoors, tall corn you can hide inside, barn stalls
// and a sniffing farm dog, then counters, ovens and falling carving
// knives indoors. Gather corn to open the gate, then reach it.
//
// Solid kinds and what they do:
//   fence   low rails: blocks movement, sight passes over
//   hay     hay bale: blocks movement and sight
//   crate   wooden crate: blocks movement and sight
//   barrel  barrel: blocks movement and sight
//   stall   barn stall wall: blocks movement and sight
//   counter kitchen counter: blocks movement and sight
//   table   dining table: blocks movement and sight; hide beneath
//   oven    oven block: solid; the glowing zone in front roasts
// Hide zones are separate rectangles (corn rows, under tables): stand
// inside one and the farmer loses you unless he is very close.

export const ARENA = { x: 16, y: 88, w: 928, h: 536 };

const S = (kind, x, y, w, h) => ({ kind, x, y, w, h });
const Z = (x, y, w, h) => ({ x, y, w, h });

export const STAGES = [
  {
    id: 'farmyard',
    name: 'Stage 1 — The Farmyard',
    short: 'Farmyard',
    intro: 'The farmer is sharpening something. Run for the fence gap!',
    floor: '#8fd45e',
    floorAlt: '#7ec850',
    trim: '#5d7a2e',
    turkeyStart: { x: 80, y: 560 },
    farmerStart: { x: 850, y: 150 },
    dogStart: null,
    gate: { x: 872, y: 96, w: 60, h: 52 },
    cornTotal: 8,
    cornNeeded: 5,
    featherTotal: 1,
    pieTotal: 1,
    knifeEvery: 0,
    farmerSpeed: 116,
    chaseSpeed: 150,
    dogSpeed: 0,
    patrol: [
      { x: 830, y: 160 },
      { x: 480, y: 170 },
      { x: 180, y: 160 },
      { x: 480, y: 430 },
      { x: 780, y: 500 },
    ],
    solids: [
      S('fence', 200, 240, 230, 16),
      S('fence', 530, 240, 230, 16),
      S('fence', 200, 450, 230, 16),
      S('fence', 530, 450, 230, 16),
      S('hay', 130, 320, 66, 50),
      S('hay', 764, 320, 66, 50),
      S('hay', 447, 330, 66, 50),
      S('crate', 320, 130, 46, 46),
      S('crate', 600, 520, 46, 46),
      S('crate', 110, 480, 46, 46),
      S('barrel', 850, 460, 40, 40),
    ],
    hideZones: [Z(124, 314, 78, 62), Z(758, 314, 78, 62), Z(441, 324, 78, 62)],
    hotZones: [],
    decor: [
      { kind: 'pumpkin', x: 880, y: 580 },
      { kind: 'pumpkin', x: 56, y: 130 },
      { kind: 'pumpkin', x: 480, y: 580 },
      { kind: 'leaves', x: 300, y: 390 },
      { kind: 'leaves', x: 660, y: 390 },
      { kind: 'leaves', x: 480, y: 150 },
      { kind: 'leaves', x: 120, y: 580 },
    ],
  },
  {
    id: 'cornfield',
    name: 'Stage 2 — The Cornfield',
    short: 'Cornfield',
    intro: 'Tall corn hides a turkey. Stay in the rows, move when he looks away.',
    floor: '#a9803f',
    floorAlt: '#9c7434',
    trim: '#6e5220',
    turkeyStart: { x: 80, y: 150 },
    farmerStart: { x: 850, y: 560 },
    dogStart: null,
    gate: { x: 28, y: 560, w: 60, h: 52 },
    cornTotal: 9,
    cornNeeded: 6,
    featherTotal: 1,
    pieTotal: 1,
    knifeEvery: 0,
    farmerSpeed: 124,
    chaseSpeed: 160,
    dogSpeed: 0,
    patrol: [
      { x: 830, y: 550 },
      { x: 480, y: 540 },
      { x: 170, y: 500 },
      { x: 200, y: 210 },
      { x: 520, y: 190 },
      { x: 810, y: 230 },
    ],
    solids: [
      S('hay', 440, 300, 80, 56),
      S('crate', 120, 300, 46, 46),
      S('crate', 794, 300, 46, 46),
      S('barrel', 480, 130, 40, 40),
      S('barrel', 480, 540, 40, 40),
    ],
    // Corn rows: passable cover. Standing in a row hides the turkey.
    hideZones: [
      Z(150, 120, 44, 480),
      Z(300, 120, 44, 480),
      Z(450, 120, 44, 480),
      Z(600, 120, 44, 480),
      Z(750, 120, 44, 480),
    ],
    hotZones: [],
    decor: [
      { kind: 'pumpkin', x: 900, y: 130 },
      { kind: 'leaves', x: 90, y: 360 },
      { kind: 'leaves', x: 870, y: 420 },
      { kind: 'leaves', x: 530, y: 360 },
    ],
  },
  {
    id: 'barn',
    name: 'Stage 3 — The Barn',
    short: 'Barn',
    intro: 'Biscuit the farm dog has your scent. He cannot see into the stalls — use them.',
    floor: '#b07a3e',
    floorAlt: '#a06c32',
    trim: '#5e3d16',
    turkeyStart: { x: 480, y: 580 },
    farmerStart: { x: 150, y: 150 },
    dogStart: { x: 820, y: 170 },
    gate: { x: 450, y: 96, w: 60, h: 52 },
    cornTotal: 9,
    cornNeeded: 6,
    featherTotal: 1,
    pieTotal: 2,
    knifeEvery: 4.2,
    farmerSpeed: 130,
    chaseSpeed: 166,
    dogSpeed: 138,
    patrol: [
      { x: 170, y: 170 },
      { x: 480, y: 200 },
      { x: 790, y: 170 },
      { x: 790, y: 480 },
      { x: 480, y: 470 },
      { x: 170, y: 480 },
    ],
    solids: [
      S('stall', 120, 240, 180, 20),
      S('stall', 120, 240, 20, 130),
      S('stall', 660, 240, 180, 20),
      S('stall', 820, 240, 20, 130),
      S('stall', 120, 470, 180, 20),
      S('stall', 660, 470, 180, 20),
      S('hay', 447, 330, 66, 50),
      S('crate', 300, 150, 46, 46),
      S('crate', 614, 150, 46, 46),
      S('crate', 300, 530, 46, 46),
      S('crate', 614, 530, 46, 46),
      S('barrel', 90, 560, 40, 40),
      S('barrel', 830, 560, 40, 40),
    ],
    hideZones: [Z(126, 246, 168, 118), Z(666, 246, 168, 118), Z(441, 324, 78, 62)],
    hotZones: [],
    decor: [
      { kind: 'leaves', x: 480, y: 260 },
      { kind: 'leaves', x: 480, y: 560 },
      { kind: 'pumpkin', x: 60, y: 130 },
      { kind: 'pumpkin', x: 900, y: 130 },
    ],
  },
  {
    id: 'kitchen',
    name: 'Stage 4 — The Kitchen',
    short: 'Kitchen',
    intro: 'The oven is lit and the knives are loose. Mind the glowing mouth!',
    floor: '#f2e3c2',
    floorAlt: '#bfe0d8',
    trim: '#7c4a21',
    turkeyStart: { x: 80, y: 150 },
    farmerStart: { x: 850, y: 550 },
    dogStart: null,
    gate: { x: 28, y: 556, w: 60, h: 52 },
    cornTotal: 10,
    cornNeeded: 7,
    featherTotal: 1,
    pieTotal: 1,
    knifeEvery: 3.0,
    farmerSpeed: 138,
    chaseSpeed: 176,
    dogSpeed: 0,
    patrol: [
      { x: 830, y: 540 },
      { x: 480, y: 530 },
      { x: 180, y: 490 },
      { x: 200, y: 210 },
      { x: 520, y: 190 },
      { x: 810, y: 230 },
    ],
    solids: [
      S('counter', 230, 140, 210, 42),
      S('counter', 520, 140, 210, 42),
      S('counter', 230, 480, 210, 42),
      S('counter', 520, 480, 210, 42),
      S('table', 430, 300, 100, 62),
      S('table', 130, 310, 88, 54),
      S('table', 742, 310, 88, 54),
      S('oven', 440, 92, 80, 46),
      S('crate', 880, 150, 44, 44),
      S('crate', 40, 390, 44, 44),
    ],
    hideZones: [Z(424, 294, 112, 74), Z(124, 304, 100, 66), Z(736, 304, 100, 66)],
    hotZones: [Z(432, 138, 96, 46)],
    decor: [
      { kind: 'rug', x: 480, y: 330 },
      { kind: 'leaves', x: 300, y: 230 },
      { kind: 'leaves', x: 660, y: 230 },
      { kind: 'pumpkin', x: 900, y: 590 },
    ],
  },
  {
    id: 'feast',
    name: 'Stage 5 — The Feast Hall',
    short: 'Feast Hall',
    intro: 'The table is set. One last dash past farmer, dog and two hot ovens!',
    floor: '#e8b26a',
    floorAlt: '#dda656',
    trim: '#6e3f1c',
    turkeyStart: { x: 480, y: 580 },
    farmerStart: { x: 480, y: 170 },
    dogStart: { x: 150, y: 560 },
    gate: { x: 450, y: 96, w: 60, h: 52 },
    cornTotal: 10,
    cornNeeded: 7,
    featherTotal: 2,
    pieTotal: 2,
    knifeEvery: 2.4,
    farmerSpeed: 146,
    chaseSpeed: 186,
    dogSpeed: 150,
    patrol: [
      { x: 480, y: 170 },
      { x: 160, y: 210 },
      { x: 160, y: 490 },
      { x: 800, y: 490 },
      { x: 800, y: 210 },
      { x: 480, y: 400 },
    ],
    solids: [
      S('table', 360, 270, 240, 84),
      S('counter', 110, 140, 170, 38),
      S('counter', 680, 140, 170, 38),
      S('counter', 110, 530, 170, 38),
      S('counter', 680, 530, 170, 38),
      S('oven', 24, 310, 46, 84),
      S('oven', 890, 310, 46, 84),
      S('hay', 240, 400, 66, 50),
      S('hay', 654, 400, 66, 50),
      S('crate', 300, 180, 44, 44),
      S('crate', 616, 180, 44, 44),
      S('crate', 458, 480, 44, 44),
    ],
    hideZones: [Z(354, 264, 252, 96), Z(234, 394, 78, 62), Z(648, 394, 78, 62)],
    hotZones: [Z(70, 318, 46, 68), Z(844, 318, 46, 68)],
    decor: [
      { kind: 'rug', x: 480, y: 312 },
      { kind: 'pumpkin', x: 80, y: 120 },
      { kind: 'pumpkin', x: 880, y: 120 },
      { kind: 'leaves', x: 480, y: 500 },
    ],
  },
];

// Par times (seconds): clearing a stage faster than par pays a time
// bonus of 5 points per second saved, so fast clean runs score more.
export const PAR_TIMES = [70, 80, 90, 95, 110];

// Upgrades: after each cleared stage the turkey picks one of three.
// Each applies immediately and stacks across the run.
export const UPGRADES = [
  { id: 'swift', name: 'Swift Feet', desc: '+12% run speed, forever.' },
  { id: 'lungs', name: 'Big Lungs', desc: 'Flutter-dash recharges 40% faster.' },
  { id: 'magnet', name: 'Corn Magnet', desc: 'Corn drifts to you from farther away.' },
  { id: 'quiet', name: 'Quiet Steps', desc: 'The farmer spots you from 20% closer only.' },
  { id: 'thick', name: 'Thick Feathers', desc: '+1 feather right now (max 5).' },
  { id: 'beak', name: 'Golden Beak', desc: 'Every corn is worth +50% score.' },
];

// Sight blockers are the solids tall enough to hide a turkey.
export function sightBlockers(stage) {
  return stage.solids.filter((s) => s.kind !== 'fence');
}

// Everything solid blocks movement.
export function movementSolids(stage) {
  return stage.solids;
}
