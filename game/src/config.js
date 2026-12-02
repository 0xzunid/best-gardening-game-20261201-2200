// config.js — Verdant Vale tuning: crops, seasons, prices, palette.
// Every number the game balances on lives here so the other files stay
// about behaviour, not magic constants.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Four crops, each on its own schedule: fast-and-cheap lettuce against
// slow-and-rich pumpkin, with a season that pays one of them extra.
export const CROPS = [
  {
    id: 'lettuce', name: 'Vale Lettuce', emoji: '🥬',
    days: 2, seedCost: 2, sellPrice: 6,
    bonusSeason: 'spring', bonusMult: 1.5,
    colour: '#7ec850', ripeColour: '#a5e075',
    blurb: 'Fast and forgiving. Ready in 2 days.',
  },
  {
    id: 'carrot', name: 'Ember Carrot', emoji: '🥕',
    days: 3, seedCost: 3, sellPrice: 10,
    bonusSeason: 'summer', bonusMult: 1.5,
    colour: '#e8823a', ripeColour: '#f2a35e',
    blurb: 'Steady earner. Ready in 3 days.',
  },
  {
    id: 'tomato', name: 'Sun Tomato', emoji: '🍅',
    days: 4, seedCost: 5, sellPrice: 16,
    bonusSeason: 'summer', bonusMult: 1.5,
    colour: '#d94f3d', ripeColour: '#ef6a55',
    blurb: 'Loves the summer sun. Ready in 4 days.',
  },
  {
    id: 'pumpkin', name: 'Moon Pumpkin', emoji: '🎃',
    days: 6, seedCost: 8, sellPrice: 30,
    bonusSeason: 'autumn', bonusMult: 1.5,
    colour: '#e08a1e', ripeColour: '#f5a83d',
    blurb: 'Slow, heavy, worth it. Ready in 6 days.',
  },
];

// Growth stages a crop is drawn in. STAGE_COUNT - 1 is ripe and harvestable.
export const STAGES = ['seed', 'sprout', 'growing', 'leafy', 'ripe'];
export const STAGE_COUNT = STAGES.length;

// Four seasons of seven days each make one garden year.
export const SEASONS = [
  { id: 'spring', name: 'Spring', emoji: '🌸', days: 7, growth: 1.0, waterKeep: 1.0, sky: ['#a8d8f0', '#d8f0e0'] },
  { id: 'summer', name: 'Summer', emoji: '☀️', days: 7, growth: 1.0, waterKeep: 0.7, sky: ['#8ec9ee', '#f7e8b0'] },
  { id: 'autumn', name: 'Autumn', emoji: '🍂', days: 7, growth: 1.0, waterKeep: 1.0, sky: ['#e8c890', '#f0d8a8'] },
  { id: 'winter', name: 'Winter', emoji: '❄️', days: 7, growth: 0.5, waterKeep: 1.2, sky: ['#c8d8e8', '#e8eef4'] },
];
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = SEASONS.length;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASON_COUNT; // 28

export const START_COINS = 20;
export const START_SEEDS = { lettuce: 2, carrot: 2, tomato: 1, pumpkin: 1 };
export const BEETLE_BONUS = 5;      // coins for clicking the golden beetle
export const GRANT_COINS = 5;        // community grant when truly broke
export const GRANT_SEEDS = 2;        // lettuce seeds in the grant
export const WATER_FULL = 100;
export const WATER_DRAIN = 45;       // moisture lost overnight
export const GROWTH_PER_DAY = 1;     // stage progress per watered day

// The garden: 4 beds in a 2x2 arrangement, each 3 plots wide, 2 deep.
export const BEDS = [
  { id: 'A', col: 0, row: 0 },
  { id: 'B', col: 1, row: 0 },
  { id: 'C', col: 0, row: 1 },
  { id: 'D', col: 1, row: 1 },
];
export const PLOTS_WIDE = 3;
export const PLOTS_DEEP = 2;
export const PLOT_SIZE = 74;
export const PLOT_GAP = 10;
export const BED_GAP_X = 46;
export const BED_GAP_Y = 40;
// Garden origin (top-left of bed A) inside the 1280x720 canvas.
export const GARDEN_X = 300;
export const GARDEN_Y = 132;

export const PLAYER_SPEED = 260; // px per second
export const PLAYER_RADIUS = 15;

export const PALETTE = {
  grassLight: '#8fce6a',
  grassDark: '#79bd58',
  soilDry: '#8a6242',
  soilWet: '#5e4128',
  soilEdge: '#6b4a2e',
  path: '#d9c08a',
  fence: '#a97c50',
  hud: '#fff8e7',
  hudEdge: '#8a6d3b',
  ink: '#3a2c1c',
  panel: '#fffdf5',
};

export const BEST_KEY = 'verdant-vale-best-coins';
