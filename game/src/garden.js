// Sprout Hollow — the garden itself: plots, planting, watering, harvest.
// A plot holds a crop (or nothing), how many watered days it has banked,
// its moisture (0-2) and its soil fertility (0-3). Water and soil carry
// between days, so the choices you make today shape tomorrow's growth.

import { CROPS, lovesSeason } from './crops.js';
import { seasonOf, rollWeather } from './seasons.js';

export const COLS = 6;
export const ROWS = 4;

export function newPlot() {
  return { crop: null, watered: 0, moisture: 0, fertility: 3 };
}

/** A fresh game state. */
export function newGame() {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) plots.push(newPlot());
  return {
    day: 1,
    coins: 30,
    seeds: { sunpetal: 2, starcarrot: 2, moonberry: 0, emberpepper: 0, frostturnip: 0, goldenpumpkin: 0 },
    harvest: { sunpetal: 0, starcarrot: 0, moonberry: 0, emberpepper: 0, frostturnip: 0, goldenpumpkin: 0 },
    plots,
    weather: 'sunny',
    selectedSeed: 'sunpetal',
    tool: 'plant',
    earned: 0,
    harvestedCount: 0,
    plantedCount: 0,
    message: 'Welcome to Sprout Hollow! Pick a seed, click a bed to plant.',
    over: false,
    rng: Math.random,
  };
}

/** Coins a plot's ready crop is worth right now. */
export function plotValue(plot) {
  if (!plot.crop) return 0;
  const crop = CROPS[plot.crop];
  return crop.sell * crop.yield;
}

/** Plant the selected seed on a plot. Returns a message for the player. */
export function plantAt(state, index) {
  const plot = state.plots[index];
  if (!plot) return 'No bed there.';
  if (plot.crop) return 'Something already grows here.';
  const id = state.selectedSeed;
  if ((state.seeds[id] ?? 0) <= 0) return `No ${CROPS[id].name} seeds left — buy more in the shop.`;
  state.seeds[id] -= 1;
  plot.crop = id;
  plot.watered = 0;
  plot.moisture = 0;
  state.plantedCount += 1;
  return `${CROPS[id].name} planted. Water it so it grows!`;
}

/** Water a plot. Returns a message for the player. */
export function waterAt(state, index) {
  const plot = state.plots[index];
  if (!plot) return 'No bed there.';
  if (!plot.crop) return 'Nothing to water here yet.';
  if (plot.moisture >= 2) return 'This bed is soaked already.';
  plot.moisture += 1;
  return 'Splish! Watered.';
}

/** Harvest a ready plot. Returns a message for the player. */
export function harvestAt(state, index) {
  const plot = state.plots[index];
  if (!plot) return 'No bed there.';
  if (!plot.crop) return 'Nothing grows here.';
  const crop = CROPS[plot.crop];
  if (plot.watered < crop.days) return `${crop.name} is not ready yet — keep watering.`;
  state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + crop.yield;
  const value = crop.sell * crop.yield;
  state.coins += value;
  state.earned += value;
  state.harvestedCount += crop.yield;
  plot.crop = null;
  plot.watered = 0;
  plot.moisture = 0;
  plot.fertility = Math.max(0, plot.fertility - 1);
  return `Harvested ${crop.yield} ${crop.name} (+${value} coins).`;
}

/** Clear a plot with the shovel; resting the soil restores one fertility. */
export function clearAt(state, index) {
  const plot = state.plots[index];
  if (!plot) return 'No bed there.';
  if (!plot.crop) {
    plot.fertility = Math.min(3, plot.fertility + 1);
    return 'Soil rested. Fertility up.';
  }
  plot.crop = null;
  plot.watered = 0;
  plot.moisture = 0;
  plot.fertility = Math.min(3, plot.fertility + 1);
  return 'Cleared. The soil thanks you.';
}

/** Buy one seed of a crop. Returns a message for the player. */
export function buySeed(state, id) {
  const crop = CROPS[id];
  if (!crop) return 'Unknown seed.';
  if (state.coins < crop.seedCost) return `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`;
  state.coins -= crop.seedCost;
  state.seeds[id] = (state.seeds[id] ?? 0) + 1;
  state.selectedSeed = id;
  return `Bought 1 ${crop.name} seed.`;
}

/**
 * End the day: watered crops bank a growth day (half speed out of season or
 * on tired soil), moisture drains, rain waters everything free, and the
 * calendar moves on. Returns a short summary for the player.
 */
export function endDay(state) {
  if (state.over) return 'The season is over — start a new one!';
  const season = seasonOf(state.day);
  let grew = 0;
  let thirsty = 0;
  for (const plot of state.plots) {
    if (!plot.crop) {
      // An empty bed rests and regains a little fertility.
      plot.fertility = Math.min(3, plot.fertility + 1);
      continue;
    }
    const crop = CROPS[plot.crop];
    const wet = plot.moisture > 0 || state.weather === 'rainy';
    if (!wet) {
      thirsty += 1;
    } else {
      // Growth is never slower than half speed: tired soil or a wrong
      // season each cost half, but they never stack below half.
      let rate = 1;
      if (!lovesSeason(crop, season.id)) rate = 0.5;
      if (plot.fertility === 0) rate = Math.min(rate, 0.5);
      plot._half = (plot._half ?? 0) + rate;
      if (plot._half >= 1) {
        plot.watered += 1;
        plot._half -= 1;
        grew += 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
  }
  state.day += 1;
  if (state.day > 30) {
    state.over = true;
    return `Season over! You earned ${state.earned} coins and harvested ${state.harvestedCount} crops.`;
  }
  state.weather = rollWeather(state.rng);
  const bits = [];
  if (grew > 0) bits.push(`${grew} crop${grew > 1 ? 's' : ''} grew`);
  if (thirsty > 0) bits.push(`${thirsty} thirsty — water them`);
  if (state.weather === 'rainy') bits.push('rain is coming, free watering');
  const summary = bits.length > 0 ? bits.join('. ') + '.' : 'A quiet night in the garden.';
  return `Day ${state.day} — ${seasonOf(state.day).name}. ${summary}`;
}
