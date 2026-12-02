// Sprout Hollow — canvas drawing: beds, crops at every stage, weather.
// All art is drawn with canvas shapes, original to this game. No images,
// no fonts from the network: the whole garden is code.

import { COLS, ROWS } from './garden.js';
import { CROPS, stageOf } from './crops.js';
import { seasonOf } from './seasons.js';

export const PLOT = 126;
export const GAP = 12;
export const ORIGIN_X = 18;
export const ORIGIN_Y = 58;

/** Pixel rect of a plot index. */
export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: ORIGIN_X + col * (PLOT + GAP),
    y: ORIGIN_Y + row * (PLOT + GAP),
    w: PLOT,
    h: PLOT,
  };
}

/** Which plot index sits under canvas point (x, y), or -1. */
export function plotAt(x, y) {
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, color, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 2.4, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at a growth stage inside a plot rect. */
function drawCrop(ctx, crop, stage, cx, cy, t) {
  const sway = Math.sin(t / 500 + cx) * 2;
  ctx.save();
  ctx.translate(cx + sway, cy);
  if (stage === 0) {
    // Seeds: three little dots in the soil.
    ctx.fillStyle = '#fff8e1';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(dx, 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const stemH = stage === 1 ? 16 : stage === 2 ? 30 : stage === 3 ? 42 : 46;
  const leafSize = stage === 1 ? 10 : stage === 2 ? 16 : 22;
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.quadraticCurveTo(3, -stemH / 2, 0, -stemH);
  ctx.stroke();
  // Leaves.
  drawLeaf(ctx, -8, -stemH * 0.45, leafSize, crop.leaf, -0.7);
  drawLeaf(ctx, 8, -stemH * 0.6, leafSize, crop.leaf, 0.7);
  if (stage >= 2) drawLeaf(ctx, 0, -stemH * 0.3, leafSize * 0.9, crop.leaf, -0.2);
  if (stage >= 3) {
    // Buds.
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(-6, -stemH - 4, 5, 0, Math.PI * 2);
    ctx.arc(7, -stemH - 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 4) {
    // Full bloom / fruit: a cluster in the crop's colour, plus sparkle.
    ctx.fillStyle = crop.bloom;
    for (const [dx, dy, r] of [[-12, -stemH - 2, 9], [10, -stemH - 10, 9], [0, -stemH - 16, 10]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(4, -stemH - 18, 2.5, 0, Math.PI * 2);
    ctx.arc(-14, -stemH - 6, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw a little watering can next to the cursor when the water tool is on. */
function drawCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5c9ded';
  roundRect(ctx, -14, -8, 26, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#3f7fd0';
  ctx.fillRect(10, -2, 14, 5);
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(30, -6);
  ctx.lineTo(30, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3f7fd0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-16, 2, 7, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7ec8f7';
  for (const [dx, dy] of [[26, 10], [30, 16], [22, 18]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw the whole garden. `hover` is the plot index under the mouse (-1 if
 * none), `mouse` is the cursor position for the watering can, `t` is the
 * animation clock in ms.
 */
export function drawGarden(ctx, state, hover, mouse, t) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const season = seasonOf(state.day);
  // Sky.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, W, H);
  // Sun or clouds.
  if (state.weather === 'sunny') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(W - 70, 34, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.weather === 'cloudy') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [x, y] of [[W - 150, 30], [W - 110, 22], [W - 60, 32]]) {
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Grass strip behind the beds.
  ctx.fillStyle = '#7cc46a';
  ctx.fillRect(0, ORIGIN_Y - 12, W, H - ORIGIN_Y + 12);
  // Beds.
  for (let i = 0; i < COLS * ROWS; i++) {
    const plot = state.plots[i];
    const r = plotRect(i);
    const wet = plot.moisture > 0;
    const soil = wet ? '#6d4c41' : plot.fertility === 0 ? '#a1887f' : '#8d6e63';
    ctx.fillStyle = soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + (r.h / 4) * f);
      ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * f);
      ctx.stroke();
    }
    // Moisture drops.
    if (wet) {
      ctx.fillStyle = '#4fc3f7';
      for (const [dx, dy] of [[r.x + 16, r.y + 16], [r.x + r.w - 20, r.y + 22]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Crop.
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      const stage = stageOf(crop, plot.watered);
      drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 26, t);
      if (stage === 4) {
        // Ready glow.
        ctx.strokeStyle = 'rgba(255,215,77,0.9)';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
        ctx.stroke();
      }
    }
    // Hover outline.
    if (i === hover) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
      ctx.stroke();
    }
  }
  // Rain.
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120,180,255,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = (i * 53 + (t / 12) % 60) % W;
      const y = (i * 97 + (t / 6) % H) % H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
      ctx.stroke();
    }
  }
  // Watering can follows the cursor when the water tool is active.
  if (state.tool === 'water' && mouse) drawCan(ctx, mouse.x + 18, mouse.y - 6);
}
