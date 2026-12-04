// STARFALL SURVEY — the sector: star, planets, anomalies, depots, rocks.
// One clear job: build one star system from a seed and keep it moving
// (planets orbit, asteroids drift), so the map is a place, not a picture.

import { ANOMALY_KINDS, NAME_A, NAME_B, PLANET_KINDS, SECTOR } from './config.js';
import { makeRandom, pick, range, rangeInt, shuffle } from './random.js';

/** Build a fresh sector for `sectorNumber` from `seed`. */
export function buildSector(sectorNumber, seed) {
  const rng = makeRandom(seed);
  const table = {
    planets: Math.min(5 + sectorNumber, 8),
    asteroids: 10 + sectorNumber * 3,
    anomalies: sectorNumber === 1 ? 1 : 2,
  };
  const centre = SECTOR.orbitCentre;

  // The star sits at the centre of the map; everything orbits it.
  const sun = { x: centre.x, y: centre.y, radius: SECTOR.sunRadius, pulse: 0 };

  // Planets: distinct kinds, spread over orbit rings so no two share a lane.
  const kinds = shuffle(rng, [...PLANET_KINDS]);
  const rings = [];
  const ringCount = table.planets;
  for (let i = 0; i < ringCount; i += 1) {
    rings.push(96 + (i * (330 - 96)) / Math.max(1, ringCount - 1));
  }
  const planets = [];
  const usedNames = new Set();
  for (let i = 0; i < ringCount; i += 1) {
    const kind = kinds[i % kinds.length];
    let name = '';
    do {
      name = `${pick(rng, NAME_A)} ${pick(rng, NAME_B)}`.toUpperCase();
    } while (usedNames.has(name));
    usedNames.add(name);
    const isGiant = kind.kind === 'gas';
    planets.push({
      id: i,
      name,
      kind: kind.kind,
      label: kind.label,
      colour: kind.colour,
      glow: kind.glow,
      dark: kind.dark,
      value: kind.value + rangeInt(rng, -20, 60),
      blurb: kind.blurb,
      orbitRadius: rings[i] + range(rng, -8, 8),
      angle: range(rng, 0, Math.PI * 2),
      angularSpeed: (0.02 + rng() * 0.02) * (rng() < 0.5 ? 1 : -1) * (120 / rings[i]),
      radius: isGiant ? range(rng, 30, 38) : range(rng, 15, 24),
      ringed: isGiant || rng() < 0.18,
      charted: false,
      scan: 0,
      x: 0,
      y: 0,
    });
  }

  // Anomalies: rare finds parked between the lanes, hidden until pinged.
  const anomalies = [];
  for (let i = 0; i < table.anomalies; i += 1) {
    const kind = ANOMALY_KINDS[i % ANOMALY_KINDS.length];
    const angle = range(rng, 0, Math.PI * 2);
    const orbitRadius = range(rng, 130, 320);
    anomalies.push({
      id: i,
      name: kind.label.toUpperCase(),
      kind: kind.kind,
      label: kind.label,
      colour: kind.colour,
      value: kind.value + rangeInt(rng, 0, 80),
      blurb: kind.blurb,
      orbitRadius,
      angle,
      angularSpeed: 0.008 * (rng() < 0.5 ? 1 : -1),
      radius: 13,
      charted: false,
      scan: 0,
      revealed: false, // a scan pulse (or flying close) reveals it
      x: 0,
      y: 0,
    });
  }

  // Fuel depots: orbital stations where the tank refills and hull mends.
  const depots = [];
  for (let i = 0; i < 2; i += 1) {
    const orbitRadius = i === 0 ? 210 : 300;
    depots.push({
      id: i,
      name: i === 0 ? 'DEPOT KESTREL' : 'DEPOT HERON',
      orbitRadius,
      angle: range(rng, 0, Math.PI * 2),
      angularSpeed: 0.03 * (120 / orbitRadius),
      radius: 16,
      x: 0,
      y: 0,
    });
  }

  // Asteroids: drifting rocks in the outer dark, between the lanes.
  const asteroids = [];
  for (let i = 0; i < table.asteroids; i += 1) {
    const angle = range(rng, 0, Math.PI * 2);
    const dist = range(rng, 120, 430);
    asteroids.push({
      id: i,
      x: centre.x + Math.cos(angle) * dist,
      y: centre.y + Math.sin(angle) * dist,
      vx: range(rng, -14, 14),
      vy: range(rng, -14, 14),
      radius: range(rng, 6, 16),
      spin: range(rng, -0.8, 0.8),
      angle: range(rng, 0, Math.PI * 2),
      seed: rangeInt(rng, 0, 9999),
    });
  }

  // Background stars and nebula blobs, fixed for the sector.
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({
      x: range(rng, 0, 1280),
      y: range(rng, 0, 720),
      r: range(rng, 0.5, 1.9),
      twinkle: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.4, 1.6),
      colour: pick(rng, ['#ffffff', '#9fc4ff', '#ffd9a0', '#ffffff']),
      layer: rangeInt(rng, 1, 3),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 5; i += 1) {
    nebulae.push({
      x: range(rng, 0, 1280),
      y: range(rng, 0, 720),
      r: range(rng, 180, 340),
      colour: pick(rng, ['88, 60, 180', '24, 120, 140', '190, 70, 110']),
      alpha: range(rng, 0.1, 0.2),
    });
  }

  const world = {
    sectorNumber,
    seed,
    sun,
    planets,
    anomalies,
    depots,
    asteroids,
    stars,
    nebulae,
    time: 0,
  };
  placeOrbiters(world);
  return world;
}

/** Put every orbiting body at its current angle around the sun. */
export function placeOrbiters(world) {
  const { x: cx, y: cy } = world.sun;
  for (const list of [world.planets, world.anomalies, world.depots]) {
    for (const body of list) {
      body.x = cx + Math.cos(body.angle) * body.orbitRadius;
      body.y = cy + Math.sin(body.angle) * body.orbitRadius;
    }
  }
}

/** Advance orbits, asteroid drift and the star's pulse by `dt` seconds. */
export function updateWorld(world, dt) {
  world.time += dt;
  world.sun.pulse += dt;
  for (const list of [world.planets, world.anomalies, world.depots]) {
    for (const body of list) {
      body.angle += body.angularSpeed * dt;
    }
  }
  placeOrbiters(world);
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    // Rocks that drift off the map wrap to the far side, still in play.
    if (rock.x < -30) rock.x = 1300;
    if (rock.x > 1310) rock.x = -20;
    if (rock.y < -30) rock.y = 740;
    if (rock.y > 750) rock.y = -20;
  }
}

/** Every body that pulls the ship: the star (hard) and each planet (soft). */
export function gravityWells(world) {
  const wells = [{ x: world.sun.x, y: world.sun.y, strength: 52000, radius: world.sun.radius }];
  for (const planet of world.planets) {
    wells.push({
      x: planet.x,
      y: planet.y,
      strength: 5200 * (planet.radius / 20),
      radius: planet.radius,
    });
  }
  return wells;
}

/** The nearest body of any kind to a point, for nav readouts. */
export function nearestBody(world, x, y) {
  let best = null;
  let bestDist = Infinity;
  const consider = (body, label) => {
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < bestDist) {
      bestDist = d;
      best = { body, label, dist: d };
    }
  };
  for (const p of world.planets) consider(p, p.charted ? `${p.name} · charted` : p.name);
  for (const a of world.anomalies) {
    if (a.revealed) consider(a, a.name);
  }
  for (const d of world.depots) consider(d, d.name);
  consider(world.sun, 'THE STAR · keep clear');
  return best;
}
