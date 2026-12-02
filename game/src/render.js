// render.js — every pixel Verdant Vale draws: the lawn and beds, crops
// at each growth stage, the gardener with their watering can, the HUD
// (coins, season calendar, tool), the seed shop, the harvest basket,
// and the title / help / pause / year-end screens. Canvas primitives only.
import {
  CANVAS_H, CANVAS_W, CROPS, DAYS_PER_SEASON, GARDEN_X, GARDEN_Y,
  PALETTE, PLOT_GAP, PLOT_SIZE, SEASONS, SEASON_COUNT, YEAR_DAYS,
} from './config.js';
import { cropById, dayInSeason, isRipe, seasonOf, sellPriceFor, stageOf } from './world.js';
import { toolEmoji, toolName, TOOL_CAN } from './player.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, weight = '600', align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawSkyAndLawn(ctx, world) {
  const season = seasonOf(world.day);
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, season.sky[0]);
  grad.addColorStop(0.45, season.sky[1]);
  grad.addColorStop(0.46, PALETTE.grassLight);
  grad.addColorStop(1, PALETTE.grassDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Mown stripes across the lawn.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 6; i++) ctx.fillRect(0, 130 + i * 100, CANVAS_W, 46);
  // Decorative stones and wildflowers from the world seed.
  for (const d of world.decorations) {
    if (d.kind === 'stone') {
      ctx.fillStyle = '#9aa0a6';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 9 * d.s, 6 * d.s, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#f2a7c3';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(d.x + Math.cos(a) * 5 * d.s, d.y + Math.sin(a) * 5 * d.s, 3 * d.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 3 * d.s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCrop(ctx, plot) {
  const cx = plot.x + PLOT_SIZE / 2;
  const baseY = plot.y + PLOT_SIZE - 10;
  const crop = cropById(plot.crop);
  const stage = stageOf(plot);
  ctx.strokeStyle = '#3f7a2e';
  ctx.fillStyle = crop.colour;
  ctx.lineWidth = 3;
  if (stage === 0) {
    // Seeds: three dots just under the soil line.
    ctx.fillStyle = '#e8d8a8';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stem.
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 4, baseY - 18 - stage * 6, cx, baseY - 26 - stage * 8);
  ctx.stroke();
  // Leaves, more of them as the plant grows.
  const leaves = 2 + stage;
  for (let i = 0; i < leaves; i++) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.55;
    const lx = cx + Math.cos(a) * (16 + stage * 3);
    const ly = baseY - 12 - stage * 7 + Math.sin(a) * 10;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 9, 5, a, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 3) {
    // Fruit: the crop itself, big and obvious when ripe.
    const fruits = stage === 4 ? 4 : 2;
    ctx.fillStyle = crop.ripeColour;
    for (let i = 0; i < fruits; i++) {
      const fx = cx + (i % 2 === 0 ? -13 : 13) + (i > 1 ? 4 : -4);
      const fy = baseY - 30 - stage * 5 + (i > 1 ? 10 : 0);
      ctx.beginPath();
      ctx.arc(fx, fy, stage === 4 ? 9 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(fx - 3, fy - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.ripeColour;
    }
  }
  if (stage === 4) {
    // Ripe sparkle so a ready plot reads at a glance.
    ctx.fillStyle = '#fff3a0';
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 22, baseY - 44);
    ctx.fillText('✦', cx - 24, baseY - 30);
  }
}

function drawPlot(ctx, plot, hovered) {
  const wet = plot.water > 40;
  ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
  roundRect(ctx, plot.x, plot.y, PLOT_SIZE, PLOT_SIZE, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.soilEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrow lines.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (const fy of [plot.y + 22, plot.y + 44, plot.y + 64]) {
    ctx.beginPath();
    ctx.moveTo(plot.x + 8, fy);
    ctx.lineTo(plot.x + PLOT_SIZE - 8, fy);
    ctx.stroke();
  }
  if (plot.crop !== null) drawCrop(ctx, plot);
  // Moisture: droplets when wet, cracked dry when thirsty and planted.
  if (plot.crop !== null && plot.water <= 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('💧?', plot.x + 5, plot.y + 16);
  } else if (wet) {
    ctx.fillStyle = '#7ec8f0';
    ctx.beginPath();
    ctx.arc(plot.x + PLOT_SIZE - 12, plot.y + 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (hovered) {
    ctx.strokeStyle = '#fff3a0';
    ctx.lineWidth = 3;
    roundRect(ctx, plot.x - 2, plot.y - 2, PLOT_SIZE + 4, PLOT_SIZE + 4, 10);
    ctx.stroke();
  }
}

function drawBeds(ctx, world, hoverPlot) {
  // Bed frames and labels A–D.
  const beds = {};
  for (const plot of world.plots) {
    beds[plot.bed] = beds[plot.bed] ?? { x: Infinity, y: Infinity, x2: -Infinity, y2: -Infinity };
    const b = beds[plot.bed];
    b.x = Math.min(b.x, plot.x);
    b.y = Math.min(b.y, plot.y);
    b.x2 = Math.max(b.x2, plot.x + PLOT_SIZE);
    b.y2 = Math.max(b.y2, plot.y + PLOT_SIZE);
  }
  for (const [id, b] of Object.entries(beds)) {
    ctx.fillStyle = 'rgba(169,124,80,0.55)';
    roundRect(ctx, b.x - 10, b.y - 10, b.x2 - b.x + 20, b.y2 - b.y + 20, 12);
    ctx.fill();
    text(ctx, `Bed ${id}`, b.x - 10, b.y - 14, 13, '#5e4128', '700');
  }
  for (const plot of world.plots) drawPlot(ctx, plot, hoverPlot === plot);
}

function drawPlayer(ctx, player, watering) {
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : 0;
  const cx = player.x;
  const cy = player.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, player.y + 14, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green apron overalls.
  ctx.fillStyle = '#4a7c3a';
  roundRect(ctx, cx - 11, cy - 8, 22, 24, 8);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(cx, cy - 16, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c84d';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 21, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 8, cy - 30, 16, 8);
  // The tool in hand: the watering can, held out to the facing side.
  const side = Math.cos(player.facing) >= 0 ? 1 : -1;
  const hx = cx + side * 16;
  const hy = cy - 2;
  if (player.tool === TOOL_CAN) {
    ctx.fillStyle = '#5b8fd6';
    roundRect(ctx, hx - 7, hy - 6, 14, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#3f6fb0';
    ctx.fillRect(hx + (side > 0 ? 6 : -11), hy - 8, 6, 4); // spout
    ctx.strokeStyle = '#3f6fb0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx - side * 8, hy, 5, -Math.PI / 2, Math.PI / 2, side < 0);
    ctx.stroke();
    if (watering) {
      // Droplets arcing from the spout.
      ctx.fillStyle = '#8ec9f0';
      for (let i = 0; i < 5; i++) {
        const dx = side * (14 + i * 7);
        const dy = 6 + i * i * 1.4;
        ctx.beginPath();
        ctx.arc(hx + dx, hy + dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Open hand.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBeetle(ctx, beetle) {
  if (!beetle) return;
  const pulse = 1 + Math.sin(Date.now() / 150) * 0.12;
  ctx.save();
  ctx.translate(beetle.x, beetle.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#f5c518';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(0, 9);
  ctx.stroke();
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath();
  ctx.arc(-10, -4, 2, 0, Math.PI * 2);
  ctx.arc(-10, 4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, 'Golden beetle! Click it: +5 🪙', beetle.x, beetle.y - 20, 13, '#8a6d00', '700', 'center');
}

function drawCalendar(ctx, world) {
  // The season's calendar: seven day boxes for the current season, the
  // current day gold, past days checked, plus four dots for the year.
  const season = seasonOf(world.day);
  const x0 = 330;
  const y0 = 70;
  const bw = 46;
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  roundRect(ctx, x0 - 8, y0 - 4, 7 * bw + 150, 34, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, `${season.emoji} ${season.name}`, x0 + 2, y0 + 21, 15, PALETTE.ink, '700');
  const today = dayInSeason(world.day);
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const bx = x0 + 96 + (d - 1) * bw;
    const done = d < today;
    const isToday = d === today;
    ctx.fillStyle = isToday ? '#ffd94d' : done ? '#a5d68a' : '#efe6cf';
    roundRect(ctx, bx, y0 + 2, bw - 6, 26, 6);
    ctx.fill();
    ctx.strokeStyle = isToday ? '#8a6d00' : '#b8a67a';
    ctx.lineWidth = isToday ? 2.5 : 1;
    ctx.stroke();
    text(ctx, done ? '✓' : String(d), bx + (bw - 6) / 2, y0 + 20, 13, PALETTE.ink, '700', 'center');
  }
  // Year dots: one per season, filled once it has passed.
  const seasonIndex = SEASONS.indexOf(season);
  for (let s = 0; s < SEASON_COUNT; s++) {
    ctx.fillStyle = s < seasonIndex ? '#a5d68a' : s === seasonIndex ? '#ffd94d' : '#d8cba6';
    ctx.beginPath();
    ctx.arc(x0 + 96 + 7 * bw + 14 + s * 18, y0 + 15, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawHud(ctx, state) {
  const { world, player } = state;
  const season = seasonOf(world.day);
  // Top bar.
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, CANVAS_W, 60);
  ctx.fillStyle = PALETTE.hudEdge;
  ctx.fillRect(0, 60, CANVAS_W, 2);
  text(ctx, '🌱 Verdant Vale', 14, 38, 24, '#3a6b2a', '800');
  text(ctx, `🪙 ${world.coins}`, 250, 38, 22, '#8a6d00', '800');
  text(ctx, `Day ${world.day} / ${YEAR_DAYS}`, 380, 38, 18, PALETTE.ink, '700');
  text(ctx, `${season.emoji} ${season.name}`, 520, 38, 18, PALETTE.ink, '700');
  // Tool in hand, always visible.
  ctx.fillStyle = '#eef4ff';
  roundRect(ctx, 660, 10, 220, 40, 10);
  ctx.fill();
  ctx.strokeStyle = '#7a9cc8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, `${toolEmoji(player.tool)} ${toolName(player.tool)} (Q)`, 672, 37, 16, PALETTE.ink, '700');
  // End Day button.
  ctx.fillStyle = '#4a7c3a';
  roundRect(ctx, 1080, 10, 110, 40, 10);
  ctx.fill();
  text(ctx, '🌙 End Day (N)', 1135, 36, 15, '#ffffff', '700', 'center');
  text(ctx, state.muted ? '🔇' : '🔊', 1215, 38, 18, PALETTE.ink, '600');
  drawCalendar(ctx, world);
}

function drawSeedShop(ctx, state) {
  const { world, player } = state;
  const x0 = 10;
  const y0 = 132;
  ctx.fillStyle = 'rgba(255,253,245,0.95)';
  roundRect(ctx, x0, y0, 272, 330, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, '🌱 Seed Shop', x0 + 14, y0 + 26, 18, PALETTE.ink, '800');
  text(ctx, 'Click a seed to buy · 1–4 select', x0 + 14, y0 + 46, 12, '#6b7a8a', '600');
  CROPS.forEach((crop, i) => {
    const y = y0 + 58 + i * 62;
    const selected = player.selectedSeed === crop.id;
    const season = seasonOf(world.day);
    const bonus = season.id === crop.bonusSeason;
    ctx.fillStyle = selected ? '#fff3c4' : '#f4ecd4';
    roundRect(ctx, x0 + 10, y, 252, 54, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#8a6d00' : '#c8b98a';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    text(ctx, crop.emoji, x0 + 22, y + 36, 26, PALETTE.ink);
    text(ctx, `${i + 1} · ${crop.name}`, x0 + 58, y + 20, 14, PALETTE.ink, '700');
    text(ctx, `${crop.days}d · sells ${sellPriceFor(world, crop.id)} 🪙${bonus ? ' ★' : ''}`, x0 + 58, y + 38, 12, '#5a4a2a', '600');
    text(ctx, `cost ${crop.seedCost} 🪙`, x0 + 190, y + 38, 12, '#8a6d00', '700');
    text(ctx, `×${world.seeds[crop.id] ?? 0}`, x0 + 238, y + 20, 14, PALETTE.ink, '800');
  });
  text(ctx, 'Plant: click a plot with seeds,', x0 + 14, y0 + 312, 12, '#6b7a8a', '600');
  text(ctx, 'or stand near it and press E.', x0 + 14, y0 + 312 + 16, 12, '#6b7a8a', '600');
}

function drawHarvestBasket(ctx, state) {
  const { world } = state;
  const x0 = 1000;
  const y0 = 132;
  ctx.fillStyle = 'rgba(255,253,245,0.95)';
  roundRect(ctx, x0, y0, 270, 330, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, '🧺 Harvest Basket', x0 + 14, y0 + 26, 18, PALETTE.ink, '800');
  text(ctx, 'Sold on the spot — coins straight in.', x0 + 14, y0 + 46, 12, '#6b7a8a', '600');
  CROPS.forEach((crop, i) => {
    const y = y0 + 58 + i * 46;
    text(ctx, crop.emoji, x0 + 20, y + 24, 22, PALETTE.ink);
    text(ctx, crop.name, x0 + 52, y + 18, 14, PALETTE.ink, '700');
    text(ctx, `${world.harvested[crop.id] ?? 0} harvested`, x0 + 52, y + 36, 12, '#5a4a2a', '600');
    text(ctx, `${sellPriceFor(world, crop.id)} 🪙 each`, x0 + 190, y + 36, 12, '#8a6d00', '700');
  });
  const total = Object.values(world.harvested).reduce((a, b) => a + b, 0);
  ctx.fillStyle = '#f4ecd4';
  roundRect(ctx, x0 + 10, y0 + 252, 250, 64, 8);
  ctx.fill();
  text(ctx, `Earned this year: ${world.earned} 🪙`, x0 + 22, y0 + 278, 14, PALETTE.ink, '700');
  text(ctx, `Best day: ${world.bestDay} 🪙 · Crops: ${total}`, x0 + 22, y0 + 300, 13, '#5a4a2a', '600');
}

function drawBottomBar(ctx, state) {
  const { world } = state;
  const season = seasonOf(world.day);
  ctx.fillStyle = 'rgba(58,44,28,0.85)';
  roundRect(ctx, 300, 656, 680, 52, 10);
  ctx.fill();
  const ripe = world.plots.filter(isRipe).length;
  const growing = world.plots.filter((p) => p.crop !== null && !isRipe(p)).length;
  const tip = ripe > 0
    ? `${ripe} crop${ripe > 1 ? 's' : ''} ripe — harvest with E or a click!`
    : growing > 0
      ? `${growing} crop${growing > 1 ? 's' : ''} growing · water them so they grow overnight`
      : 'Plant seeds from the shop, water them, harvest when ripe.';
  text(ctx, `💡 ${tip}`, 316, 678, 14, '#fff8e7', '600');
  text(ctx, 'WASD move · E use tool · N end day · P pause · H help', 316, 698, 12, '#d8d0b8', '600');
  // Toasts above the bottom bar.
  world.log.forEach((line, i) => {
    ctx.fillStyle = `rgba(255,248,231,${0.95 - i * 0.2})`;
    roundRect(ctx, 300, 626 - i * 26, 680, 22, 6);
    ctx.fill();
    text(ctx, line, 312, 642 - i * 26, 13, PALETTE.ink, '600');
  });
}

function drawPopups(ctx, popups) {
  for (const p of popups) {
    const alpha = Math.max(0, p.life / p.max);
    const y = p.y - (1 - alpha) * 30;
    ctx.font = '800 17px system-ui, -apple-system, sans-serif';
    const w = ctx.measureText(p.text).width + 20;
    ctx.globalAlpha = alpha;
    // Dark pill behind the text so it reads over crops and soil alike.
    ctx.fillStyle = 'rgba(58,44,28,0.88)';
    roundRect(ctx, p.x - w / 2, y - 20, w, 26, 13);
    ctx.fill();
    text(ctx, p.text, p.x, y, 17, p.tone === 'good' ? '#ffd94d' : '#ffb3a0', '800', 'center');
    ctx.globalAlpha = 1;
  }
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20,30,16,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 340, 110, 600, 500, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, title, 640, 170, 34, '#3a6b2a', '800', 'center');
  let y = 215;
  for (const line of lines) {
    text(ctx, line, 640, y, 16, PALETTE.ink, line.startsWith('—') ? '700' : '600', 'center');
    y += 30;
  }
}

export function drawTitle(ctx, state) {
  drawSkyAndLawn(ctx, state.world);
  drawBeds(ctx, state.world, null);
  drawPlayer(ctx, state.player, false);
  ctx.fillStyle = 'rgba(20,30,16,0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, '🌱 Verdant Vale 🌱', 640, 210, 56, '#fff8e7', '800', 'center');
  text(ctx, 'A gardening game — plant, water, harvest, and make', 640, 262, 20, '#fff8e7', '600', 'center');
  text(ctx, 'the most of one 28-day year, Spring to Winter.', 640, 290, 20, '#fff8e7', '600', 'center');
  text(ctx, '🥬 Lettuce 2d · 🥕 Carrot 3d · 🍅 Tomato 4d · 🎃 Pumpkin 6d', 640, 340, 18, '#ffd94d', '700', 'center');
  text(ctx, 'Each season pays one crop extra — plant what the season rewards.', 640, 372, 16, '#fff8e7', '600', 'center');
  text(ctx, 'Press ENTER to start gardening', 640, 440, 22, '#ffffff', '800', 'center');
  text(ctx, 'WASD / arrows move · Click or E to use your tool · 1–4 pick seeds · Q swap tool · N end day', 640, 486, 15, '#e8e0c8', '600', 'center');
  const best = state.best;
  if (best > 0) text(ctx, `Best year so far: ${best} 🪙`, 640, 530, 16, '#ffd94d', '700', 'center');
}

export function drawHelp(ctx) {
  overlay(ctx, 'How to garden', [
    '— The year —',
    'One year is 28 days: Spring, Summer, Autumn, Winter, 7 days each.',
    'The calendar at the top shows the season and the day you are on.',
    '— Planting —',
    'Pick a seed in the shop (keys 1–4, or click to buy more),',
    'then click an empty plot — or stand by it and press E.',
    '— Watering —',
    'Crops only grow overnight if their plot is watered.',
    'Hold the watering can (Q to swap tools) and click, or press E.',
    'Dry plots stall; water drains faster in Summer.',
    '— Harvesting —',
    'Ripe crops sparkle ✦. Click or press E to harvest and sell at once.',
    'Each season pays 1.5× for one crop — plant what it rewards.',
    '— End of day —',
    'Press N (or the End Day button) to sleep: crops grow, water drains,',
    'and a new day begins. After Day 28 the year is scored.',
    'Golden beetles sometimes wander in — click one for +5 🪙.',
    '',
    'Press H or Esc to close this help.',
  ], '#4a7c3a');
}

export function drawPaused(ctx) {
  overlay(ctx, 'Paused', [
    'The garden waits for you.',
    '',
    'Press P to keep gardening.',
  ], '#7a9cc8');
}

export function drawYearEnd(ctx, state) {
  const { world } = state;
  const grade = state.grade;
  const total = Object.values(world.harvested).reduce((a, b) => a + b, 0);
  overlay(ctx, `Year complete — ${grade.grade}!`, [
    `${grade.title}`,
    '',
    `Coins earned: ${world.earned} 🪙 · spent on seeds: ${world.spent} 🪙`,
    `Crops harvested: ${total} · planted: ${world.planted} · watered: ${world.watered}×`,
    `Best day: ${world.bestDay} 🪙`,
    `Final purse: ${world.coins} 🪙`,
    '',
    `Best year so far: ${state.best} 🪙`,
    '',
    'Press R to garden another year.',
  ], '#c47f00');
}

export function draw(ctx, state) {
  const { world, player, mode } = state;
  if (mode === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawSkyAndLawn(ctx, world);
  drawBeds(ctx, world, state.hoverPlot);
  drawBeetle(ctx, world.beetle);
  drawPlayer(ctx, player, state.watering);
  drawHud(ctx, state);
  drawSeedShop(ctx, state);
  drawHarvestBasket(ctx, state);
  drawBottomBar(ctx, state);
  drawPopups(ctx, state.popups);
  if (mode === 'help') drawHelp(ctx);
  if (mode === 'paused') drawPaused(ctx);
  if (mode === 'over') drawYearEnd(ctx, state);
}
