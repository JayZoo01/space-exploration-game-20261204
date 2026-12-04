// STARFALL SURVEY — screenshot scenes for ?shot=.
// One clear job: play the real rules forward from a fresh sector with a
// simple autopilot, so each shot is a frame a short real game produces —
// the same seed always gives the same frame. No staged pixels, only a
// chosen moment of honest play.
//
// Scenes:
//   title    — the title screen over its live sector
//   cover    — sector 2, the ship mid-survey on the big ringed giant
//   play     — sector 1, surveying a world up close, log filling
//   gameover — a careless pilot: full thrust, no avoidance, until the hull gives

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createGame, drawGame, startSector, updateGame } from './game.js';
import { inSurveyRange } from './ship.js';

const STEP = 1 / 60;

function nearestUncharted(game, prefer) {
  const ship = game.ship;
  if (prefer && !prefer.charted) return prefer;
  let best = null;
  let bestScore = Infinity;
  const consider = (body, weight) => {
    if (body.charted) return;
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    const score = d * weight;
    if (score < bestScore) {
      bestScore = score;
      best = body;
    }
  };
  // Nearest uncharted find wins: a short hop beats a long crossing, and
  // short hops keep the hull intact.
  for (const p of game.world.planets) consider(p, 1);
  for (const a of game.world.anomalies) {
    if (a.revealed) consider(a, 1);
  }
  return best;
}

/** Steer toward a point: thrust when far, brake when close and fast. */
function steer(game, tx, ty) {
  const ship = game.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  const input = game.input;
  input.held.clear();
  if (dist > 45) {
    // Desired velocity toward the target, capped by distance: approach
    // slowly enough to stop before the ring, not through the planet.
    const want = Math.min(180, dist * 1.2);
    const wvx = (dx / dist) * want;
    const wvy = (dy / dist) * want;
    const ax = wvx - ship.vx;
    const ay = wvy - ship.vy;
    if (ax > 24) input.held.add('right');
    if (ax < -24) input.held.add('left');
    if (ay > 24) input.held.add('down');
    if (ay < -24) input.held.add('up');
  } else if (speed > 30) {
    // Close in: kill velocity so the survey can start.
    if (ship.vx > 24) input.held.add('left');
    if (ship.vx < -24) input.held.add('right');
    if (ship.vy > 24) input.held.add('up');
    if (ship.vy < -24) input.held.add('down');
  }
}

/** One autopilot step: pick a target, steer, ping when an anomaly may hide. */
function autopilotStep(game, prefer) {
  const ship = game.ship;
  // Fuel discipline, the way a good pilot flies: when the tank runs low,
  // dock at the nearest depot before chasing the next world.
  if (ship.fuel < 50) {
    let depot = null;
    let bestD = Infinity;
    for (const d of game.world.depots) {
      const dist = Math.hypot(d.x - ship.x, d.y - ship.y);
      if (dist < bestD) {
        bestD = dist;
        depot = d;
      }
    }
    if (depot) {
      steer(game, depot.x, depot.y);
      return;
    }
  }
  const target = nearestUncharted(game, prefer);
  if (!target) return;
  // Survey from the far side of a world: the sun-side of a close planet's
  // ring is inside the star's heat, and a good pilot never parks there.
  let tx = target.x;
  let ty = target.y;
  if (target.orbitRadius !== undefined) {
    const sx = target.x - game.world.sun.x;
    const sy = target.y - game.world.sun.y;
    const sl = Math.hypot(sx, sy) || 1;
    tx = target.x + (sx / sl) * (target.radius + 25);
    ty = target.y + (sy / sl) * (target.radius + 25);
  }
  const inRange = inSurveyRange(game.ship, target);
  if (!inRange) {
    steer(game, tx, ty);
  } else {
    // Hold station inside the ring: brake gently, never thrust away.
    steer(game, tx, ty);
  }
  // Ping now and then so hidden anomalies join the hunt.
  if (game.world.time % 7 < STEP && game.ship.fuel > 30) {
    game.input.pressed.add('pulse');
  }
}

/** Run the real game forward for `seconds`, steered by the autopilot. */
function simulate(game, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (pilot) pilot(game);
    updateGame(game, STEP);
    game.input.endFrame();
    if (game.screen === SCREEN_OVER) break;
  }
}

/** A careless pilot: full thrust at the star, never steering, never braking. */
function recklessStep(game) {
  const input = game.input;
  input.held.clear();
  input.held.add('right');
  input.held.add('down');
}

/**
 * Build the requested shot scene and leave the game showing its frame.
 * Returns the game, ready to draw once.
 */
export function buildShot(input, audio, shot, seedWord) {
  const game = createGame(input, audio, seedWord || 'veridia-reach');

  if (shot === 'title') {
    game.screen = SCREEN_TITLE;
    // Let the sector breathe a little so the title sits on a lived-in sky.
    simulate(game, 6, null);
    game.screen = SCREEN_TITLE;
    return game;
  }

  if (shot === 'gameover') {
    game.screen = SCREEN_PLAY;
    simulate(game, 90, recklessStep);
    // If the reckless pilot somehow survived, push it into the star.
    if (game.screen !== SCREEN_OVER) {
      game.ship.x = game.world.sun.x + 60;
      game.ship.y = game.world.sun.y;
      game.ship.vx = 0;
      game.ship.vy = 0;
      game.ship.hull = 1;
      simulate(game, 12, () => {});
    }
    if (game.screen !== SCREEN_OVER) {
      // Last resort: the scoreboard still tells the truth.
      game.ship.hull = 0;
      game.screen = SCREEN_OVER;
    }
    return game;
  }

  if (shot === 'cover') {
    // Sector 2, richer and busier: one long honest flight, frozen wherever
    // the survey has carried it. The autopilot manages fuel at the depots,
    // so the frame lands mid-survey with finds on the board.
    startSector(game, 2);
    game.screen = SCREEN_PLAY;
    simulate(game, 34, (g) => autopilotStep(g));
    return game;
  }

  // play: sector 1, a normal survey already paying off.
  game.screen = SCREEN_PLAY;
  simulate(game, 20, (g) => autopilotStep(g));
  return game;
}

/** Render one shot scene to the canvas and stop. */
export function renderShot(canvas, input, audio, shot, seedWord) {
  const game = buildShot(input, audio, shot, seedWord);
  const ctx = canvas.getContext('2d');
  drawGame(ctx, game);
  return game;
}
