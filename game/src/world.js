// world.js — the garden itself: beds and plots, the season calendar,
// the day cycle, and the coin economy. No drawing here, only state and
// the rules that change it.
import {
  BEDS, CROPS, DAYS_PER_SEASON, GARDEN_X, GARDEN_Y, GRANT_COINS,
  GRANT_SEEDS, GROWTH_PER_DAY, PLOT_GAP, PLOT_SIZE, PLOTS_DEEP,
  PLOTS_WIDE, BED_GAP_X, BED_GAP_Y, SEASONS, SEASON_COUNT, START_COINS,
  START_SEEDS, STAGE_COUNT, WATER_DRAIN, WATER_FULL, YEAR_DAYS,
} from './config.js';
import { intRange } from './rng.js';

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOf(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASON_COUNT;
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function plotCenter(plot) {
  return { x: plot.x + PLOT_SIZE / 2, y: plot.y + PLOT_SIZE / 2 };
}

export function createPlot(bed, col, row) {
  const bedX = GARDEN_X + bed.col * (PLOTS_WIDE * PLOT_SIZE + (PLOTS_WIDE - 1) * PLOT_GAP + BED_GAP_X);
  const bedY = GARDEN_Y + bed.row * (PLOTS_DEEP * PLOT_SIZE + (PLOTS_DEEP - 1) * PLOT_GAP + BED_GAP_Y);
  return {
    bed: bed.id,
    col, row,
    x: bedX + col * (PLOT_SIZE + PLOT_GAP),
    y: bedY + row * (PLOT_SIZE + PLOT_GAP),
    crop: null,      // crop id or null when empty
    progress: 0,     // 0..1 of the crop's whole life; 1 is ripe
    water: 0,        // 0..100 moisture
    dryDays: 0,      // consecutive days without water while planted
  };
}

export function createWorld(rng) {
  const plots = [];
  for (const bed of BEDS) {
    for (let row = 0; row < PLOTS_DEEP; row++) {
      for (let col = 0; col < PLOTS_WIDE; col++) {
        plots.push(createPlot(bed, col, row));
      }
    }
  }
  // A few decorative stones and wildflowers, placed by the seed.
  const decorations = [];
  for (let i = 0; i < 9; i++) {
    decorations.push({
      kind: i % 3 === 0 ? 'stone' : 'flower',
      x: 40 + rng() * 220,
      y: 150 + rng() * 460,
      s: 0.7 + rng() * 0.6,
    });
  }
  return {
    plots,
    decorations,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvested: { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    earned: 0,          // coins earned from harvests all year
    spent: 0,           // coins spent on seeds all year
    planted: 0,
    watered: 0,
    bestDay: 0,         // most coins earned in a single day
    dayEarned: 0,
    beetle: null,       // { x, y, until } while the golden beetle is out
    beetleTimer: 4 + rng() * 6,
    grantGiven: false,
    over: false,
    log: [],            // recent event lines for the toast strip
  };
}

export function stageOf(plot) {
  if (plot.crop === null) return -1;
  if (plot.progress >= 1) return STAGE_COUNT - 1;
  return Math.floor(plot.progress * (STAGE_COUNT - 1));
}

export function isRipe(plot) {
  return plot.crop !== null && plot.progress >= 1;
}

export function sellPriceFor(world, cropId) {
  const crop = cropById(cropId);
  const season = seasonOf(world.day);
  const bonus = season.id === crop.bonusSeason ? crop.bonusMult : 1;
  return Math.round(crop.sellPrice * bonus);
}

export function plantSeed(world, plot, cropId) {
  if (plot.crop !== null) return { ok: false, why: 'already planted' };
  if ((world.seeds[cropId] ?? 0) <= 0) return { ok: false, why: 'no seeds' };
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.dryDays = 0;
  world.planted += 1;
  return { ok: true };
}

export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (world.coins < crop.seedCost) return { ok: false, why: 'not enough coins' };
  world.coins -= crop.seedCost;
  world.spent += crop.seedCost;
  world.seeds[cropId] = (world.seeds[cropId] ?? 0) + 1;
  return { ok: true };
}

export function waterPlot(world, plot) {
  if (plot.water >= WATER_FULL) return { ok: false, why: 'already soaked' };
  plot.water = WATER_FULL;
  plot.dryDays = 0;
  world.watered += 1;
  return { ok: true };
}

export function harvestPlot(world, plot) {
  if (!isRipe(plot)) return { ok: false, why: 'not ripe yet' };
  const price = sellPriceFor(world, plot.crop);
  const cropId = plot.crop;
  world.coins += price;
  world.earned += price;
  world.dayEarned += price;
  world.bestDay = Math.max(world.bestDay, world.dayEarned);
  world.harvested[cropId] = (world.harvested[cropId] ?? 0) + 1;
  plot.crop = null;
  plot.progress = 0;
  plot.water = 0;
  plot.dryDays = 0;
  return { ok: true, price, cropId };
}

export function note(world, text) {
  world.log.unshift(text);
  if (world.log.length > 4) world.log.length = 4;
}

// Advance one day: crops grow if watered, moisture drains, the season
// turns, the beetle may appear, and the year ends after day 28.
export function endDay(world, rng) {
  const season = seasonOf(world.day);
  for (const plot of world.plots) {
    if (plot.crop !== null) {
      if (plot.water > 0) {
        // One watered day grows the crop by 1/days of its life, scaled
        // by the season (Winter halves growth).
        const crop = cropById(plot.crop);
        plot.progress = Math.min(1, plot.progress + (GROWTH_PER_DAY * season.growth) / crop.days);
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
      }
    }
    plot.water = Math.max(0, plot.water - WATER_DRAIN * season.waterKeep);
  }
  world.dayEarned = 0;
  world.day += 1;
  if (world.day > YEAR_DAYS) {
    world.over = true;
    return { yearOver: true };
  }
  // The golden beetle shows up on some mornings: click it for coins.
  world.beetleTimer -= 1;
  if (world.beetleTimer <= 0) {
    world.beetle = {
      x: GARDEN_X + 40 + rng() * 560,
      y: GARDEN_Y + 30 + rng() * 330,
      until: 20,
    };
    world.beetleTimer = 6 + intRange(rng, 0, 8);
  }
  // A truly broke gardener gets one community grant, never a dead end.
  const hasSeeds = Object.values(world.seeds).some((n) => n > 0);
  const hasCrops = world.plots.some((p) => p.crop !== null);
  if (!world.grantGiven && world.coins < 2 && !hasSeeds && !hasCrops) {
    world.coins += GRANT_COINS;
    world.seeds.lettuce += GRANT_SEEDS;
    world.grantGiven = true;
    note(world, `Community grant: +${GRANT_COINS} coins, +${GRANT_SEEDS} lettuce seeds`);
  }
  return { yearOver: false };
}

export function gradeYear(world) {
  if (world.earned >= 400) return { grade: 'S', title: 'Master Gardener' };
  if (world.earned >= 280) return { grade: 'A', title: 'Fine Harvest' };
  if (world.earned >= 180) return { grade: 'B', title: 'Good Season' };
  if (world.earned >= 90) return { grade: 'C', title: 'Sprouting Gardener' };
  return { grade: 'D', title: 'First Furrows' };
}
