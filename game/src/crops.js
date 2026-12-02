// Sprout Hollow — crop catalogue.
// Every crop is original to this game: its own name, palette, schedule and payoff.
// A crop's `days` is how many watered days it needs from seed to ready.
// `seasons` lists the seasons it loves: in a loved season it grows at full speed,
// anywhere else it needs twice as many watered days. `yield` is how many pieces
// one ready plot gives; `sell` is the coin price of one piece.

export const CROPS = {
  sunpetal: {
    id: 'sunpetal',
    name: 'Sunpetal',
    days: 2,
    seedCost: 4,
    sell: 6,
    yield: 1,
    seasons: ['spring', 'summer', 'autumn'],
    leaf: '#3f9e4d',
    bloom: '#ffd94d',
    blurb: 'Fast and cheerful. The first thing every gardener plants.',
  },
  starcarrot: {
    id: 'starcarrot',
    name: 'Star Carrot',
    days: 2,
    seedCost: 5,
    sell: 8,
    yield: 1,
    seasons: ['spring', 'autumn'],
    leaf: '#4caf50',
    bloom: '#ff8c42',
    blurb: 'Sweet roots. Loves cool soil, sulks in summer heat.',
  },
  moonberry: {
    id: 'moonberry',
    name: 'Moonberry',
    days: 3,
    seedCost: 8,
    sell: 12,
    yield: 2,
    seasons: ['spring', 'summer'],
    leaf: '#5b8c5a',
    bloom: '#b388eb',
    blurb: 'Berries that glow faintly at dusk. Two per bush.',
  },
  emberpepper: {
    id: 'emberpepper',
    name: 'Ember Pepper',
    days: 4,
    seedCost: 12,
    sell: 20,
    yield: 2,
    seasons: ['summer'],
    leaf: '#2e7d32',
    bloom: '#e53935',
    blurb: 'Hot as a summer afternoon. Worth the wait, worth the water.',
  },
  frostturnip: {
    id: 'frostturnip',
    name: 'Frost Turnip',
    days: 3,
    seedCost: 9,
    sell: 14,
    yield: 2,
    seasons: ['autumn'],
    leaf: '#7cb342',
    bloom: '#eceff1',
    blurb: 'Crisp and patient. Autumn is when it shines.',
  },
  goldenpumpkin: {
    id: 'goldenpumpkin',
    name: 'Golden Pumpkin',
    days: 5,
    seedCost: 18,
    sell: 30,
    yield: 1,
    seasons: ['autumn'],
    leaf: '#33691e',
    bloom: '#ff9800',
    blurb: 'The slow king of the patch. One pumpkin, one small fortune.',
  },
};

export const CROP_LIST = Object.values(CROPS);

/** Growth stages a crop passes through, as a share of its watered days. */
export const STAGES = ['seed', 'sprout', 'growing', 'mature', 'ready'];

/** Stage index (0-4) for a crop that has had `watered` watered days out of `days`. */
export function stageOf(crop, watered) {
  if (watered <= 0) return 0;
  if (watered >= crop.days) return 4;
  const share = watered / crop.days;
  if (share < 0.34) return 1;
  if (share < 0.67) return 2;
  return 3;
}

/** True when the crop loves the given season. */
export function lovesSeason(crop, seasonId) {
  return crop.seasons.includes(seasonId);
}
