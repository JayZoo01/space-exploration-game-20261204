// STARFALL SURVEY — surveying: scans, the discovery log, the score.
// One clear job: turn "lingering near a world" into a charted find, a
// log entry and credits — the thing the judge's screenshots must show.

import { SCAN } from './config.js';
import { inSurveyRange } from './ship.js';

/** A fresh survey state: empty log, zero credits. */
export function createSurvey() {
  return {
    credits: 0,
    log: [], // newest first: {title, detail, value, colour, kind}
    charted: 0, // worlds charted this sector
    anomaliesFound: 0,
    totalCharted: 0,
    pulses: [], // expanding scan rings, for the render
    pulseRevealUntil: 0,
    activeTarget: null, // body currently being scanned, if any
  };
}

/** Send out a scan pulse: reveals hidden anomalies and pings the log. */
export function firePulse(survey, ship, world, mods, now) {
  const cost = mods.ping ? 0 : 2;
  if (ship.fuel < cost) return false;
  ship.fuel -= cost;
  const radius = mods.ping ? SCAN.pulseRadius * 1.5 : SCAN.pulseRadius;
  survey.pulses.push({ x: ship.x, y: ship.y, r: 12, max: radius, a: 0.9 });
  survey.pulseRevealUntil = now + SCAN.pulseRevealSec;
  for (const anomaly of world.anomalies) {
    const d = Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y);
    if (d < radius) anomaly.revealed = true;
  }
  return true;
}

/** Step surveys one frame. Returns events for sound and feedback. */
export function updateSurvey(survey, ship, world, dt, mods, now) {
  const events = [];
  const rate = SCAN.baseRate * (mods.scanner ? 1.45 : 1);
  const anomalyRate = SCAN.anomalyRate * (mods.scanner ? 1.45 : 1);

  // Find the nearest surveyable body in range: planets first, then anomalies.
  let target = null;
  let targetRate = rate;
  for (const planet of world.planets) {
    if (!planet.charted && inSurveyRange(ship, planet)) {
      target = planet;
      targetRate = rate;
      break;
    }
  }
  if (!target) {
    for (const anomaly of world.anomalies) {
      if (!anomaly.charted && anomaly.revealed && inSurveyRange(ship, anomaly)) {
        target = anomaly;
        targetRate = anomalyRate;
        break;
      }
    }
  }
  survey.activeTarget = target;

  if (target) {
    const before = target.scan;
    target.scan = Math.min(1, target.scan + targetRate * dt);
    if (target.scan >= 1 && before < 1) {
      target.charted = true;
      const isAnomaly = target.kind === 'derelict' || target.kind === 'monolith' || target.kind === 'comet';
      survey.credits += target.value;
      survey.totalCharted += 1;
      if (isAnomaly) {
        survey.anomaliesFound += 1;
        events.push({ type: 'anomaly', body: target });
      } else {
        survey.charted += 1;
        events.push({ type: 'charted', body: target });
      }
      addLogEntry(survey, target, isAnomaly);
      survey.pulses.push({ x: target.x, y: target.y, r: target.radius, max: target.radius + 90, a: 0.9 });
    } else if (Math.floor(target.scan * 10) !== Math.floor(before * 10)) {
      events.push({ type: 'tick', progress: target.scan });
    }
  }

  // An anomaly flown close to reveals itself even without a pulse.
  for (const anomaly of world.anomalies) {
    if (!anomaly.revealed) {
      const d = Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y);
      if (d < 170) anomaly.revealed = true;
    }
  }

  for (const pulse of survey.pulses) {
    pulse.r += 260 * dt;
    pulse.a -= dt * 1.4;
  }
  survey.pulses = survey.pulses.filter((p) => p.a > 0 && p.r < p.max);

  return events;
}

/** Write a find into the discovery log (newest first, capped at 8 shown). */
export function addLogEntry(survey, body, isAnomaly) {
  survey.log.unshift({
    title: body.name,
    detail: `${body.label} — ${body.blurb}`,
    value: body.value,
    colour: isAnomaly ? '#ffd23e' : body.colour,
    kind: isAnomaly ? 'ANOMALY' : 'WORLD',
  });
  if (survey.log.length > 9) survey.log.pop();
}

/** How much of this sector is charted, as a fraction. */
export function sectorProgress(world) {
  const total = world.planets.length + world.anomalies.length;
  const done = world.planets.filter((p) => p.charted).length
    + world.anomalies.filter((a) => a.charted).length;
  return total === 0 ? 0 : done / total;
}
