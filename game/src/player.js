// player.js — the gardener: where they stand, which way they face, and
// which tool is in their hand. Movement is WASD/arrows; the mouse picks
// plots; Q swaps between the watering can and the hand.
import { CANVAS_H, CANVAS_W, PLAYER_RADIUS, PLAYER_SPEED } from './config.js';

export const TOOL_CAN = 'can';
export const TOOL_HAND = 'hand';

export function createPlayer() {
  return {
    x: CANVAS_W / 2,
    y: 620,
    facing: -Math.PI / 2, // facing up the garden
    moving: false,
    tool: TOOL_CAN,
    selectedSeed: 'lettuce',
    walkPhase: 0,
  };
}

export function movePlayer(player, keys, dt) {
  let dx = 0;
  let dy = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
  if (dx === 0 && dy === 0) {
    player.moving = false;
    return;
  }
  const len = Math.hypot(dx, dy);
  dx /= len;
  dy /= len;
  player.x += dx * PLAYER_SPEED * dt;
  player.y += dy * PLAYER_SPEED * dt;
  // Stay inside the lawn, out of the HUD and the panels.
  player.x = Math.max(24, Math.min(CANVAS_W - 24, player.x));
  player.y = Math.max(96, Math.min(CANVAS_H - 24, player.y));
  player.facing = Math.atan2(dy, dx);
  player.moving = true;
  player.walkPhase += dt * 10;
}

export function toggleTool(player) {
  player.tool = player.tool === TOOL_CAN ? TOOL_HAND : TOOL_CAN;
  return player.tool;
}

export function toolName(tool) {
  return tool === TOOL_CAN ? 'Watering Can' : 'Hand';
}

export function toolEmoji(tool) {
  return tool === TOOL_CAN ? '🪣' : '✋';
}

export function playerBounds(player) {
  return {
    x: player.x - PLAYER_RADIUS,
    y: player.y - PLAYER_RADIUS,
    w: PLAYER_RADIUS * 2,
    h: PLAYER_RADIUS * 2,
  };
}
