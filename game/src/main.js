// STARFALL SURVEY — entry point.
// One clear job: wire the canvas, input and audio together, then either
// render one deterministic screenshot scene (?shot=…) or start the loop.

import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createGame, runLoop } from './game.js';
import { renderShot } from './shots.js';
import { VIEW } from './config.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = params.get('seed') || 'veridia-reach';

const input = createInput(canvas);
const audio = createAudio();

if (shot) {
  // Screenshot mode: no audio, no loop — one frame, drawn once, then idle.
  // The game is fully simulated synchronously, so the frame is ready the
  // moment the page loads.
  document.title = `Starfall Survey — ${shot}`;
  renderShot(canvas, input, audio, shot, `${seed}-${shot}`);
} else {
  const game = createGame(input, audio, 'veridia-reach');
  runLoop(canvas, game);
}
