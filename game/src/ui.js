// Sprout Hollow — the HUD: calendar, inventory, shop, tools and quests.
// The garden itself is canvas; everything the player reads and clicks
// around it is plain DOM, so it stays crisp in screenshots.

import { CROPS, CROP_LIST } from './crops.js';
import { SEASONS, WEATHER_LABEL, seasonOf } from './seasons.js';
import { TOOLS } from './input.js';
import { plotValue } from './garden.js';

function el(id) {
  return document.getElementById(id);
}

/** Build the 30-day calendar strip once. */
export function buildCalendar() {
  const strip = el('calendar');
  strip.innerHTML = '';
  for (let day = 1; day <= 30; day++) {
    const season = seasonOf(day);
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    cell.id = `cal-${day}`;
    cell.style.setProperty('--season', season.color);
    cell.textContent = day;
    cell.title = `${season.name} — Day ${day}`;
    strip.appendChild(cell);
  }
}

/** Refresh every HUD number from the live state. */
export function refreshHUD(state) {
  el('day-label').textContent = `Day ${Math.min(state.day, 30)} / 30`;
  el('season-label').textContent = seasonOf(Math.min(state.day, 30)).name;
  el('season-label').style.background = seasonOf(Math.min(state.day, 30)).color;
  el('weather-label').textContent = WEATHER_LABEL[state.weather];
  el('coins-label').textContent = `${state.coins} coins`;
  el('earned-label').textContent = `Earned ${state.earned}c · Harvested ${state.harvestedCount}`;

  // Calendar: today highlighted, past days dimmed.
  for (let day = 1; day <= 30; day++) {
    const cell = el(`cal-${day}`);
    if (!cell) continue;
    cell.classList.toggle('today', day === state.day && !state.over);
    cell.classList.toggle('past', day < state.day);
  }

  // Seed inventory + shop: one row per crop.
  const list = el('seed-list');
  list.innerHTML = '';
  for (const crop of CROP_LIST) {
    const row = document.createElement('div');
    row.className = 'seed-row' + (state.selectedSeed === crop.id ? ' selected' : '');
    const ready = state.harvest[crop.id] ?? 0;
    const value = state.plots.reduce((sum, p) => (p.crop === crop.id && p.watered >= crop.days ? sum + plotValue(p) : sum), 0);
    const sub = [];
    if (value > 0) sub.push(`${value}c ready in beds`);
    row.innerHTML =
      `<span class="dot" style="background:${crop.bloom}"></span>` +
      `<span class="seed-name">${crop.name}</span>` +
      `<span class="seed-info">${crop.days}d·${crop.sell}c</span>` +
      `<span class="seed-count">Seeds: ${state.seeds[crop.id] ?? 0}</span>` +
      `<button data-buy="${crop.id}">Buy ${crop.seedCost}c</button>` +
      (sub.length > 0 ? `<span class="seed-sub">${sub.join(' · ')}</span>` : '');
    row.addEventListener('click', (event) => {
      if (event.target.dataset.buy) return;
      state.selectedSeed = crop.id;
      state.tool = 'plant';
      setMessage(`${crop.name} seeds selected.`);
      refreshHUD(state);
    });
    list.appendChild(row);
  }
  list.querySelectorAll('button[data-buy]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      window.__sproutBuy(button.dataset.buy);
    });
  });

  // Tools.
  const tools = el('tool-list');
  tools.innerHTML = '';
  for (const tool of TOOLS) {
    const button = document.createElement('button');
    button.className = 'tool-btn' + (state.tool === tool.id ? ' active' : '');
    button.textContent = `${tool.name} (${tool.key})`;
    button.title = tool.hint;
    button.addEventListener('click', () => {
      state.tool = tool.id;
      setMessage(`${tool.name} — ${tool.hint}`);
      refreshHUD(state);
    });
    tools.appendChild(button);
  }

  // Quests: small goals that give the season shape.
  const quests = [
    { text: 'Plant 6 crops', done: state.plantedCount >= 6, progress: `${Math.min(state.plantedCount, 6)}/6` },
    { text: 'Harvest 20 crops', done: state.harvestedCount >= 20, progress: `${Math.min(state.harvestedCount, 20)}/20` },
    { text: 'Earn 300 coins', done: state.earned >= 300, progress: `${Math.min(state.earned, 300)}/300` },
    { text: 'Grow a Golden Pumpkin', done: (state.harvest.goldenpumpkin ?? 0) > 0 || state.plots.some((p) => p.crop === 'goldenpumpkin' && p.watered >= CROPS.goldenpumpkin.days), progress: (state.harvest.goldenpumpkin ?? 0) > 0 || state.plots.some((p) => p.crop === 'goldenpumpkin' && p.watered >= CROPS.goldenpumpkin.days) ? 'done' : '0/1' },
  ];
  const questBox = el('quest-list');
  questBox.innerHTML = '';
  for (const q of quests) {
    const item = document.createElement('div');
    item.className = 'quest' + (q.done ? ' done' : '');
    item.textContent = `${q.done ? '✓' : '○'} ${q.text} — ${q.progress}`;
    questBox.appendChild(item);
  }

  // End Day button.
  const endBtn = el('end-day');
  endBtn.disabled = state.over;
  endBtn.textContent = state.over ? 'Season Over' : 'End Day (Space)';
}

/** Show a one-line message to the player. */
export function setMessage(text) {
  const box = el('message');
  if (box) box.textContent = text;
}

/** The season-over panel, shown once when day 30 ends. */
export function showSummary(state) {
  const panel = el('summary');
  panel.style.display = 'block';
  el('summary-text').textContent =
    `You earned ${state.earned} coins, harvested ${state.harvestedCount} crops ` +
    `and planted ${state.plantedCount} seeds across 30 days of Spring, Summer and Autumn.`;
}
