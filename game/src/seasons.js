// Sprout Hollow — seasons, the calendar and the weather.
// One season is 30 days: Spring (1-10), Summer (11-20), Autumn (21-30).
// The calendar strip on screen shows all 30 days; today is marked, past days
// are dimmed, and each season has its own colour. Weather is rolled every
// morning: rain waters every plot for free, which makes rainy days precious.

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: [1, 10], color: '#8bc34a', sky: '#bfe3ff' },
  { id: 'summer', name: 'Summer', days: [11, 20], color: '#ffb300', sky: '#ffe082' },
  { id: 'autumn', name: 'Autumn', days: [21, 30], color: '#e65100', sky: '#ffccbc' },
];

export const SEASON_LENGTH = 30;

/** The season a day number (1-30) belongs to. */
export function seasonOf(day) {
  for (const s of SEASONS) {
    if (day >= s.days[0] && day <= s.days[1]) return s;
  }
  return SEASONS[SEASONS.length - 1];
}

/** Small deterministic RNG (mulberry32) so screenshot setups are repeatable. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Roll the morning weather with the given random function.
 * Sunny 70% — a plain working day. Rainy 20% — every plot is watered free.
 * Cloudy 10% — nothing special, just grey.
 */
export function rollWeather(rnd) {
  const r = rnd();
  if (r < 0.2) return 'rainy';
  if (r < 0.3) return 'cloudy';
  return 'sunny';
}

export const WEATHER_LABEL = {
  sunny: 'Sunny',
  rainy: 'Rainy — free watering!',
  cloudy: 'Cloudy',
};
