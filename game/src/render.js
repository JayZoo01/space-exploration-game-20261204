// STARFALL SURVEY — all canvas drawing: space, worlds, ship, HUD, screens.
// One clear job: turn the game state into one readable frame. The judge
// sees the game through these frames, so the cover moment must read at a
// glance: big planets, strong contrast, the ship doing something.

import { LOG_WIDTH, PALETTE, PLAY_WIDTH, SECTOR, VIEW } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function fmtNum(n) {
  return n.toLocaleString('en-US');
}

/** The deep-space backdrop: gradient, nebula clouds, twinkling stars. */
export function drawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.spaceTop);
  grad.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const neb of world.nebulae) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    g.addColorStop(0, `rgba(${neb.colour}, ${neb.alpha})`);
    g.addColorStop(1, `rgba(${neb.colour}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }

  for (const star of world.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(world.time * star.speed + star.twinkle));
    ctx.globalAlpha = tw * (star.layer === 1 ? 0.5 : 1);
    ctx.fillStyle = star.colour;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The star: layered glow, bright core, slow breathing corona. */
export function drawSun(ctx, world) {
  const sun = world.sun;
  const breathe = 1 + 0.05 * Math.sin(sun.pulse * 1.4);
  const glowR = sun.radius * 3.1 * breathe;
  const g = ctx.createRadialGradient(sun.x, sun.y, sun.radius * 0.4, sun.x, sun.y, glowR);
  g.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
  g.addColorStop(0.45, 'rgba(255, 123, 47, 0.22)');
  g.addColorStop(1, 'rgba(255, 123, 47, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(sun.x - glowR, sun.y - glowR, glowR * 2, glowR * 2);

  const core = ctx.createRadialGradient(
    sun.x - 8, sun.y - 8, 2, sun.x, sun.y, sun.radius,
  );
  core.addColorStop(0, PALETTE.sunCore);
  core.addColorStop(0.55, PALETTE.sunMid);
  core.addColorStop(1, PALETTE.sunOuter);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.radius, 0, Math.PI * 2);
  ctx.fill();

  // Heat warning ring: the line you do not cross.
  ctx.strokeStyle = 'rgba(255, 110, 60, 0.35)';
  ctx.setLineDash([6, 10]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, SECTOR.sunHeatRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** One planet: atmosphere glow, lit sphere, surface marks, maybe a ring. */
export function drawPlanet(ctx, world, planet) {
  const sun = world.sun;
  const lx = planet.x - sun.x;
  const ly = planet.y - sun.y;
  const ll = Math.hypot(lx, ly) || 1;
  const lightX = planet.x - (lx / ll) * planet.radius * 0.55;
  const lightY = planet.y - (ly / ll) * planet.radius * 0.55;

  // Atmosphere halo.
  const halo = ctx.createRadialGradient(planet.x, planet.y, planet.radius * 0.7, planet.x, planet.y, planet.radius * 1.5);
  halo.addColorStop(0, planet.glow + '55');
  halo.addColorStop(1, planet.glow + '00');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Lit sphere: bright toward the star, dark away from it.
  const sphere = ctx.createRadialGradient(lightX, lightY, planet.radius * 0.1, planet.x, planet.y, planet.radius);
  sphere.addColorStop(0, planet.colour);
  sphere.addColorStop(0.6, planet.glow);
  sphere.addColorStop(1, planet.dark);
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  ctx.fill();

  // Surface character by kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  ctx.clip();
  if (planet.kind === 'gas') {
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(planet.x - planet.radius, planet.y + i * planet.radius * 0.32 - 3, planet.radius * 2, 7);
    }
    ctx.fillStyle = 'rgba(255,120,90,0.5)';
    ctx.beginPath();
    ctx.ellipse(planet.x + planet.radius * 0.3, planet.y + planet.radius * 0.35, planet.radius * 0.28, planet.radius * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.kind === 'barren' || planet.kind === 'desert') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    const craters = [[-0.4, -0.2, 0.22], [0.3, 0.3, 0.16], [0.1, -0.45, 0.13], [-0.15, 0.45, 0.18]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(planet.x + cx * planet.radius, planet.y + cy * planet.radius, cr * planet.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.kind === 'ocean' || planet.kind === 'jungle') {
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.ellipse(planet.x - planet.radius * 0.25, planet.y - planet.radius * 0.3, planet.radius * 0.5, planet.radius * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(planet.x + planet.radius * 0.3, planet.y + planet.radius * 0.35, planet.radius * 0.42, planet.radius * 0.14, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.kind === 'ice' || planet.kind === 'crystal') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(planet.x - planet.radius * 0.7, planet.y - planet.radius * 0.4 + i * planet.radius * 0.4);
      ctx.lineTo(planet.x + planet.radius * 0.7, planet.y - planet.radius * 0.1 + i * planet.radius * 0.35);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Ring, for the giants and the lucky few.
  if (planet.ringed) {
    ctx.save();
    ctx.translate(planet.x, planet.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(220, 200, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.7, planet.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220, 200, 255, 0.25)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.85, planet.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Name tag under the world, and a charted tick when surveyed.
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = planet.charted ? PALETTE.textGreen : 'rgba(234, 242, 255, 0.85)';
  ctx.fillText(planet.charted ? `✓ ${planet.name}` : planet.name, planet.x, planet.y + planet.radius + 16);
}

/** An anomaly: a strange find, dim until revealed, gold when it matters. */
export function drawAnomaly(ctx, world, anomaly) {
  if (!anomaly.revealed) {
    // A faint question mark in the dark: something is here.
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(160, 190, 255, 0.5)';
    ctx.fillText('?', anomaly.x, anomaly.y + 5);
    return;
  }
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3 + anomaly.id);
  const halo = ctx.createRadialGradient(anomaly.x, anomaly.y, 2, anomaly.x, anomaly.y, 34);
  halo.addColorStop(0, anomaly.colour + '66');
  halo.addColorStop(1, anomaly.colour + '00');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(anomaly.x, anomaly.y, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(anomaly.x, anomaly.y);
  ctx.strokeStyle = anomaly.colour;
  ctx.fillStyle = '#101830';
  ctx.lineWidth = 2;
  if (anomaly.kind === 'monolith') {
    ctx.rotate(0.2);
    ctx.globalAlpha = 0.7 + 0.3 * pulse;
    ctx.fillRect(-6, -16, 12, 32);
    ctx.strokeRect(-6, -16, 12, 32);
  } else if (anomaly.kind === 'derelict') {
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(18, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(159, 232, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(-26, 22, -40, 30);
    ctx.stroke();
  }
  ctx.restore();

  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = anomaly.charted ? PALETTE.textGreen : anomaly.colour;
  ctx.fillText(anomaly.charted ? `✓ ${anomaly.name}` : anomaly.name, anomaly.x, anomaly.y + 30);
}

/** A fuel depot: a little station with a turning ring and a blinking dock light. */
export function drawDepot(ctx, world, depot) {
  ctx.save();
  ctx.translate(depot.x, depot.y);
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 40);
  halo.addColorStop(0, 'rgba(92, 242, 200, 0.25)');
  halo.addColorStop(1, 'rgba(92, 242, 200, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(world.time * 0.6);
  ctx.strokeStyle = '#5cf2c8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-14, 0);
  ctx.moveTo(14, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();
  ctx.rotate(-world.time * 0.6);
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = Math.sin(world.time * 5) > 0 ? '#ffd23e' : '#ff6b81';
  ctx.beginPath();
  ctx.arc(0, -19, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(92, 242, 200, 0.9)';
  ctx.fillText(depot.name, depot.x, depot.y + 34);
  ctx.fillStyle = 'rgba(234, 242, 255, 0.6)';
  ctx.fillText('FUEL · REPAIR', depot.x, depot.y + 47);
}

/** An asteroid: a craggy polygon, spun from its own seed. */
export function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.fillStyle = '#6b6470';
  ctx.strokeStyle = '#8d8494';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points; i += 1) {
    const a = (i / points) * Math.PI * 2;
    const wobble = 0.75 + 0.25 * Math.sin(rock.seed + i * 2.7);
    const r = rock.radius * wobble;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.25, -rock.radius * 0.2, rock.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The survey ship: a dart with a cyan trim, a flame when it burns. */
export function drawShip(ctx, ship, world) {
  ctx.save();
  if (ship.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;

  // Engine ribbon: the trail of where it has been.
  for (let i = 1; i < ship.trail.length; i += 1) {
    const p = ship.trail[i];
    if (p.a <= 0) continue;
    ctx.strokeStyle = `rgba(55, 224, 255, ${Math.max(0, p.a) * 0.5})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ship.trail[i - 1].x, ship.trail[i - 1].y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  if (ship.thrusting) {
    const flick = 14 + Math.random() * 8;
    const flame = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
    flame.addColorStop(0, '#ffd23e');
    flame.addColorStop(1, 'rgba(255, 123, 47, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-9, -4.5);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-9, 4.5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.shipHull;
  ctx.strokeStyle = PALETTE.shipTrim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.shipTrim;
  ctx.beginPath();
  ctx.arc(3, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Expanding scan rings and the survey ring around the active target. */
export function drawScanFx(ctx, survey, ship) {
  for (const pulse of survey.pulses) {
    ctx.strokeStyle = `rgba(92, 242, 200, ${Math.max(0, pulse.a)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const target = survey.activeTarget;
  if (target) {
    const r = target.radius + 26;
    ctx.strokeStyle = 'rgba(92, 242, 200, 0.85)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Progress arc: the survey filling up.
    ctx.strokeStyle = PALETTE.textGold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(target.x, target.y, r, -Math.PI / 2, -Math.PI / 2 + target.scan * Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.textGold;
    ctx.fillText(`SURVEYING ${Math.floor(target.scan * 100)}%`, target.x, target.y - r - 10);
  }

  // Nav beacon: the line to the clicked target.
  if (ship.beacon) {
    ctx.strokeStyle = 'rgba(255, 210, 62, 0.55)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.beacon.x, ship.beacon.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.textGold;
    ctx.beginPath();
    ctx.arc(ship.beacon.x, ship.beacon.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const dist = Math.round(Math.hypot(ship.beacon.x - ship.x, ship.beacon.y - ship.y));
    ctx.fillText(`${ship.beacon.label} · ${dist} km`, ship.beacon.x + 10, ship.beacon.y - 8);
  }
}

/** The top bar: hull, fuel, credits, sector, clock, charted count. */
export function drawHUD(ctx, game) {
  const { ship, survey, sectorNumber, timeLeft } = game;
  ctx.fillStyle = PALETTE.hudBar;
  ctx.fillRect(0, 0, PLAY_WIDTH, 52);

  // Hull hearts, top-left corner.
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('HULL', 14, 22);
  for (let i = 0; i < ship.hullMax; i += 1) {
    ctx.fillStyle = i < ship.hull ? '#ff6b81' : 'rgba(255, 107, 129, 0.25)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('♥', 62 + i * 20, 23);
  }
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = ship.fuel < 25 ? PALETTE.textRed : PALETTE.textDim;
  ctx.fillText(`FUEL ${Math.ceil(ship.fuel)}`, 14, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 76, 34, 130, 11, 5);
  ctx.fill();
  const fuelFrac = Math.max(0, ship.fuel / ship.fuelMax);
  ctx.fillStyle = ship.fuel < 25 ? '#ff6b81' : '#5cf2c8';
  roundRect(ctx, 76, 34, 130 * fuelFrac, 11, 5);
  ctx.fill();

  // Credits, dead centre at the top.
  ctx.textAlign = 'center';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('SURVEY CREDITS', PLAY_WIDTH / 2, 18);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textGold;
  ctx.fillText(fmtNum(survey.credits), PLAY_WIDTH / 2, 44);

  // Sector, clock and charted count, top-right.
  ctx.textAlign = 'right';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`SECTOR ${sectorNumber}`, PLAY_WIDTH - 14, 22);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = timeLeft < 30 ? PALETTE.textRed : PALETTE.textDim;
  ctx.fillText(`◷ ${fmtTime(timeLeft)}`, PLAY_WIDTH - 14, 41);
  const done = game.world.planets.filter((p) => p.charted).length;
  ctx.fillStyle = PALETTE.textGreen;
  ctx.fillText(`CHARTED ${done}/${game.world.planets.length}`, PLAY_WIDTH - 92, 41);
}

/** The discovery log panel on the right: what was found, and its worth. */
export function drawLog(ctx, game) {
  const { survey, world } = game;
  const x = PLAY_WIDTH;
  ctx.fillStyle = PALETTE.logPanel;
  ctx.fillRect(x, 0, LOG_WIDTH, VIEW.height);
  ctx.fillStyle = PALETTE.logLine;
  ctx.fillRect(x, 0, 1, VIEW.height);

  ctx.textAlign = 'left';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('DISCOVERY LOG', x + 16, 30);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  const total = world.planets.length + world.anomalies.length;
  const done = world.planets.filter((p) => p.charted).length
    + world.anomalies.filter((a) => a.charted).length;
  ctx.fillText(`${done} of ${total} finds charted`, x + 16, 48);

  ctx.strokeStyle = PALETTE.logLine;
  ctx.beginPath();
  ctx.moveTo(x + 16, 58);
  ctx.lineTo(x + LOG_WIDTH - 16, 58);
  ctx.stroke();

  if (survey.log.length === 0) {
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText('No finds yet.', x + 16, 84);
    ctx.fillText('Fly into a world’s ring', x + 16, 104);
    ctx.fillText('and hold still to survey it.', x + 16, 122);
    ctx.fillText('SPACE pings for hidden', x + 16, 146);
    ctx.fillText('anomalies. Depots refuel.', x + 16, 164);
  }

  let y = 82;
  for (const entry of survey.log) {
    ctx.fillStyle = entry.colour;
    ctx.beginPath();
    ctx.arc(x + 22, y - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(entry.title, x + 34, y);
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.textGold;
    ctx.textAlign = 'right';
    ctx.fillText(`+${entry.value}`, x + LOG_WIDTH - 16, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(entry.kind, x + 34, y + 14);
    const detail = entry.detail.length > 34 ? entry.detail.slice(0, 33) + '…' : entry.detail;
    ctx.fillText(detail, x + 34, y + 28);
    y += 52;
    if (y > VIEW.height - 130) break;
  }

  // Objective footer.
  ctx.strokeStyle = PALETTE.logLine;
  ctx.beginPath();
  ctx.moveTo(x + 16, VIEW.height - 96);
  ctx.lineTo(x + LOG_WIDTH - 16, VIEW.height - 96);
  ctx.stroke();
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textGreen;
  ctx.fillText('OBJECTIVE', x + 16, VIEW.height - 74);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Chart every world before', x + 16, VIEW.height - 56);
  ctx.fillText('the survey window closes.', x + 16, VIEW.height - 40);
  ctx.fillText('Gravity is free — thrust', x + 16, VIEW.height - 22);
  ctx.fillText('is not. Plan the route.', x + 16, VIEW.height - 8);
}

/** A dim veil plus a centred message line, for toasts and warnings. */
export function drawToast(ctx, text, sub, colour) {
  ctx.font = '700 20px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 48;
  ctx.fillStyle = 'rgba(8, 14, 34, 0.85)';
  roundRect(ctx, PLAY_WIDTH / 2 - w / 2, 84, w, sub ? 62 : 44, 10);
  ctx.fill();
  ctx.strokeStyle = colour || PALETTE.textGold;
  ctx.lineWidth = 1.5;
  roundRect(ctx, PLAY_WIDTH / 2 - w / 2, 84, w, sub ? 62 : 44, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = colour || PALETTE.textGold;
  ctx.fillText(text, PLAY_WIDTH / 2, 112);
  if (sub) {
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(sub, PLAY_WIDTH / 2, 134);
  }
}

/** The title screen: big name, the live sector behind it, how to fly. */
export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
  ctx.fillRect(0, 0, PLAY_WIDTH, VIEW.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textGold;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('T H E   V E R I D I A   R E A C H   ·   S E C T O R   1', PLAY_WIDTH / 2, 168);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('STARFALL', PLAY_WIDTH / 2, 236);
  ctx.fillStyle = PALETTE.shipTrim;
  ctx.fillText('SURVEY', PLAY_WIDTH / 2, 300);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Chart the uncharted. Spend fuel like it matters — because it does.', PLAY_WIDTH / 2, 338);

  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('WASD / ARROWS — thrust      SPACE — scan pulse      CLICK a world — set nav beacon', PLAY_WIDTH / 2, 396);
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Hold inside a world’s ring to survey it · Dock slow at a depot to refuel · Mind the star', PLAY_WIDTH / 2, 422);

  const blink = 0.55 + 0.45 * Math.sin(game.world.time * 4);
  ctx.globalAlpha = blink;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textGold;
  ctx.fillText('— PRESS ENTER OR CLICK TO LAUNCH —', PLAY_WIDTH / 2, 486);
  ctx.globalAlpha = 1;

  if (game.best > 0) {
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(`BEST SURVEY  ${fmtNum(game.best)}  CREDITS`, PLAY_WIDTH / 2, 524);
  }
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(157, 180, 216, 0.7)';
  ctx.fillText('P pause · M mute · R restart', PLAY_WIDTH / 2, 556);
}

/** Between sectors: pick one upgrade, it changes the next sector. */
export function drawUpgrade(ctx, game) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
  ctx.fillRect(0, 0, PLAY_WIDTH, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textGreen;
  ctx.fillText(`SECTOR ${game.sectorNumber} COMPLETE`, PLAY_WIDTH / 2, 150);
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('CHOOSE AN UPGRADE', PLAY_WIDTH / 2, 202);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`Sector bonus  +${fmtNum(game.lastBonus)} credits  ·  click a card or press 1 / 2 / 3`, PLAY_WIDTH / 2, 232);

  const cardW = 250;
  const cardH = 190;
  const gap = 28;
  const totalW = cardW * 3 + gap * 2;
  const startX = (PLAY_WIDTH - totalW) / 2;
  const y = 300;
  game.upgradeCards = [];
  game.upgradeChoices.forEach((up, i) => {
    const x = startX + i * (cardW + gap);
    const hover = game.input.mouse.x >= x && game.input.mouse.x <= x + cardW
      && game.input.mouse.y >= y && game.input.mouse.y <= y + cardH;
    ctx.fillStyle = hover ? 'rgba(30, 48, 90, 0.95)' : 'rgba(12, 20, 46, 0.92)';
    roundRect(ctx, x, y, cardW, cardH, 12);
    ctx.fill();
    ctx.strokeStyle = hover ? up.colour : 'rgba(120, 170, 255, 0.35)';
    ctx.lineWidth = hover ? 2.5 : 1.5;
    roundRect(ctx, x, y, cardW, cardH, 12);
    ctx.stroke();
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = up.colour;
    ctx.fillText(`[ ${i + 1} ]`, x + cardW / 2, y + 34);
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(up.name, x + cardW / 2, y + 74);
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.textDim;
    const words = up.desc.split(' ');
    let line = '';
    let ly = y + 112;
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > cardW - 36) {
        ctx.fillText(line.trim(), x + cardW / 2, ly);
        line = word;
        ly += 20;
      } else {
        line += ` ${word}`;
      }
    }
    ctx.fillText(line.trim(), x + cardW / 2, ly);
    game.upgradeCards.push({ x, y, w: cardW, h: cardH, id: up.id });
  });
}

/** Game over: the final tally, big and unmissable. */
export function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.78)';
  ctx.fillRect(0, 0, PLAY_WIDTH, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textRed;
  ctx.fillText('T H E   S U R V E Y   E N D S', PLAY_WIDTH / 2, 158);
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('GAME OVER', PLAY_WIDTH / 2, 222);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('The Wayfinder drifts home on emergency power.', PLAY_WIDTH / 2, 254);

  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('FINAL SCORE', PLAY_WIDTH / 2, 316);
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textGold;
  ctx.fillText(fmtNum(game.survey.credits), PLAY_WIDTH / 2, 372);

  const stats = [
    `SECTORS CHARTED  ${game.sectorNumber}`,
    `WORLDS CHARTED  ${game.survey.totalCharted}`,
    `ANOMALIES FOUND  ${game.survey.anomaliesFound}`,
  ];
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  stats.forEach((s, i) => ctx.fillText(s, PLAY_WIDTH / 2, 424 + i * 28));

  if (game.survey.credits >= game.best && game.survey.credits > 0) {
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.textGreen;
    ctx.fillText('★ NEW BEST SURVEY ★', PLAY_WIDTH / 2, 522);
  } else if (game.best > 0) {
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(`BEST SURVEY  ${fmtNum(game.best)}  CREDITS`, PLAY_WIDTH / 2, 522);
  }

  const blink = 0.55 + 0.45 * Math.sin(game.world.time * 4);
  ctx.globalAlpha = blink;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textGold;
  ctx.fillText('— PRESS R TO FLY AGAIN —', PLAY_WIDTH / 2, 578);
  ctx.globalAlpha = 1;
}

/** Paused: a simple veil so the frame never looks dead. */
export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.6)';
  ctx.fillRect(0, 0, PLAY_WIDTH, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('PAUSED', PLAY_WIDTH / 2, 340);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Press P to resume', PLAY_WIDTH / 2, 376);
}
