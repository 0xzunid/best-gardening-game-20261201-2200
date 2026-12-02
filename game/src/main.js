// main.js — boot and the one loop for Verdant Vale. Input is read every
// frame, the world advances in fixed 1/60 s steps, and the renderer paints
// what is there. The game moves between title, play, help, paused and
// year-end screens. Mouse clicks act on plots, the shop, the beetle and
// the End Day button; keys do the same jobs without the mouse.
//
// ?seed=N fixes the garden. ?shot=start|play|harvest|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?test=1 exposes window.__vale
// (state, tick, useToolOnPlot, endDayNow) so a scripted playtest can drive
// the real update path.
import { BEST_KEY, CANVAS_H, CANVAS_W, CROPS, PLOT_SIZE } from './config.js';
import { createRandom } from './rng.js';
import {
  buySeed, createWorld, cropById, endDay, gradeYear, harvestPlot,
  isRipe, note, plantSeed, sellPriceFor, waterPlot,
} from './world.js';
import { createPlayer, movePlayer, toggleTool, TOOL_CAN } from './player.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, isMuted, sfx, toggleMute } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const testMode = params.get('test') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const rng = createRandom(seed);
const world = createWorld(rng);
const player = createPlayer();

const state = {
  world,
  player,
  mode: 'title',
  popups: [],
  toasts: [],
  hoverPlot: null,
  watering: false,
  muted: false,
  best: readBest(),
  grade: null,
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best year then lasts this visit only.
  }
}

function announce(line) {
  status.textContent = line;
}

function popup(x, y, text, tone = 'good') {
  state.popups.push({ x, y, text, tone, life: 1, max: 1 });
}

// The one context action: what the tool does to the plot under the
// gardener (or under the mouse). Planting needs a seed, watering needs
// the can, harvesting needs a ripe crop — in that order.
export function useToolOnPlot(plot) {
  if (!plot || state.mode !== 'play') return false;
  const cx = plot.x + PLOT_SIZE / 2;
  const cy = plot.y + PLOT_SIZE / 2;
  if (isRipe(plot)) {
    const r = harvestPlot(world, plot);
    if (r.ok) {
      const crop = cropById(r.cropId);
      popup(cx, cy - 20, `+${r.price} 🪙 ${crop.name}`);
      note(world, `Sold ${crop.name} for ${r.price} 🪙`);
      sfx.harvest();
      sfx.coin();
      announce(`Harvested ${crop.name} for ${r.price} coins.`);
      return true;
    }
  }
  if (plot.crop === null) {
    const r = plantSeed(world, plot, player.selectedSeed);
    if (r.ok) {
      const crop = cropById(player.selectedSeed);
      popup(cx, cy - 20, `${crop.emoji} planted`);
      sfx.plant();
      announce(`Planted ${crop.name}.`);
      return true;
    }
    popup(cx, cy - 20, r.why === 'no seeds' ? 'No seeds — buy more!' : 'Plot is taken', 'bad');
    sfx.denied();
    return false;
  }
  if (player.tool === TOOL_CAN) {
    const r = waterPlot(world, plot);
    if (r.ok) {
      state.watering = true;
      popup(cx, cy - 20, '💧 watered');
      sfx.water();
      return true;
    }
    popup(cx, cy - 20, 'Already soaked', 'bad');
    return false;
  }
  popup(cx, cy - 20, player.tool === TOOL_CAN ? 'Not ripe yet — keep watering!' : 'Not ripe yet — swap to the can (Q)', 'bad');
  sfx.denied();
  return false;
}

function nearestPlot(maxDist = 90) {
  let bestPlot = null;
  let bestD = maxDist;
  for (const plot of world.plots) {
    const d = Math.hypot(plot.x + PLOT_SIZE / 2 - player.x, plot.y + PLOT_SIZE / 2 - player.y);
    if (d < bestD) {
      bestD = d;
      bestPlot = plot;
    }
  }
  return bestPlot;
}

function plotAt(mx, my) {
  return world.plots.find((p) => mx >= p.x && mx < p.x + PLOT_SIZE && my >= p.y && my < p.y + PLOT_SIZE) ?? null;
}

function shopRowAt(mx, my) {
  if (mx < 20 || mx > 272 || my < 190 || my > 190 + 4 * 62) return -1;
  return Math.floor((my - 190) / 62);
}

function endDayNow() {
  if (state.mode !== 'play') return;
  const r = endDay(world, rng);
  sfx.dayEnd();
  if (r.yearOver) {
    state.grade = gradeYear(world);
    state.mode = 'over';
    if (world.earned > state.best) {
      state.best = world.earned;
      saveBest(world.earned);
    }
    announce(`Year complete — grade ${state.grade.grade}, ${world.earned} coins earned.`);
    note(world, `Year over! Grade ${state.grade.grade} — ${state.grade.title}.`);
  } else {
    note(world, `Day ${world.day} begins.`);
    announce(`Day ${world.day} begins.`);
  }
}

function restart() {
  const fresh = createWorld(createRandom(seed));
  world.day = fresh.day;
  world.coins = fresh.coins;
  world.seeds = fresh.seeds;
  world.harvested = fresh.harvested;
  world.earned = 0;
  world.spent = 0;
  world.planted = 0;
  world.watered = 0;
  world.bestDay = 0;
  world.dayEarned = 0;
  world.beetle = null;
  world.beetleTimer = fresh.beetleTimer;
  world.grantGiven = false;
  world.over = false;
  world.log = [];
  world.plots = fresh.plots;
  world.decorations = fresh.decorations;
  player.x = CANVAS_W / 2;
  player.y = 620;
  player.tool = TOOL_CAN;
  player.selectedSeed = 'lettuce';
  state.popups = [];
  state.grade = null;
  state.mode = 'play';
  note(world, 'A new year begins — plant what the season rewards.');
  announce('A new year begins.');
}

// ---- input ----
const keys = new Set();
let mouse = { x: 0, y: 0 };

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  ensureAudio();
  if (e.code === 'Enter' && state.mode === 'title') {
    state.mode = 'play';
    note(world, 'Welcome to Verdant Vale — plant your first seeds!');
    announce('Gardening! Plant seeds, water them, harvest when ripe.');
    sfx.click();
  } else if (e.code === 'KeyR' && (state.mode === 'over' || state.mode === 'title')) {
    restart();
  } else if (e.code === 'KeyH' && (state.mode === 'play' || state.mode === 'help')) {
    state.mode = state.mode === 'help' ? 'play' : 'help';
  } else if (e.code === 'Escape' && state.mode === 'help') {
    state.mode = 'play';
  } else if (e.code === 'KeyP' && (state.mode === 'play' || state.mode === 'paused')) {
    state.mode = state.mode === 'paused' ? 'play' : 'paused';
  } else if (e.code === 'KeyM') {
    state.muted = toggleMute();
  } else if (state.mode === 'play') {
    if (e.code === 'KeyQ') {
      const tool = toggleTool(player);
      note(world, `Tool: ${tool === TOOL_CAN ? 'Watering Can 🪣' : 'Hand ✋'}`);
      sfx.click();
    } else if (e.code === 'KeyE') {
      useToolOnPlot(nearestPlot());
    } else if (e.code === 'KeyN') {
      endDayNow();
    } else if (e.code.startsWith('Digit')) {
      const i = Number(e.code.slice(5)) - 1;
      if (CROPS[i]) {
        player.selectedSeed = CROPS[i].id;
        sfx.click();
      }
    }
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('mousemove', (e) => {
  mouse = canvasPos(e);
  state.hoverPlot = plotAt(mouse.x, mouse.y);
});

canvas.addEventListener('click', (e) => {
  ensureAudio();
  if (state.mode === 'title') {
    state.mode = 'play';
    note(world, 'Welcome to Verdant Vale — plant your first seeds!');
    return;
  }
  if (state.mode !== 'play') return;
  const p = canvasPos(e);
  // The golden beetle pays whoever clicks it.
  if (world.beetle && Math.hypot(p.x - world.beetle.x, p.y - world.beetle.y) < 24) {
    world.coins += 5;
    world.earned += 5;
    world.dayEarned += 5;
    popup(world.beetle.x, world.beetle.y - 20, '+5 🪙 beetle!');
    note(world, 'Golden beetle caught: +5 🪙');
    sfx.beetle();
    world.beetle = null;
    return;
  }
  // End Day button.
  if (p.x >= 1080 && p.x <= 1190 && p.y >= 10 && p.y <= 50) {
    endDayNow();
    return;
  }
  // Mute toggle.
  if (p.x >= 1205 && p.x <= 1240 && p.y >= 20 && p.y <= 50) {
    state.muted = toggleMute();
    return;
  }
  // Seed shop: click a row to buy one seed of that crop.
  const row = shopRowAt(p.x, p.y);
  if (row >= 0 && CROPS[row]) {
    const crop = CROPS[row];
    if (p.x < 190) {
      player.selectedSeed = crop.id;
      sfx.click();
    } else {
      const r = buySeed(world, crop.id);
      if (r.ok) {
        note(world, `Bought ${crop.name} seed for ${crop.seedCost} 🪙`);
        sfx.buy();
      } else {
        popup(p.x, p.y - 10, 'Not enough coins!', 'bad');
        sfx.denied();
      }
    }
    return;
  }
  // A plot: the tool decides what happens.
  const plot = plotAt(p.x, p.y);
  if (plot) useToolOnPlot(plot);
});

// ---- the loop ----
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function tick(dt) {
  if (state.mode === 'play') {
    movePlayer(player, keys, dt);
    state.watering = false;
    // The beetle wanders off after a while.
    if (world.beetle) {
      world.beetle.until -= dt;
      if (world.beetle.until <= 0) world.beetle = null;
    }
  }
  for (const p of state.popups) p.life -= dt;
  state.popups = state.popups.filter((p) => p.life > 0);
}

function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    tick(STEP);
    acc -= STEP;
  }
  draw(ctx, state);
  requestAnimationFrame(frame);
}

function runShot(name) {
  stageShot(state, name);
  draw(ctx, state);
  requestAnimationFrame(() => {
    draw(ctx, state);
    window.__shotReady = true;
  });
}

if (shot) {
  runShot(shot);
} else {
  requestAnimationFrame(frame);
}

if (testMode) {
  window.__vale = {
    state,
    tick,
    useToolOnPlot,
    endDayNow,
    nearestPlot,
    plotAt,
    restart,
  };
}
