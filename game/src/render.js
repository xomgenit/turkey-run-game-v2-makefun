// render.js — every pixel of Gobble Gauntlet is drawn here.
//
// The look is bold flat shapes with thick ink outlines on a bright
// autumn palette: grass green, harvest gold, pumpkin orange, barn
// red and cream. Sprites are drawn large (the turkey's tail fan spans
// ~70px) and the farmer's vision cone is a saturated amber wedge, so
// the chase reads at a glance even when a screenshot is shrunk to a
// thumbnail. Screens: title, stage select, stage intro, play HUD with
// minimap, pause, upgrade cards, caught and escaped.

import { ARENA, STAGES } from './stages.js';

export const PALETTE = {
  ink: '#2b1a10',
  cream: '#fff6e0',
  paper: '#f7ead2',
  pumpkin: '#f07d1a',
  russet: '#b34a1f',
  gold: '#f2b33d',
  barnRed: '#c62f22',
  leaf: '#4d8f2a',
  sky: '#7ec8f2',
  denim: '#2e5aa8',
};

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color, stroke = null) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, fill, align = 'center') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 8);
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

// ---------------------------------------------------------------- floor

function drawFloor(ctx, stage, time) {
  const tile = 46;
  for (let ty = ARENA.y; ty < ARENA.y + ARENA.h; ty += tile) {
    for (let tx = ARENA.x; tx < ARENA.x + ARENA.w; tx += tile) {
      const odd = (Math.round((tx - ARENA.x) / tile) + Math.round((ty - ARENA.y) / tile)) % 2 === 0;
      ctx.fillStyle = odd ? stage.floor : stage.floorAlt;
      ctx.fillRect(tx, ty, Math.min(tile, ARENA.x + ARENA.w - tx), Math.min(tile, ARENA.y + ARENA.h - ty));
    }
  }
  // Corn rows are drawn as tall stalks the turkey can stand inside.
  if (stage.id === 'cornfield') {
    for (const z of stage.hideZones) drawCornRow(ctx, z, time);
  }
  for (const d of stage.decor) {
    if (d.kind === 'pumpkin') drawPumpkin(ctx, d.x, d.y, 1.15);
    else if (d.kind === 'leaves') drawLeafPile(ctx, d.x, d.y);
    else if (d.kind === 'rug') {
      ctx.fillStyle = 'rgba(198,47,34,0.4)';
      roundRect(ctx, d.x - 100, d.y - 44, 200, 88, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,246,224,0.7)';
      ctx.lineWidth = 3;
      roundRect(ctx, d.x - 86, d.y - 34, 172, 68, 8);
      ctx.stroke();
    }
  }
  // Oven hot zones glow.
  for (const z of stage.hotZones) {
    const pulse = 0.3 + 0.12 * Math.sin(time * 6);
    ctx.fillStyle = `rgba(230, 70, 10, ${pulse})`;
    roundRect(ctx, z.x, z.y, z.w, z.h, 8);
    ctx.fill();
    outlinedText(ctx, 'HOT!', z.x + z.w / 2, z.y + z.h / 2, 17, '#ffd94d');
  }
  // Arena border.
  ctx.strokeStyle = stage.trim;
  ctx.lineWidth = 7;
  roundRect(ctx, ARENA.x - 3, ARENA.y - 3, ARENA.w + 6, ARENA.h + 6, 8);
  ctx.stroke();
}

function drawCornRow(ctx, z, time) {
  ctx.fillStyle = 'rgba(77, 143, 42, 0.35)';
  ctx.fillRect(z.x, z.y, z.w, z.h);
  for (let y = z.y + 14; y < z.y + z.h; y += 34) {
    for (let x = z.x + 10; x < z.x + z.w; x += 16) {
      const sway = Math.sin(time * 1.6 + x * 0.05 + y * 0.03) * 2;
      ctx.strokeStyle = '#3f7a22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + 12);
      ctx.lineTo(x + sway, y - 12);
      ctx.stroke();
      ellipse(ctx, x + sway, y - 12, 5, 8, '#5da838');
      ellipse(ctx, x + sway + 4, y - 4, 3.5, 6, PALETTE.gold);
    }
  }
}

function drawPumpkin(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ellipse(ctx, 0, 3, 17, 13, PALETTE.pumpkin, PALETTE.ink);
  ellipse(ctx, -7, 3, 10, 12, '#f58f33');
  ellipse(ctx, 7, 3, 10, 12, '#f58f33');
  ctx.fillStyle = '#3f7a22';
  ctx.fillRect(-2.5, -16, 5, 7);
  ctx.restore();
}

function drawLeafPile(ctx, x, y) {
  const colors = ['#e07b24', '#c62f22', '#f2b33d', '#b34a1f'];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ellipse(ctx, x + Math.cos(a) * 10, y + Math.sin(a) * 5, 7, 4.5, colors[i % 4]);
  }
  ellipse(ctx, x, y, 8, 5, colors[1]);
}

// ------------------------------------------------------------- furniture

function drawSolid(ctx, s, time) {
  const { x, y, w, h } = s;
  ctx.save();
  if (s.kind === 'fence') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x, y + 2, w, 5);
    ctx.fillRect(x, y + 10, w, 5);
    ctx.fillStyle = '#6e451e';
    for (let px = x + 6; px < x + w; px += 34) ctx.fillRect(px, y - 2, 7, h + 4);
  } else if (s.kind === 'hay') {
    ctx.fillStyle = '#f2c94d';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#c9971f';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 6, y + (h / 4) * i);
      ctx.lineTo(x + w - 6, y + (h / 4) * i);
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.barnRed;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    ctx.stroke();
  } else if (s.kind === 'crate') {
    ctx.fillStyle = '#a5713a';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = '#7c5226';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + h);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x, y + h);
    ctx.stroke();
  } else if (s.kind === 'barrel') {
    ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2, '#8a5a2b', PALETTE.ink);
    ellipse(ctx, x + w / 2, y + h / 2, w / 2 - 7, h / 2 - 7, '#a5713a');
    ctx.strokeStyle = '#4a4a4a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 3, h / 2 - 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (s.kind === 'stall') {
    ctx.fillStyle = '#7c5226';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#96652f';
    if (w > h) {
      for (let px = x + 10; px < x + w - 6; px += 26) ctx.fillRect(px, y + 3, 12, h - 6);
    } else {
      for (let py = y + 10; py < y + h - 6; py += 26) ctx.fillRect(x + 3, py, w - 6, 12);
    }
  } else if (s.kind === 'counter') {
    ctx.fillStyle = '#8a5a2b';
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#f7ead2';
    roundRect(ctx, x - 2, y - 4, w + 4, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6e451e';
    for (let px = x + 14; px < x + w - 14; px += 36) ctx.fillRect(px, y + 14, 20, h - 22);
  } else if (s.kind === 'table') {
    ctx.fillStyle = '#fff6e0';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#d9c9a3';
    ctx.lineWidth = 2;
    roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 6);
    ctx.stroke();
    ellipse(ctx, x + w / 2 - 22, y + h / 2, 9, 6, '#bfe0d8');
    ellipse(ctx, x + w / 2 + 22, y + h / 2, 9, 6, '#bfe0d8');
    drawPumpkin(ctx, x + w / 2, y + h / 2, 0.55);
  } else if (s.kind === 'oven') {
    const glow = 0.55 + 0.25 * Math.sin(time * 5);
    ctx.fillStyle = '#3a3f4a';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = `rgba(240, 110, 20, ${glow})`;
    roundRect(ctx, x + 8, y + 8, w - 16, h - 24, 5);
    ctx.fill();
    ctx.fillStyle = '#f7ead2';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + 14 + i * ((w - 28) / 2 || 1), y + h - 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flame tongues.
    ctx.fillStyle = 'rgba(255, 210, 60, 0.9)';
    for (let i = 0; i < 3; i++) {
      const fx = x + 14 + i * ((w - 28) / 2 || 1);
      const fh = 6 + 4 * Math.sin(time * 9 + i * 2);
      ctx.beginPath();
      ctx.moveTo(fx - 4, y + h - 18);
      ctx.lineTo(fx, y + h - 18 - fh);
      ctx.lineTo(fx + 4, y + h - 18);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawGate(ctx, gate, open, time) {
  const { x, y, w, h } = gate;
  ctx.save();
  if (open) {
    const pulse = 0.25 + 0.12 * Math.sin(time * 4);
    ctx.fillStyle = `rgba(77, 230, 120, ${pulse})`;
    roundRect(ctx, x - 8, y - 8, w + 16, h + 16, 10);
    ctx.fill();
  }
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x, y, 8, h);
  ctx.fillRect(x + w - 8, y, 8, h);
  ctx.fillStyle = '#a5713a';
  ctx.fillRect(x, y + 6, w, 7);
  ctx.fillRect(x, y + h - 13, w, 7);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y + 6, w, 7);
  ctx.strokeRect(x, y + h - 13, w, 7);
  if (open) {
    outlinedText(ctx, 'ESCAPE!', x + w / 2, y + h / 2, 16, '#7dff9a');
  } else {
    // Padlock.
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, x + w / 2 - 9, y + h / 2 - 4, 18, 15, 3);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2 - 4, 6, Math.PI, 0);
    ctx.stroke();
    ellipse(ctx, x + w / 2, y + h / 2 + 3, 2.6, 3.4, PALETTE.ink);
  }
  ctx.restore();
}

// --------------------------------------------------------------- pickups

function drawCorn(ctx, x, y, bob) {
  const yy = y + Math.sin(bob) * 3;
  ctx.save();
  ctx.translate(x, yy);
  ctx.rotate(-0.5);
  ellipse(ctx, 0, 0, 8, 14, PALETTE.gold, PALETTE.ink);
  ctx.strokeStyle = '#d99a1f';
  ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-7, i * 5);
    ctx.lineTo(7, i * 5);
    ctx.stroke();
  }
  ctx.fillStyle = '#4d8f2a';
  ctx.beginPath();
  ctx.moveTo(-4, 12);
  ctx.lineTo(-12, 20);
  ctx.lineTo(-1, 16);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.lineTo(12, 20);
  ctx.lineTo(1, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGoldenFeather(ctx, x, y, bob, time) {
  const yy = y + Math.sin(bob * 1.3) * 4;
  ctx.save();
  ctx.translate(x, yy);
  ctx.rotate(Math.sin(time * 2 + bob) * 0.25);
  ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.ellipse(0, -2, 7, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 13);
  ctx.lineTo(0, -14);
  ctx.stroke();
  ctx.restore();
}

function drawPie(ctx, x, y, bob) {
  const yy = y + Math.sin(bob) * 3;
  ellipse(ctx, x, yy + 2, 15, 10, '#d9d9d9', PALETTE.ink);
  ellipse(ctx, x, yy, 13, 8.5, '#e07b24');
  ctx.strokeStyle = '#b34a1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 9, yy);
  ctx.lineTo(x + 9, yy);
  ctx.moveTo(x, yy - 6);
  ctx.lineTo(x, yy + 6);
  ctx.stroke();
  ellipse(ctx, x, yy - 4, 4, 3, '#fff6e0');
}

function drawKnife(ctx, knife) {
  if (knife.phase === 'warn') {
    const p = knife.t / knife.warnTime;
    // Telegraph ring: sized to clear the turkey sprite (radius 22
    // plus tail fan) so the warning reads even when the knife is
    // aimed straight at the turkey, and drawn with a pale halo so
    // it survives the farmer's vision-cone wash underneath it.
    ctx.fillStyle = 'rgba(198, 47, 34, 0.28)';
    ctx.beginPath();
    ctx.arc(knife.x, knife.y, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff6e0';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(knife.x, knife.y, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#c62f22';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(knife.x, knife.y, 32, 0, Math.PI * 2);
    ctx.stroke();
    // Shrinking inner ring shows the drop closing in.
    ctx.strokeStyle = '#ff5a3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(knife.x, knife.y, 30 - p * 18, 0, Math.PI * 2);
    ctx.stroke();
    outlinedText(ctx, '!', knife.x, knife.y - 44, 26, '#ff5a3c');
    return;
  }
  const drop = knife.phase === 'fall' ? (1 - knife.t / knife.fallTime) * 90 : 0;
  ctx.save();
  ctx.translate(knife.x, knife.y - drop);
  ctx.rotate(0.5);
  // Blade.
  ctx.fillStyle = '#e8edf2';
  ctx.beginPath();
  ctx.moveTo(-4, -26);
  ctx.lineTo(4, -26);
  ctx.lineTo(3, 8);
  ctx.lineTo(0, 16);
  ctx.lineTo(-3, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Handle.
  ctx.fillStyle = '#5e3d16';
  ctx.fillRect(-4.5, -40, 9, 15);
  ctx.strokeRect(-4.5, -40, 9, 15);
  ctx.restore();
  if (knife.phase === 'stuck') {
    ctx.strokeStyle = 'rgba(43, 26, 16, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(knife.x, knife.y + 8, 12, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- actors

export const TAIL_COLORS = [
  { name: 'Harvest Rust', main: '#b34a1f', tip: '#f2b33d' },
  { name: 'Pumpkin Spice', main: '#e07b24', tip: '#ffd94d' },
  { name: 'Cranberry', main: '#c62f22', tip: '#f2b33d' },
  { name: 'Golden Harvest', main: '#f2b33d', tip: '#fff3b0' },
  { name: 'Midnight Gobble', main: '#3a4a7a', tip: '#7ec8f2' },
];

export function drawTurkey(ctx, t, tail, time) {
  const bob = Math.sin(t.runPhase) * 2.2;
  const blink = t.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(t.x, t.y + bob);
  ctx.scale(t.face, 1);
  if (blink) ctx.globalAlpha = 0.45;
  // Shadow.
  ellipse(ctx, 0, 20 - bob, 24, 7, 'rgba(43, 26, 16, 0.3)');
  // Tail fan: five big feathers behind the body.
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.42);
    ctx.fillStyle = tail.main;
    ctx.beginPath();
    ctx.ellipse(-22, -2, 10, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = tail.tip;
    ctx.beginPath();
    ctx.ellipse(-22, -16, 7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e07b24';
  ctx.lineWidth = 3.5;
  const legSwing = Math.sin(t.runPhase * 1.4) * 6;
  ctx.beginPath();
  ctx.moveTo(-6, 14);
  ctx.lineTo(-6 + legSwing, 24);
  ctx.moveTo(8, 14);
  ctx.lineTo(8 - legSwing, 24);
  ctx.stroke();
  // Body.
  ellipse(ctx, 0, 2, 24, 18, '#a85a28', PALETTE.ink);
  ellipse(ctx, 4, 5, 16, 12, '#c06a30');
  // Wing.
  ctx.fillStyle = '#8a4a20';
  ctx.beginPath();
  ctx.ellipse(-2, 2, 12, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Head and neck.
  ellipse(ctx, 20, -10, 9, 12, '#3a86c8', PALETTE.ink);
  ellipse(ctx, 24, -16, 8, 8, '#4a9ad8', PALETTE.ink);
  // Wattle and beak.
  ellipse(ctx, 26, -8, 4, 7, '#c62f22');
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(30, -18);
  ctx.lineTo(40, -14);
  ctx.lineTo(30, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Eye: wide when dashing or spotted.
  ellipse(ctx, 25, -18, 2.6, 2.6, '#ffffff');
  ellipse(ctx, 25.8, -18, 1.4, 1.4, PALETTE.ink);
  ctx.restore();
  if (t.hidden) {
    ctx.fillStyle = 'rgba(43, 26, 16, 0.55)';
    roundRect(ctx, t.x - 30, t.y - 52, 60, 20, 9);
    ctx.fill();
    text(ctx, 'HIDDEN', t.x, t.y - 42, 12, '#b6ffb6');
  }
}

export function drawVisionCone(ctx, farmer, stage) {
  // A bold amber wedge in the farmer's facing direction.
  const range = 250;
  const spread = 0.62;
  const base = farmer.face > 0 ? 0 : Math.PI;
  ctx.save();
  ctx.fillStyle = farmer.seesTurkey ? 'rgba(255, 90, 40, 0.38)' : 'rgba(255, 180, 40, 0.3)';
  ctx.beginPath();
  ctx.moveTo(farmer.x, farmer.y);
  ctx.arc(farmer.x, farmer.y, range, base - spread, base + spread);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = farmer.seesTurkey ? 'rgba(255, 90, 40, 0.7)' : 'rgba(255, 180, 40, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function drawFarmer(ctx, f, time) {
  const bob = Math.sin(f.runPhase) * 1.8;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(f.face, 1);
  ellipse(ctx, 0, 24 - bob, 20, 6, 'rgba(43, 26, 16, 0.3)');
  // Legs in denim overalls.
  const legSwing = Math.sin(f.runPhase * 1.3) * 5;
  ctx.fillStyle = PALETTE.denim;
  ctx.fillRect(-10 + legSwing * 0.4, 8, 8, 16);
  ctx.fillRect(2 - legSwing * 0.4, 8, 8, 16);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(-10 + legSwing * 0.4, 8, 8, 16);
  ctx.strokeRect(2 - legSwing * 0.4, 8, 8, 16);
  // Boots.
  ctx.fillStyle = '#4a2f14';
  ctx.fillRect(-11 + legSwing * 0.4, 22, 10, 5);
  ctx.fillRect(1 - legSwing * 0.4, 22, 10, 5);
  // Torso: red flannel shirt + overall bib.
  ctx.fillStyle = PALETTE.barnRed;
  roundRect(ctx, -13, -14, 26, 24, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.denim;
  ctx.fillRect(-8, -8, 16, 18);
  ctx.strokeRect(-8, -8, 16, 18);
  // Arms, one holding the carving knife.
  ctx.strokeStyle = PALETTE.barnRed;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-12, -10);
  ctx.lineTo(-18, 2 + legSwing * 0.3);
  ctx.moveTo(12, -10);
  ctx.lineTo(20, 0 - legSwing * 0.3);
  ctx.stroke();
  ctx.save();
  ctx.translate(21, 1 - legSwing * 0.3);
  ctx.rotate(0.7);
  ctx.fillStyle = '#e8edf2';
  ctx.beginPath();
  ctx.moveTo(-2.5, 0);
  ctx.lineTo(2.5, 0);
  ctx.lineTo(1.5, 16);
  ctx.lineTo(0, 21);
  ctx.lineTo(-1.5, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#5e3d16';
  ctx.fillRect(-3, -7, 6, 7);
  ctx.restore();
  // Head + straw hat.
  ellipse(ctx, 0, -22, 10, 10, '#f2c894', PALETTE.ink);
  ellipse(ctx, 3, -23, 1.8, 1.8, PALETTE.ink);
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath();
  ctx.ellipse(0, -29, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e8c24d';
  roundRect(ctx, -8, -38, 16, 10, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Alert icon above the hat.
  if (f.mode === 'chase') {
    outlinedText(ctx, '!', f.x, f.y - 56, 30, '#ff5a3c');
  } else if (f.mode === 'search') {
    outlinedText(ctx, '?', f.x, f.y - 56, 28, PALETTE.gold);
  } else if (f.mode === 'guard') {
    outlinedText(ctx, '!!', f.x, f.y - 56, 24, '#ff5a3c');
  }
}

export function drawDog(ctx, d, time) {
  const bob = Math.sin(d.runPhase) * 1.6;
  ctx.save();
  ctx.translate(d.x, d.y + bob);
  ctx.scale(d.face, 1);
  ellipse(ctx, 0, 14 - bob, 18, 5, 'rgba(43, 26, 16, 0.3)');
  // Tail up, wagging when on the scent.
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.lineTo(-24, -12 + Math.sin(time * 10) * 3);
  ctx.stroke();
  // Body.
  ellipse(ctx, 0, 0, 19, 11, '#b07a3e', PALETTE.ink);
  ellipse(ctx, -4, -2, 9, 6, '#96652f');
  // Legs.
  ctx.fillStyle = '#96652f';
  const legSwing = Math.sin(d.runPhase * 1.5) * 4;
  ctx.fillRect(-12 + legSwing * 0.4, 7, 6, 9);
  ctx.fillRect(6 - legSwing * 0.4, 7, 6, 9);
  // Head, floppy ear, snout.
  ellipse(ctx, 16, -6, 10, 9, '#b07a3e', PALETTE.ink);
  ellipse(ctx, 12, -10, 5, 8, '#6e451e');
  ellipse(ctx, 24, -3, 6, 4.5, '#d9a05e', PALETTE.ink);
  ellipse(ctx, 28, -4, 2.6, 2.2, PALETTE.ink);
  ellipse(ctx, 17, -8, 2, 2, '#ffffff');
  ellipse(ctx, 17.6, -8, 1.1, 1.1, PALETTE.ink);
  // Red bandana.
  ctx.fillStyle = PALETTE.barnRed;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(20, 0);
  ctx.lineTo(14, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (d.mode === 'chase') outlinedText(ctx, 'WOOF!', d.x, d.y - 34, 15, '#ff5a3c');
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.kind === 'feather') {
      ellipse(ctx, 0, 0, p.size, p.size * 0.55, p.color);
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    } else if (p.kind === 'leaf') {
      ellipse(ctx, 0, 0, p.size, p.size * 0.6, p.color);
    } else {
      ellipse(ctx, 0, 0, p.size * 0.6, p.size * 0.6, p.color);
    }
    ctx.restore();
  }
}

function drawFloaters(ctx, floaters) {
  for (const f of floaters) {
    const alpha = Math.max(0, f.life / f.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    outlinedText(ctx, f.text, f.x, f.y, 19, f.color);
    ctx.restore();
  }
}

// ------------------------------------------------------------------- HUD

function drawMinimap(ctx, game) {
  const mw = 148;
  const mh = 86;
  const mx = 960 - mw - 14;
  const my = 640 - mh - 14;
  ctx.save();
  ctx.fillStyle = 'rgba(43, 26, 16, 0.82)';
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  const sx = (x) => mx + 6 + ((x - ARENA.x) / ARENA.w) * (mw - 12);
  const sy = (y) => my + 6 + ((y - ARENA.y) / ARENA.h) * (mh - 12);
  // Gate.
  const g = game.stage.gate;
  ctx.fillStyle = game.gateOpen ? '#4de678' : '#8a8a8a';
  ctx.fillRect(sx(g.x), sy(g.y), 8, 6);
  // Corn.
  ctx.fillStyle = PALETTE.gold;
  for (const p of game.pickups) {
    if (p.taken || p.kind !== 'corn') continue;
    ctx.fillRect(sx(p.x) - 2, sy(p.y) - 2, 4, 4);
  }
  // Farmer, dog, turkey.
  ellipse(ctx, sx(game.farmer.x), sy(game.farmer.y), 4.5, 4.5, '#ff5a3c');
  if (game.dog) ellipse(ctx, sx(game.dog.x), sy(game.dog.y), 3.5, 3.5, '#f2a65e');
  ellipse(ctx, sx(game.turkey.x), sy(game.turkey.y), 5, 5, '#ffffff');
  ellipse(ctx, sx(game.turkey.x), sy(game.turkey.y), 3.4, 3.4, '#3a86c8');
  text(ctx, 'MAP', mx + 24, my + 12, 10, PALETTE.gold, 'left');
  ctx.restore();
}

export function drawHud(ctx, game) {
  // Top bar.
  ctx.fillStyle = '#3a2410';
  ctx.fillRect(0, 0, 960, 78);
  ctx.fillStyle = PALETTE.pumpkin;
  ctx.fillRect(0, 78, 960, 4);
  const t = game.turkey;
  // Score.
  text(ctx, 'SCORE', 66, 20, 13, PALETTE.gold);
  outlinedText(ctx, String(game.score).padStart(5, '0'), 66, 48, 27, '#ffffff');
  // Feathers (lives).
  text(ctx, 'FEATHERS', 196, 20, 13, PALETTE.gold);
  for (let i = 0; i < 5; i++) {
    const x = 162 + i * 17;
    ctx.save();
    ctx.translate(x, 48);
    ctx.rotate(-0.4);
    ellipse(ctx, 0, 0, 5.5, 11, i < t.feathers ? '#ffd94d' : 'rgba(255,246,224,0.22)');
    ctx.restore();
  }
  // Corn.
  text(ctx, 'CORN', 318, 20, 13, PALETTE.gold);
  outlinedText(ctx, `${game.corn} / ${game.stage.cornNeeded}`, 318, 48, 26, '#ffffff');
  drawCorn(ctx, 362, 46, game.time * 2);
  // Stage name + progress pips.
  outlinedText(ctx, game.stage.name.replace(/^Stage \d+ — /, ''), 480, 30, 24, '#ffffff');
  for (let i = 0; i < STAGES.length; i++) {
    const x = 480 - (STAGES.length - 1) * 13 + i * 26;
    const done = i < game.stageIndex || game.clearedStages.includes(i);
    const current = i === game.stageIndex;
    ellipse(ctx, x, 58, 8, 8, done ? '#4de678' : current ? PALETTE.gold : 'rgba(255,246,224,0.25)', PALETTE.ink);
    text(ctx, String(i + 1), x, 59, 11, PALETTE.ink);
  }
  // Distance.
  text(ctx, 'DISTANCE', 682, 20, 13, PALETTE.gold);
  outlinedText(ctx, `${Math.round(t.distanceRun)} m`, 682, 48, 26, '#ffffff');
  // Dash meter.
  text(ctx, 'FLUTTER', 838, 20, 13, PALETTE.gold);
  ctx.fillStyle = 'rgba(255,246,224,0.2)';
  roundRect(ctx, 782, 38, 112, 16, 8);
  ctx.fill();
  ctx.fillStyle = t.dashCharge >= 1 ? '#4de678' : PALETTE.gold;
  roundRect(ctx, 782, 38, 112 * Math.min(1, t.dashCharge), 16, 8);
  ctx.fill();
  // Objective ribbon.
  const msg = game.gateOpen
    ? 'The gate is open — RUN FOR IT!'
    : `Gather ${game.stage.cornNeeded - game.corn} more corn to open the gate`;
  ctx.fillStyle = game.gateOpen ? 'rgba(46, 125, 50, 0.92)' : 'rgba(58, 36, 16, 0.88)';
  const w = ctx.measureText(msg).width + 90;
  roundRect(ctx, 480 - w / 2, 596, w, 30, 15);
  ctx.fill();
  text(ctx, msg, 480, 612, 17, '#ffffff');
  drawMinimap(ctx, game);
}

// ----------------------------------------------------------------- scene

export function drawScene(ctx, game) {
  const stage = game.stage;
  ctx.save();
  if (game.shake > 0) {
    const s = game.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawFloor(ctx, stage, game.time);
  // Hide-zone tint under tables/stalls reads as shadow cover.
  if (stage.id !== 'cornfield') {
    ctx.fillStyle = 'rgba(43, 26, 16, 0.14)';
    for (const z of stage.hideZones) ctx.fillRect(z.x, z.y, z.w, z.h);
  }
  drawGate(ctx, stage.gate, game.gateOpen, game.time);
  for (const s of stage.solids) drawSolid(ctx, s, game.time);
  // Scent trail (faint dots the dog follows).
  ctx.fillStyle = 'rgba(255, 246, 224, 0.35)';
  for (const c of game.turkey.scent) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of game.pickups) {
    if (p.taken) continue;
    if (p.kind === 'corn') drawCorn(ctx, p.x, p.y, p.bob + game.time * 2);
    else if (p.kind === 'feather') drawGoldenFeather(ctx, p.x, p.y, p.bob, game.time);
    else drawPie(ctx, p.x, p.y, p.bob + game.time * 2);
  }
  drawVisionCone(ctx, game.farmer, stage);
  drawFarmer(ctx, game.farmer, game.time);
  if (game.dog) drawDog(ctx, game.dog, game.time);
  drawTurkey(ctx, game.turkey, game.tail, game.time);
  // Knives last: a warn ring aimed at the turkey must stay visible
  // on top of the turkey sprite, or the telegraph reads as nothing.
  for (const k of game.knives) drawKnife(ctx, k);
  drawParticles(ctx, game.particles);
  drawFloaters(ctx, game.floaters);
  ctx.restore();
  drawHud(ctx, game);
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 30, ${Math.min(0.35, game.flash)})`;
    ctx.fillRect(0, 0, 960, 640);
  }
}

// --------------------------------------------------------------- screens

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(43, 26, 16, 0.92)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.pumpkin;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function dim(ctx, alpha = 0.45) {
  ctx.fillStyle = `rgba(20, 40, 14, ${alpha})`;
  ctx.fillRect(0, 0, 960, 640);
}

export function drawTitle(ctx, game) {
  drawScene(ctx, game);
  dim(ctx, 0.35);
  panel(ctx, 150, 120, 660, 400);
  outlinedText(ctx, 'GOBBLE GAUNTLET', 480, 190, 58, PALETTE.gold);
  text(ctx, '— A 5-Stage Thanksgiving Escape —', 480, 232, 24, '#ffffff');
  // Depth ribbon: the whole game in one glanceable line.
  ctx.fillStyle = PALETTE.barnRed;
  roundRect(ctx, 480 - 252, 244, 504, 30, 15);
  ctx.fill();
  text(ctx, '5 STAGES · 2 CHASERS · 6 UPGRADES · FALLING KNIVES', 480, 260, 16, '#ffffff');
  const demo = { ...game.turkey, x: 480, y: 304, hidden: false, invuln: 0, runPhase: game.time * 8, face: 1 };
  drawTurkey(ctx, demo, game.tail, game.time);
  text(ctx, 'You are the turkey. Thanksgiving is coming — you are the menu.', 480, 348, 19, PALETTE.paper);
  text(ctx, 'Outrun the farmer and Biscuit the dog, hide in the corn, dodge the', 480, 374, 19, PALETTE.paper);
  text(ctx, 'falling carving knives, keep off the oven — through all 5 stages!', 480, 400, 19, PALETTE.paper);
  text(ctx, 'WASD / Arrows or hold Mouse — run    SPACE — flutter-dash', 480, 436, 17, PALETTE.gold);
  text(ctx, 'P — pause · M — mute · S — stage select', 480, 460, 17, PALETTE.gold);
  if (game.best.score > 0) {
    text(ctx, `Best score ${game.best.score} · Best escape ${Math.round(game.best.distance)} m`, 480, 478, 15, '#b6ffb6');
  }
  outlinedText(ctx, 'PRESS ENTER OR CLICK TO RUN!', 480, 502, 26, '#7dff9a');
}

export function drawStageSelect(ctx, game) {
  drawScene(ctx, game);
  dim(ctx, 0.55);
  panel(ctx, 90, 110, 780, 420);
  outlinedText(ctx, 'CHOOSE YOUR ESCAPE', 480, 160, 38, PALETTE.gold);
  text(ctx, 'Clear a stage to unlock the next. Click a card or press 1-5.', 480, 192, 17, PALETTE.paper);
  const cardW = 138;
  const gap = 12;
  const startX = 480 - (STAGES.length * cardW + (STAGES.length - 1) * gap) / 2;
  STAGES.forEach((stage, i) => {
    const x = startX + i * (cardW + gap);
    const y = 230;
    const unlocked = i <= game.unlockedStage;
    const cleared = game.clearedStages.includes(i);
    ctx.fillStyle = unlocked ? stage.floor : '#5a5a5a';
    roundRect(ctx, x, y, cardW, 190, 12);
    ctx.fill();
    ctx.strokeStyle = cleared ? '#4de678' : PALETTE.ink;
    ctx.lineWidth = cleared ? 4 : 3;
    ctx.stroke();
    outlinedText(ctx, String(i + 1), x + cardW / 2, y + 36, 34, '#ffffff');
    text(ctx, stage.short, x + cardW / 2, y + 74, 18, PALETTE.ink);
    text(ctx, `${stage.cornNeeded} corn`, x + cardW / 2, y + 100, 14, PALETTE.ink);
    text(ctx, stage.dogStart ? 'farmer + dog' : 'farmer', x + cardW / 2, y + 120, 14, PALETTE.ink);
    text(ctx, stage.knifeEvery ? 'falling knives' : 'no knives', x + cardW / 2, y + 140, 14, PALETTE.ink);
    if (cleared) outlinedText(ctx, 'CLEARED', x + cardW / 2, y + 168, 16, '#2e7d32');
    else if (!unlocked) outlinedText(ctx, 'LOCKED', x + cardW / 2, y + 168, 16, '#eeeeee');
    else outlinedText(ctx, 'RUN!', x + cardW / 2, y + 168, 16, PALETTE.barnRed);
  });
  text(ctx, 'ENTER — run from Stage 1 · ESC — back to title', 480, 490, 16, PALETTE.gold);
}

export function drawStageIntro(ctx, game) {
  drawScene(ctx, game);
  dim(ctx, 0.4);
  panel(ctx, 180, 220, 600, 200);
  outlinedText(ctx, game.stage.name, 480, 280, 36, PALETTE.gold);
  text(ctx, game.stage.intro, 480, 326, 18, '#ffffff');
  text(ctx, `Gather ${game.stage.cornNeeded} corn, then reach the gate.`, 480, 356, 17, PALETTE.paper);
  outlinedText(ctx, 'PRESS ENTER TO RUN!', 480, 392, 24, '#7dff9a');
}

export function drawPaused(ctx, game) {
  drawScene(ctx, game);
  dim(ctx, 0.5);
  panel(ctx, 300, 230, 360, 180);
  outlinedText(ctx, 'PAUSED', 480, 290, 40, PALETTE.gold);
  text(ctx, 'P or ENTER — keep running', 480, 340, 18, '#ffffff');
  text(ctx, 'Q — back to title', 480, 368, 18, PALETTE.paper);
}

export function drawUpgrade(ctx, game) {
  drawScene(ctx, game);
  dim(ctx, 0.5);
  panel(ctx, 110, 150, 740, 340);
  outlinedText(ctx, 'STAGE CLEAR!', 480, 200, 40, '#7dff9a');
  text(ctx, 'Pick one upgrade for the road ahead — click or press 1-3.', 480, 238, 18, '#ffffff');
  const cardW = 220;
  const gap = 16;
  const startX = 480 - (3 * cardW + 2 * gap) / 2;
  game.upgradeChoices.forEach((u, i) => {
    const x = startX + i * (cardW + gap);
    const y = 272;
    ctx.fillStyle = PALETTE.paper;
    roundRect(ctx, x, y, cardW, 150, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.pumpkin;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    outlinedText(ctx, String(i + 1), x + cardW / 2, y + 30, 26, PALETTE.barnRed);
    text(ctx, u.name, x + cardW / 2, y + 64, 21, PALETTE.ink);
    // Wrap the description by hand into two short lines.
    const words = u.desc.split(' ');
    let line1 = '';
    let line2 = '';
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 26 && !line2) line1 = (line1 + ' ' + w).trim();
      else line2 = (line2 + ' ' + w).trim();
    }
    text(ctx, line1, x + cardW / 2, y + 96, 15, '#5e3d16');
    if (line2) text(ctx, line2, x + cardW / 2, y + 118, 15, '#5e3d16');
  });
  text(ctx, `Score so far ${game.score} · Feathers ${game.turkey.feathers}`, 480, 458, 16, PALETTE.gold);
}

export function drawEnd(ctx, game, escaped) {
  drawScene(ctx, game);
  dim(ctx, escaped ? 0.3 : 0.55);
  panel(ctx, 170, 140, 620, 360);
  if (escaped) {
    outlinedText(ctx, 'YOU ESCAPED!', 480, 210, 52, '#7dff9a');
    text(ctx, 'Five stages, one turkey, zero Thanksgiving dinner.', 480, 258, 20, '#ffffff');
    text(ctx, 'The farmer is furious. Biscuit wants a rematch.', 480, 284, 18, PALETTE.paper);
  } else {
    outlinedText(ctx, 'CAUGHT!', 480, 210, 52, '#ff5a3c');
    text(ctx, 'The farmer got his turkey after all... this time.', 480, 258, 20, '#ffffff');
    text(ctx, 'Shake those tail feathers and run it back!', 480, 284, 18, PALETTE.paper);
  }
  const demo = { ...game.turkey, x: 480, y: 336, hidden: false, invuln: 0, face: 1 };
  drawTurkey(ctx, demo, game.tail, game.time);
  text(
    ctx,
    `Score ${game.score}   Distance ${Math.round(game.turkey.distanceRun)} m   Stages cleared ${game.clearedStages.length} / 5`,
    480,
    392,
    19,
    PALETTE.gold,
  );
  text(ctx, `Best score ${game.best.score} · Best escape ${Math.round(game.best.distance)} m`, 480, 420, 16, PALETTE.paper);
  if (game.newTail) text(ctx, `New tail unlocked: ${game.newTail}!`, 480, 444, 17, '#ffd94d');
  outlinedText(ctx, 'PRESS ENTER TO RUN AGAIN', 480, 472, 26, '#7dff9a');
}
