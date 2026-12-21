// Senja Ring Runner — game loop and state.
// Chase view over a sunset island: thread the ring course, mind fuel and
// stall, then land on the lit runway. Keyboard + mouse, no network, no assets.
import { buildFeatures } from './terrain.js';
import { newAircraft, stepFlight } from './flight-model.js';
import {
  newSortie, stepSortie, loadBest, saveBest, RING_COURSE,
} from './missions.js';
import {
  makeCamera, drawSky, drawSea, drawTerrain, drawRunway, drawFeatures,
  drawClouds, drawRings, drawPlaneShadow, drawAircraft,
} from './render.js';
import {
  drawMissionCard, drawScoreCard, drawCompass, drawInstruments,
  drawMinimap, drawThrottle, drawReticle, drawBanner,
} from './hud.js';
import { drawTitle, drawHelp, drawPaused, drawComplete } from './overlays.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const features = buildFeatures();
const input = createInput(canvas);
const audio = createAudio();

let plane = newAircraft();
let sortie = newSortie();
let best = loadBest();
let state = 'title';
let cam = { heading: plane.heading, pitch: 0.03 };
let clock = 0;
let stallHornAt = 0;

const shotParam = new URLSearchParams(location.search).get('shot');

function resetSortie() {
  plane = newAircraft();
  sortie = newSortie();
  sortie.messageUntil = clock + 5;
  cam = { heading: plane.heading, pitch: 0.03 };
}

function startFlying() {
  resetSortie();
  state = 'flying';
  audio.start();
}

// Deterministic scenes for the entry screenshots (?shot=1..4): the same
// renderer and HUD a player sees, posed at four beats of one sortie.
function poseShot(n) {
  clock = 14 + n * 3.7;
  state = 'flying';
  if (n === 1) {
    Object.assign(plane, { x: 620, y: 336, z: -1500, heading: 0.02, roll: 0.1, speed: 88, throttle: 0.74, fuel: 96 });
    sortie.elapsed = 18;
  } else if (n === 2) {
    Object.assign(plane, { x: -1280, y: 505, z: -1720, heading: 0.34, roll: 0.3, pitch: 0.04, speed: 94, throttle: 0.8, fuel: 81, gearDown: false });
    Object.assign(sortie, { ringIndex: 2, ringsHit: 2, score: 1520, combo: 2, bestCombo: 2, elapsed: 74 });
    sortie.message = 'River Bend threaded — next: Town Overlook';
    sortie.messageUntil = clock + 9;
  } else if (n === 3) {
    Object.assign(plane, { x: 614, y: 296, z: -1090, heading: 0.01, roll: 0.04, pitch: -0.13, speed: 52, throttle: 0.34, fuel: 47, gearDown: true, flaps: 1 });
    Object.assign(sortie, { ringIndex: RING_COURSE.length, ringsHit: 9, score: 5680, combo: 9, bestCombo: 9, elapsed: 236 });
    sortie.message = 'All rings threaded. Land on the lit runway.';
    sortie.messageUntil = clock + 9;
  } else {
    Object.assign(plane, { x: -860, y: 790, z: 60, heading: -0.52, roll: -0.3, pitch: 0.04, speed: 97, throttle: 0.82, fuel: 74, gearDown: false });
    Object.assign(sortie, { ringIndex: 3, ringsHit: 3, score: 2380, combo: 3, bestCombo: 3, elapsed: 118 });
    best = { score: 7210, rings: 9, seconds: 251, grade: 'Golden hour ace' };
    state = 'title';
  }
  cam = { heading: plane.heading, pitch: plane.pitch * 0.6 };
}

function angleLerp(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function update(dt) {
  if (input.wasPressed('m')) audio.toggleMute();
  if (state === 'title') {
    if (input.wasPressed('enter') || input.wasPressed(' ')) startFlying();
    plane.heading += dt * 0.05;
    plane.roll = Math.sin(clock * 0.6) * 0.22;
    plane.x += Math.sin(plane.heading) * plane.speed * dt * 0.55;
    plane.z += Math.cos(plane.heading) * plane.speed * dt * 0.55;
    if (Math.hypot(plane.x, plane.z) > 2100) plane.heading += Math.PI * dt * 0.4;
    return;
  }
  if (input.wasPressed('r')) { startFlying(); return; }
  if (state === 'flying' && input.wasPressed('p')) state = 'paused';
  else if (state === 'paused' && input.wasPressed('p')) state = 'flying';
  else if (input.wasPressed('h')) state = state === 'help' ? 'flying' : 'help';
  if (state !== 'flying') return;

  if (input.wasPressed('g')) plane.gearDown = !plane.gearDown;
  if (input.wasPressed('f')) plane.flaps = plane.flaps ? 0 : 1;
  const controls = input.read();
  const wind = { x: -3.2 + Math.sin(clock * 0.23) * 1.6, z: 1.4 };
  stepFlight(plane, controls, dt, wind);
  const event = stepSortie(sortie, plane, dt, clock);
  if (event === 'ring') audio.ringChime(sortie.combo);
  if (event === 'landed') {
    audio.touchdown();
    best = saveBest(sortie);
    state = 'complete';
  }
  if (event === 'crashed') {
    best = saveBest(sortie);
    state = 'complete';
  }
  if (plane.stalled && clock > stallHornAt) {
    audio.stallHorn();
    stallHornAt = clock + 1.1;
  }
  audio.update(plane);
}

function render() {
  cam.heading = angleLerp(cam.heading, plane.heading, 0.16);
  cam.pitch += (plane.pitch * 0.55 - cam.pitch) * 0.12;
  const camera = makeCamera(plane, cam);
  drawSky(ctx, camera, clock);
  drawSea(ctx, camera, clock);
  drawTerrain(ctx, camera);
  drawRunway(ctx, camera, clock);
  drawFeatures(ctx, camera, features, clock);
  drawRings(ctx, camera, sortie, clock);
  drawClouds(ctx, camera, features, clock);
  drawPlaneShadow(ctx, camera, plane);
  drawAircraft(ctx, plane, clock);
  drawMissionCard(ctx, sortie, plane, clock);
  drawScoreCard(ctx, sortie, plane);
  drawCompass(ctx, plane);
  drawInstruments(ctx, plane);
  drawMinimap(ctx, sortie, plane, clock);
  drawThrottle(ctx, plane);
  drawReticle(ctx, camera, sortie, plane, clock);
  drawBanner(ctx, sortie, plane, clock);
  if (state === 'title') drawTitle(ctx, best, clock);
  if (state === 'help') drawHelp(ctx);
  if (state === 'paused') drawPaused(ctx);
  if (state === 'complete') drawComplete(ctx, sortie, plane, best);
}

canvas.addEventListener('pointerdown', () => {
  audio.start();
  if (state === 'title') startFlying();
});

if (shotParam) poseShot(Number(shotParam) || 1);
document.getElementById('boot').remove();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotParam) {
    clock += dt;
    update(dt);
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
