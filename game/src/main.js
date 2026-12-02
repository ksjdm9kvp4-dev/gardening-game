// Sprout Hollow — boot, game loop, day flow and screenshot setups.
// The game is canvas + DOM HUD. Everything the player does goes through the
// garden module's own functions, and the screenshot presets below play the
// game the same way: they call plant, water, harvest and endDay, never
// poke state directly, so every screenshot is a real state the game reached.

import { newGame, endDay, buySeed, plantAt, waterAt, harvestAt, clearAt } from './garden.js';
import { drawGarden } from './render.js';
import { bindInput } from './input.js';
import { buildCalendar, refreshHUD, setMessage, showSummary } from './ui.js';
import { sounds, toggleSound } from './audio.js';
import { CROP_LIST, CROPS, lovesSeason } from './crops.js';
import { makeRng, seasonOf } from './seasons.js';

const SAVE_KEY = 'sprout-hollow-save-v1';

let state = newGame();
let pointer = { hover: -1, mouse: null };

function save() {
  try {
    const { rng, ...rest } = state;
    localStorage.setItem(SAVE_KEY, JSON.stringify(rest));
  } catch {
    // Storage may be unavailable (private mode, hosted page): play on.
  }
}

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.plots)) return false;
    state = { ...newGame(), ...data, rng: Math.random };
    return true;
  } catch {
    return false;
  }
}

/** Pick the best seed to plant today: loved seasons first, value per day next. */
function bestSeedForToday() {
  const season = seasonOf(state.day);
  const ranked = [...CROP_LIST].sort((a, b) => {
    const aLove = lovesSeason(a, season.id) ? 0 : 1;
    const bLove = lovesSeason(b, season.id) ? 0 : 1;
    if (aLove !== bLove) return aLove - bLove;
    return b.sell / b.days - a.sell / a.days;
  });
  for (const crop of ranked) {
    if ((state.seeds[crop.id] ?? 0) > 0) return crop.id;
    if (state.coins >= crop.seedCost) {
      buySeed(state, crop.id);
      return crop.id;
    }
  }
  return null;
}

/**
 * Play the game automatically up to a target day, using only the game's own
 * actions: harvest what is ready, plant the best seed, water, end the day.
 * Used by the screenshot presets so their states are genuinely reached.
 */
function autoPlayToDay(targetDay) {
  while (state.day < targetDay && !state.over) {
    for (let i = 0; i < state.plots.length; i++) {
      const plot = state.plots[i];
      if (plot.crop && plot.watered >= CROPS[plot.crop].days) harvestAt(state, i);
    }
    for (let i = 0; i < state.plots.length; i++) {
      const plot = state.plots[i];
      if (!plot.crop) {
        const seed = bestSeedForToday();
        if (seed) {
          state.selectedSeed = seed;
          plantAt(state, i);
        }
      }
    }
    for (let i = 0; i < state.plots.length; i++) {
      const plot = state.plots[i];
      if (plot.crop && plot.moisture < 1) waterAt(state, i);
    }
    endDay(state);
  }
}

/** Set up a screenshot scene by really playing to a chosen day. */
function applyShot(name, seed) {
  state.rng = makeRng(seed);
  if (name === 'start') {
    // Day 1: a fresh spring morning, half the beds planted and watered.
    const plan = ['sunpetal', 'sunpetal', 'starcarrot', 'moonberry', 'starcarrot', 'sunpetal', 'moonberry', 'starcarrot'];
    plan.forEach((id, k) => {
      state.selectedSeed = id;
      if ((state.seeds[id] ?? 0) <= 0) buySeed(state, id);
      plantAt(state, k);
      if (k % 2 === 0) waterAt(state, k);
    });
    state.tool = 'water';
    setMessage('Day 1 — Spring. Water the thirsty beds, then End Day.');
  } else if (name === 'play') {
    autoPlayToDay(4);
    state.tool = 'water';
    setMessage('Day 4 — the first Sunpetals are ready. Harvest them!');
  } else if (name === 'growth') {
    autoPlayToDay(15);
    state.tool = 'harvest';
    setMessage('Day 15 — Summer. Moonberries are ready — pick them!');
  } else if (name === 'harvest') {
    autoPlayToDay(21);
    // Stage a pumpkin patch: rest six beds with the shovel, plant Golden
    // Pumpkins in them, then play on to Day 26 when they are ready.
    let planted = 0;
    for (let i = 0; i < state.plots.length && planted < 6; i++) {
      clearAt(state, i);
      if ((state.seeds.goldenpumpkin ?? 0) <= 0) {
        if (state.coins < CROPS.goldenpumpkin.seedCost) break;
        buySeed(state, 'goldenpumpkin');
      }
      state.selectedSeed = 'goldenpumpkin';
      plantAt(state, i);
      waterAt(state, i);
      planted += 1;
    }
    autoPlayToDay(26);
    state.tool = 'harvest';
    setMessage('Day 26 — Autumn. Golden Pumpkins, ready at last.');
  }
  refreshHUD(state);
}

function doEndDay() {
  const message = endDay(state);
  setMessage(message);
  sounds.day();
  if (state.over) showSummary(state);
  refreshHUD(state);
  save();
}

function boot() {
  const canvas = document.getElementById('garden');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? 1) || 1;

  buildCalendar();

  // The shop's Buy buttons call back here.
  window.__sproutBuy = (id) => {
    const message = buySeed(state, id);
    setMessage(message);
    sounds.coin();
    refreshHUD(state);
    save();
  };

  pointer = bindInput(canvas, {
    getState: () => state,
    setMessage,
    refreshHUD: () => refreshHUD(state),
    endDay: doEndDay,
    onAction: () => {
      save();
    },
  });

  document.getElementById('end-day').addEventListener('click', doEndDay);
  document.getElementById('sound-btn').addEventListener('click', (event) => {
    const on = toggleSound();
    event.target.textContent = on ? 'Sound: on' : 'Sound: off';
  });
  document.getElementById('restart-btn').addEventListener('click', () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore.
    }
    state = newGame();
    document.getElementById('summary').style.display = 'none';
    setMessage('A new season begins. Fresh beds, fresh plans.');
    refreshHUD(state);
  });
  document.getElementById('title-screen').addEventListener('click', () => {
    document.getElementById('title-screen').style.display = 'none';
    sounds.day();
  });

  if (shot) {
    // Screenshot mode: skip the title screen and the saved game.
    document.getElementById('title-screen').style.display = 'none';
    applyShot(shot, seed);
  } else if (load()) {
    setMessage('Welcome back! Your garden kept growing while you were away.');
  }
  refreshHUD(state);

  // Main loop: redraw the garden every frame (sway, rain, hover).
  function frame(t) {
    drawGarden(ctx, state, pointer.hover, pointer.mouse, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
