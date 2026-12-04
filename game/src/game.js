// STARFALL SURVEY — the game itself: screens, clock, scoring, sectors.
// One clear job: own the state machine and the main loop; everything else
// (world, ship, survey, render) is a specialist it calls on.

import { PLAY_WIDTH, SECTOR, UPGRADES, VIEW } from './config.js';
import { buildSector, updateWorld } from './world.js';
import { createShip, updateShip } from './ship.js';
import { createSurvey, firePulse, sectorProgress, updateSurvey } from './survey.js';
import { hashSeed } from './random.js';
import * as render from './render.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_UPGRADE = 'upgrade';
export const SCREEN_OVER = 'over';

const BEST_KEY = 'starfall-survey-best';

/** A fresh game: sector 1, a new ship, an empty log. */
export function createGame(input, audio, seedWord) {
  const seed = hashSeed(seedWord || 'veridia-reach');
  const game = {
    input,
    audio,
    screen: SCREEN_TITLE,
    paused: false,
    sectorNumber: 1,
    seedBase: seed,
    world: null,
    ship: null,
    survey: createSurvey(),
    timeLeft: SECTOR.windowSec,
    mods: { scanner: false, thrusters: false, ping: false },
    best: 0,
    lastBonus: 0,
    upgradeChoices: [],
    upgradeCards: [],
    toast: null, // {text, sub, colour, until}
    startedAt: 0,
    overReason: '',
    muted: false,
  };
  try {
    game.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch (err) {
    game.best = 0;
  }
  game.world = buildSector(1, seed);
  game.ship = createShip(100);
  game.survey = createSurvey();
  return game;
}

/** Begin a sector: new system, fresh ship, same log and credits. */
export function startSector(game, sectorNumber) {
  game.sectorNumber = sectorNumber;
  game.world = buildSector(sectorNumber, game.seedBase + sectorNumber * 7919);
  const fuelMax = game.mods.tank ? 140 : 100;
  game.ship = createShip(fuelMax);
  game.ship.fuelMax = fuelMax;
  game.ship.fuel = fuelMax;
  if (game.mods.plating) {
    game.ship.hullMax = 4;
    game.ship.hull = 4;
  }
  game.timeLeft = SECTOR.windowSec;
  game.survey.charted = 0;
  game.screen = SCREEN_PLAY;
  game.paused = false;
}

export function showToast(game, text, sub, colour, seconds = 2.4) {
  game.toast = { text, sub: sub || '', colour: colour || '#ffd23e', until: game.world.time + seconds };
}

function saveBest(game) {
  if (game.survey.credits > game.best) {
    game.best = game.survey.credits;
    try {
      window.localStorage.setItem(BEST_KEY, String(game.best));
    } catch (err) {
      // Best score is a nicety; the game plays on without it.
    }
  }
}

function endGame(game, reason) {
  game.screen = SCREEN_OVER;
  game.overReason = reason;
  game.toast = null; // the end screen speaks for itself — no toast over it
  saveBest(game);
  game.audio.gameOver();
}

function completeSector(game) {
  const progress = sectorProgress(game.world);
  const bonus = 100 + Math.round(progress * 400) + Math.round(game.timeLeft) * 2;
  game.lastBonus = bonus;
  game.survey.credits += bonus;
  game.audio.sectorClear();
  // Offer three distinct upgrades, drawn from the five.
  const pool = [...UPGRADES];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  game.upgradeChoices = pool.slice(0, 3);
  game.screen = SCREEN_UPGRADE;
}

function applyUpgrade(game, id) {
  if (id === 'tank') game.mods.tank = true;
  if (id === 'scanner') game.mods.scanner = true;
  if (id === 'thrusters') game.mods.thrusters = true;
  if (id === 'plating') game.mods.plating = true;
  if (id === 'ping') game.mods.ping = true;
  game.audio.click();
  startSector(game, game.sectorNumber + 1);
}

/** Handle one frame of input that is not flying: menus and toggles. */
function handleMenuInput(game) {
  const input = game.input;
  if (input.wasPressed('mute')) {
    game.muted = game.audio.toggleMute();
  }
  if (game.screen === SCREEN_TITLE) {
    if (input.wasPressed('confirm') || input.clicked) {
      game.audio.unlock();
      game.audio.click();
      game.screen = SCREEN_PLAY;
      game.startedAt = game.world.time;
      input.clicked = null; // the launch click is not a nav beacon
    }
    return;
  }
  if (game.screen === SCREEN_OVER) {
    if (input.wasPressed('restart')) restartGame(game);
    return;
  }
  if (game.screen === SCREEN_UPGRADE) {
    const pick = (index) => {
      const choice = game.upgradeChoices[index];
      if (choice) applyUpgrade(game, choice.id);
    };
    if (input.wasPressed('one')) pick(0);
    if (input.wasPressed('two')) pick(1);
    if (input.wasPressed('three')) pick(2);
    if (input.clicked) {
      for (let i = 0; i < game.upgradeCards.length; i += 1) {
        const c = game.upgradeCards[i];
        if (input.clicked.x >= c.x && input.clicked.x <= c.x + c.w
          && input.clicked.y >= c.y && input.clicked.y <= c.y + c.h) {
          pick(i);
          break;
        }
      }
    }
    return;
  }
  // In play: pause, restart, mute.
  if (input.wasPressed('pause')) {
    game.paused = !game.paused;
    game.audio.click();
  }
  if (input.wasPressed('restart')) restartGame(game);
}

/** Fresh start from the title: a new survey, same seed family. */
export function restartGame(game) {
  game.survey = createSurvey();
  game.mods = { scanner: false, thrusters: false, ping: false };
  game.sectorNumber = 1;
  game.world = buildSector(1, game.seedBase);
  game.ship = createShip(100);
  game.timeLeft = SECTOR.windowSec;
  game.screen = SCREEN_TITLE;
  game.paused = false;
  game.toast = null;
}

function handleShipEvents(game, events) {
  for (const event of events) {
    if (event.type === 'asteroid' || event.type === 'planet') {
      game.audio.hit();
      showToast(game, 'HULL HIT', event.type === 'asteroid' ? 'an asteroid clipped the Wayfinder' : 'the planet pushed back', '#ff6b81', 1.6);
      if (game.ship.hull <= 0) endGame(game, 'hull');
    } else if (event.type === 'sunburn') {
      game.audio.warn();
      showToast(game, 'TOO CLOSE TO THE STAR', 'hull burning — pull away', '#ff6b81', 1.6);
      if (game.ship.hull <= 0) endGame(game, 'sun');
    } else if (event.type === 'repaired') {
      game.audio.charted();
      showToast(game, 'HULL MENDED', `${event.depot.name} patched the Wayfinder`, '#5cf2c8', 2);
    } else if (event.type === 'fuel-empty') {
      game.audio.warn();
      showToast(game, 'FUEL EMPTY', 'drift to a depot — gravity is free', '#ff6b81', 2.4);
    }
  }
}

function handleSurveyEvents(game, events) {
  for (const event of events) {
    if (event.type === 'charted') {
      game.audio.charted();
      showToast(game, `${event.body.name} CHARTED`, `+${event.body.value} credits — ${event.body.blurb}`, '#5cf2c8', 2.2);
    } else if (event.type === 'anomaly') {
      game.audio.anomaly();
      showToast(game, `ANOMALY: ${event.body.name}`, `+${event.body.value} credits — ${event.body.blurb}`, '#ffd23e', 2.6);
    } else if (event.type === 'tick') {
      game.audio.scanTick(event.progress);
    }
  }
}

/** One simulation step: advance the world and the ship by `dt` seconds. */
export function updateGame(game, dt) {
  handleMenuInput(game);

  // The title screen keeps its sector alive behind the text.
  if (game.screen === SCREEN_TITLE) {
    updateWorld(game.world, dt);
    return;
  }
  if (game.screen !== SCREEN_PLAY || game.paused) return;

  const input = game.input;
  updateWorld(game.world, dt);
  game.timeLeft -= dt;

  if (input.wasPressed('pulse')) {
    if (firePulse(game.survey, game.ship, game.world, game.mods, game.world.time)) {
      game.audio.pulse();
    }
  }

  // Click a body to pin a nav beacon on it.
  if (input.clicked) {
    const click = input.clicked;
    if (click.x < PLAY_WIDTH) {      const bodies = [
        ...game.world.planets.map((p) => ({ x: p.x, y: p.y, label: p.name })),
        ...game.world.anomalies.filter((a) => a.revealed).map((a) => ({ x: a.x, y: a.y, label: a.name })),
        ...game.world.depots.map((d) => ({ x: d.x, y: d.y, label: d.name })),
      ];
      let best = null;
      let bestD = 60;
      for (const b of bodies) {
        const d = Math.hypot(b.x - click.x, b.y - click.y);
        if (d < bestD) {
          bestD = d;
          best = b;
        }
      }
      if (best) {
        game.ship.beacon = best;
        game.audio.click();
      }
    }
  }

  const shipEvents = updateShip(game.ship, game.world, input, dt, game.mods);
  handleShipEvents(game, shipEvents);
  if (game.screen !== SCREEN_PLAY) return;

  const surveyEvents = updateSurvey(game.survey, game.ship, game.world, dt, game.mods, game.world.time);
  handleSurveyEvents(game, surveyEvents);

  // Fuel warnings as the tank runs low.
  if (game.ship.fuel < 20 && game.ship.fuel > 0 && Math.floor(game.world.time) !== Math.floor(game.world.time - dt)) {
    if (Math.floor(game.world.time) % 5 === 0) game.audio.warn();
  }

  if (game.timeLeft <= 0) {
    completeSector(game);
    return;
  }
  const progress = sectorProgress(game.world);
  if (progress >= 1) {
    completeSector(game);
  }
}

/** Draw one frame: world, ship, HUD, log, and the current screen. */
export function drawGame(ctx, game) {
  render.drawBackground(ctx, game.world);
  render.drawSun(ctx, game.world);
  for (const planet of game.world.planets) render.drawPlanet(ctx, game.world, planet);
  for (const anomaly of game.world.anomalies) render.drawAnomaly(ctx, game.world, anomaly);
  for (const depot of game.world.depots) render.drawDepot(ctx, game.world, depot);
  for (const rock of game.world.asteroids) render.drawAsteroid(ctx, rock);
  render.drawScanFx(ctx, game.survey, game.ship);
  render.drawShip(ctx, game.ship, game.world);
  render.drawHUD(ctx, game);
  render.drawLog(ctx, game);

  if (game.toast && game.world.time < game.toast.until) {
    render.drawToast(ctx, game.toast.text, game.toast.sub, game.toast.colour);
  }

  if (game.screen === SCREEN_TITLE) render.drawTitle(ctx, game);
  if (game.screen === SCREEN_UPGRADE) render.drawUpgrade(ctx, game);
  if (game.screen === SCREEN_OVER) render.drawGameOver(ctx, game);
  if (game.paused && game.screen === SCREEN_PLAY) render.drawPaused(ctx);
}

/** The main loop: fixed-step simulation, one draw per frame. */
export function runLoop(canvas, game) {
  const ctx = canvas.getContext('2d');
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      updateGame(game, STEP);
      game.input.endFrame();
      acc -= STEP;
    }
    drawGame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
