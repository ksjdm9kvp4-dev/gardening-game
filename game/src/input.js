// Sprout Hollow — mouse and keyboard input.
// Click a bed to use the active tool on it. Keys 1-4 pick a tool,
// 5-0 pick a seed, Space ends the day, H harvests the hovered bed.

import { plotAt } from './render.js';
import { plantAt, waterAt, harvestAt, clearAt } from './garden.js';
import { CROP_LIST } from './crops.js';

export const TOOLS = [
  { id: 'plant', name: 'Plant', key: '1', hint: 'Click a bed to plant the selected seed' },
  { id: 'water', name: 'Water', key: '2', hint: 'Click a bed to water it' },
  { id: 'harvest', name: 'Harvest', key: '3', hint: 'Click a ready crop to harvest it' },
  { id: 'clear', name: 'Shovel', key: '4', hint: 'Click a bed to clear it and rest the soil' },
];

/**
 * Wire up the canvas and keyboard. `hooks` gives the input layer the live
 * game state and the callbacks it needs: getState, setMessage, refreshHUD,
 * endDay, onAction. Returns the hover/mouse tracking object the renderer
 * reads every frame.
 */
export function bindInput(canvas, hooks) {
  const pointer = { hover: -1, mouse: null };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function useTool(index) {
    const state = hooks.getState();
    if (state.over) return;
    let message;
    if (state.tool === 'plant') message = plantAt(state, index);
    else if (state.tool === 'water') message = waterAt(state, index);
    else if (state.tool === 'harvest') message = harvestAt(state, index);
    else message = clearAt(state, index);
    hooks.setMessage(message);
    hooks.refreshHUD();
    hooks.onAction();
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    pointer.mouse = p;
    pointer.hover = plotAt(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    pointer.hover = -1;
    pointer.mouse = null;
  });
  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(event);
    const index = plotAt(p.x, p.y);
    if (index >= 0) useTool(index);
  });

  window.addEventListener('keydown', (event) => {
    const state = hooks.getState();
    if (event.code === 'Space') {
      event.preventDefault();
      if (!state.over) hooks.endDay();
      return;
    }
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) {
      state.tool = tool.id;
      hooks.setMessage(`${tool.name} — ${tool.hint}`);
      hooks.refreshHUD();
      return;
    }
    const seedIndex = ['5', '6', '7', '8', '9', '0'].indexOf(event.key);
    if (seedIndex >= 0 && seedIndex < CROP_LIST.length) {
      state.selectedSeed = CROP_LIST[seedIndex].id;
      state.tool = 'plant';
      hooks.setMessage(`${CROP_LIST[seedIndex].name} seeds selected.`);
      hooks.refreshHUD();
    }
  });

  return pointer;
}
