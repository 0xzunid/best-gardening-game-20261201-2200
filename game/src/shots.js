// shots.js — deterministic screenshot scenes for Verdant Vale.
// Each preset stages one fixed scene from a seeded garden so the four
// screenshots are real renders of the game's own code, reproducible by
// opening game/index.html?shot=<name>&seed=1.
import { CROPS } from './config.js';
import { harvestPlot, note, plantSeed, plotCenter, waterPlot } from './world.js';

function setPlot(world, index, cropId, stage, water) {
  const plot = world.plots[index];
  plantSeed(world, plot, cropId);
  // Stage s of 4 shows at progress s/4; ripe (stage 4) is progress 1.
  plot.progress = stage >= 4 ? 1 : stage / 4;
  plot.water = water;
  return plot;
}

// Stage a scene into the live state object. Called once after world gen.
export function stageShot(state, name) {
  const world = state.world;
  const player = state.player;

  // Common: the gardener stands on the path below the beds, can in hand.
  player.x = 560;
  player.y = 580;
  player.facing = -Math.PI / 2;
  player.tool = 'can';
  player.selectedSeed = 'tomato';

  if (name === 'start') {
    state.mode = 'title';
    return;
  }

  if (name === 'play') {
    state.mode = 'play';
    world.day = 6;
    world.coins = 34;
    world.seeds = { lettuce: 6, carrot: 4, tomato: 3, pumpkin: 3 };
    // Bed A: lettuce at every stage, left to right.
    setPlot(world, 0, 'lettuce', 0, 100);
    setPlot(world, 1, 'lettuce', 1, 100);
    setPlot(world, 2, 'lettuce', 2, 60);
    setPlot(world, 3, 'lettuce', 3, 100);
    setPlot(world, 4, 'lettuce', 4, 80);
    // Bed B: carrots mid-growth, one ripe tomato.
    setPlot(world, 6, 'carrot', 2, 100);
    setPlot(world, 7, 'carrot', 3, 40);
    setPlot(world, 8, 'carrot', 1, 100);
    setPlot(world, 9, 'tomato', 4, 90);
    // Bed C: pumpkins slowly coming along, one thirsty.
    setPlot(world, 12, 'pumpkin', 2, 100);
    setPlot(world, 13, 'pumpkin', 3, 0);
    setPlot(world, 14, 'tomato', 2, 100);
    world.harvested = { lettuce: 4, carrot: 2, tomato: 1, pumpkin: 0 };
    world.earned = 48;
    world.bestDay = 22;
    world.planted = 14;
    world.watered = 18;
    state.watering = true;
    state.popups.push({ x: 560, y: 520, text: '+1 watered', tone: 'good', life: 1, max: 1 });
    note(world, 'Day 6 — Spring! Lettuce pays 1.5× this season.');
    note(world, 'Bed B tomato is ripe — harvest it with E.');
    return;
  }

  if (name === 'harvest') {
    state.mode = 'play';
    world.day = 13;
    world.coins = 86;
    world.seeds = { lettuce: 5, carrot: 5, tomato: 4, pumpkin: 3 };
    // A full ripe bed, mid-harvest: two already picked, the rest glowing.
    setPlot(world, 0, 'tomato', 4, 60);
    setPlot(world, 1, 'tomato', 4, 60);
    setPlot(world, 2, 'carrot', 4, 60);
    setPlot(world, 3, 'carrot', 4, 60);
    setPlot(world, 4, 'lettuce', 4, 60);
    setPlot(world, 5, 'lettuce', 3, 80);
    setPlot(world, 6, 'pumpkin', 3, 100);
    setPlot(world, 7, 'pumpkin', 2, 100);
    setPlot(world, 12, 'carrot', 2, 100);
    setPlot(world, 13, 'lettuce', 1, 100);
    // Harvest two plots for real, so the basket and coins show the result.
    const r1 = harvestPlot(world, world.plots[2]);
    const r2 = harvestPlot(world, world.plots[4]);
    world.coins = 86 + r1.price + r2.price; // display the harvest's coins
    // Popups over the two plots just harvested, on different rows so
    // the texts never collide.
    const c1 = plotCenter(world.plots[2]);
    const c2 = plotCenter(world.plots[4]);
    state.popups.push({ x: c1.x, y: c1.y - 20, text: `+${r1.price} 🪙 Ember Carrot`, tone: 'good', life: 1, max: 1 });
    state.popups.push({ x: c2.x, y: c2.y - 20, text: `+${r2.price} 🪙 Vale Lettuce`, tone: 'good', life: 1, max: 1 });
    world.harvested = { lettuce: 9, carrot: 7, tomato: 3, pumpkin: 1 };
    world.earned = 132;
    world.bestDay = 41;
    world.planted = 26;
    world.watered = 31;
    player.tool = 'hand';
    note(world, 'Harvest day! Ripe crops sell the moment you pick them.');
    note(world, "Summer's last days — tomatoes pay 1.5× until Autumn.");
    return;
  }

  if (name === 'end') {
    state.mode = 'over';
    world.day = 28;
    world.coins = 214;
    world.earned = 342;
    world.spent = 148;
    world.bestDay = 63;
    world.planted = 58;
    world.watered = 74;
    world.harvested = { lettuce: 18, carrot: 14, tomato: 9, pumpkin: 5 };
    state.best = 342;
    state.grade = { grade: 'A', title: 'Fine Harvest' };
    return;
  }

  // Unknown shot name: fall back to plain daytime play.
  state.mode = 'play';
}
