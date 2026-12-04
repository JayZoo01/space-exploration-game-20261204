// STARFALL SURVEY — the survey ship: thrust, gravity, fuel and hull.
// One clear job: how the ship moves and what it costs. Gravity is free,
// thrust costs fuel — that is the whole route-planning game.

import { PLAY_WIDTH, SECTOR, SHIP, VIEW } from './config.js';
import { gravityWells } from './world.js';

/** A fresh ship at the edge of a new sector, pointed at the star. */
export function createShip(fuel) {
  return {
    x: 120,
    y: 120,
    vx: 40,
    vy: 20,
    angle: Math.PI / 4, // nose direction, for drawing
    fuel,
    fuelMax: SHIP.fuelMax,
    hull: SHIP.hullMax,
    hullMax: SHIP.hullMax,
    invulnerable: 0,
    thrusting: false,
    trail: [], // recent positions, for the engine ribbon
    sunBurn: 0, // seconds spent inside the star's heat
  };
}

/** Step the ship one frame. Returns events the game turns into feedback. */
export function updateShip(ship, world, input, dt, mods) {
  const events = [];
  const dir = input ? input.thrustDirection() : null;
  const burnRate = SHIP.thrustFuelPerSec * (mods.thrusters ? 0.7 : 1);
  ship.thrusting = false;

  if (dir && ship.fuel > 0) {
    ship.vx += dir.x * SHIP.thrust * dt;
    ship.vy += dir.y * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - burnRate * dt);
    ship.thrusting = true;
    ship.angle = Math.atan2(dir.y, dir.x);
  }

  // Gravity: the star pulls hard, planets tug. A slingshot costs no fuel.
  for (const well of gravityWells(world)) {
    const dx = well.x - ship.x;
    const dy = well.y - ship.y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq) || 1;
    const pull = well.strength / Math.max(distSq, 900);
    ship.vx += (dx / dist) * pull * dt;
    ship.vy += (dy / dist) * pull * dt;
  }

  // Cap speed so a long fall never becomes unsteerable.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The map is the whole screen: bounce softly off its edges.
  if (ship.x < 14) { ship.x = 14; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > PLAY_WIDTH - 14) { ship.x = PLAY_WIDTH - 14; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 14) { ship.y = 14; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > VIEW.height - 14) { ship.y = VIEW.height - 14; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Engine ribbon: remember where the ship has been.
  ship.trail.push({ x: ship.x, y: ship.y, a: 0.55 });
  if (ship.trail.length > 26) ship.trail.shift();
  for (const p of ship.trail) p.a -= dt * 0.9;

  if (ship.invulnerable > 0) ship.invulnerable -= dt;

  // The star burns: lingering in its heat drains hull.
  const sunDist = Math.hypot(ship.x - world.sun.x, ship.y - world.sun.y);
  if (sunDist < SECTOR.sunHeatRadius) {
    ship.sunBurn += dt;
    if (ship.sunBurn > 1.1) {
      ship.sunBurn = 0;
      if (ship.invulnerable <= 0) {
        ship.hull -= 1;
        ship.invulnerable = SHIP.invulnerableSec;
        events.push({ type: 'sunburn' });
      }
    }
  } else {
    ship.sunBurn = Math.max(0, ship.sunBurn - dt * 2);
  }

  // Asteroid hits: a bump, a lost hull point, a shove away from the rock.
  if (ship.invulnerable <= 0) {
    for (const rock of world.asteroids) {
      const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
      if (d < ship.radius + rock.radius) {
        ship.hull -= 1;
        ship.invulnerable = SHIP.invulnerableSec;
        const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx = Math.cos(push) * 260;
        ship.vy = Math.sin(push) * 260;
        events.push({ type: 'asteroid', rock });
        break;
      }
    }
  }

  // Flying into a planet is a crash too — but a gentle one: bounce off.
  for (const planet of world.planets) {
    const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
    if (d < ship.radius + planet.radius - 2) {
      const push = Math.atan2(ship.y - planet.y, ship.x - planet.x);
      ship.x = planet.x + Math.cos(push) * (planet.radius + ship.radius);
      ship.y = planet.y + Math.sin(push) * (planet.radius + ship.radius);
      ship.vx = Math.cos(push) * Math.max(120, Math.abs(ship.vx));
      ship.vy = Math.sin(push) * Math.max(120, Math.abs(ship.vy));
      if (ship.invulnerable <= 0) {
        ship.hull -= 1;
        ship.invulnerable = SHIP.invulnerableSec;
        events.push({ type: 'planet' });
      }
    }
  }

  // Docking: slow and close to a depot refuels and mends one hull point.
  for (const depot of world.depots) {
    const d = Math.hypot(ship.x - depot.x, ship.y - depot.y);
    const slow = Math.hypot(ship.vx, ship.vy) < 90;
    if (d < depot.radius + 26 && slow) {
      const wasLow = ship.fuel < ship.fuelMax;
      ship.fuel = Math.min(ship.fuelMax, ship.fuel + 34 * dt);
      if (wasLow && ship.fuel >= ship.fuelMax && ship.hull < ship.hullMax) {
        ship.hull += 1;
        events.push({ type: 'repaired', depot });
      }
    }
  }

  if (ship.fuel <= 0.01 && !ship.outOfFuel) {
    ship.outOfFuel = true;
    events.push({ type: 'fuel-empty' });
  } else if (ship.fuel > 1) {
    ship.outOfFuel = false;
  }

  return events;
}

/** Is the ship close enough to a body to survey it? */
export function inSurveyRange(ship, body) {
  const d = Math.hypot(ship.x - body.x, ship.y - body.y);
  return d < body.radius + SHIP.scanRange;
}
