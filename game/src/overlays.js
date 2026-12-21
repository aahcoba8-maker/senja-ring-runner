// Title, help, pause and sortie-complete cards over the live scene.
import { VIEW } from './render.js';
import { RING_COURSE, formatClock } from './missions.js';

function card(ctx, w, h) {
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  ctx.fillStyle = 'rgba(20,14,38,0.78)';
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.stroke();
  return { x, y };
}

export function drawTitle(ctx, best, now) {
  const { x, y } = card(ctx, 720, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 15px "Segoe UI", sans-serif';
  ctx.fillText('GOLDEN HOUR OVER THE ISLAND', VIEW.w / 2, y + 52);
  ctx.fillStyle = '#fff3d9';
  ctx.font = '900 62px "Segoe UI", sans-serif';
  ctx.fillText('SENJA RING RUNNER', VIEW.w / 2, y + 118);
  ctx.font = '600 19px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,233,201,0.88)';
  ctx.fillText(
    `Thread ${RING_COURSE.length} rings — harbour, river, town, windmills,`,
    VIEW.w / 2, y + 162);
  ctx.fillText(
    'lighthouse — then land on the lit runway before the fuel runs dry.',
    VIEW.w / 2, y + 190);
  const rows = [
    ['Mouse / A·D / ←·→', 'bank & turn'],
    ['Mouse / W·S / ↑·↓', 'climb & dive (pull back to climb)'],
    ['Space · Shift  (or E · Q)', 'throttle up · down'],
    ['G gear · F flaps · Z/C rudder', 'landing kit'],
    ['P pause · H help · M mute · R restart', 'sortie control'],
  ];
  ctx.font = '700 16.5px "Segoe UI", sans-serif';
  rows.forEach(([keys, what], i) => {
    const ry = y + 238 + i * 31;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(keys, VIEW.w / 2 - 18, ry);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText(what, VIEW.w / 2 + 18, ry);
  });
  ctx.textAlign = 'center';
  if (Math.sin(now * 3.4) > -0.25) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 23px "Segoe UI", sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO FLY', VIEW.w / 2, y + 404);
  }
  if (best) {
    ctx.fillStyle = 'rgba(255,233,201,0.75)';
    ctx.font = '700 14px "Segoe UI", sans-serif';
    ctx.fillText(
      `Best sortie: ${best.score.toLocaleString('en-US')} · ${best.rings} rings · ${best.grade}`,
      VIEW.w / 2, y + 428 - 14);
  }
  void x;
}

export function drawHelp(ctx) {
  const { y } = card(ctx, 640, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 34px "Segoe UI", sans-serif';
  ctx.fillText('PILOT NOTES', VIEW.w / 2, y + 58);
  const notes = [
    'Bank to turn — a steep bank at low speed will stall the wing.',
    'Climbing bleeds speed; diving buys it back. Mind the throttle.',
    'Gold ring is next. The edge arrow and island chart point to it.',
    'Fuel burns faster at full throttle. A gentle hand scores more.',
    'Land slow, flat and aligned, gear down, on the lit strip.',
    'Flaps (F) help the approach; PAPI lights: two red, two white.',
  ];
  ctx.font = '600 17.5px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffe9c9';
  notes.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, y + 112 + i * 36));
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px "Segoe UI", sans-serif';
  ctx.fillText('H or P — back to the sky', VIEW.w / 2, y + 348);
}

export function drawPaused(ctx) {
  card(ctx, 420, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d9';
  ctx.font = '900 44px "Segoe UI", sans-serif';
  ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2 - 8);
  ctx.font = '700 17px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,233,201,0.85)';
  ctx.fillText('P resume · H pilot notes · R restart sortie', VIEW.w / 2, VIEW.h / 2 + 36);
}

export function drawComplete(ctx, sortie, plane, best) {
  const { y } = card(ctx, 620, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 15px "Segoe UI", sans-serif';
  ctx.fillText(plane.crashed ? 'SORTIE LOST' : 'SORTIE COMPLETE', VIEW.w / 2, y + 52);
  ctx.fillStyle = '#fff3d9';
  ctx.font = '900 48px "Segoe UI", sans-serif';
  ctx.fillText(sortie.grade.toUpperCase(), VIEW.w / 2, y + 108);
  ctx.font = '600 19px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,233,201,0.9)';
  ctx.fillText(sortie.message, VIEW.w / 2, y + 146);
  const lines = [
    [`Rings threaded`, `${sortie.ringsHit} / ${RING_COURSE.length}`],
    [`Best combo`, `×${sortie.bestCombo}`],
    [`Time aloft`, formatClock(sortie.elapsed)],
    [`Fuel remaining`, `${Math.round(plane.fuel)}%`],
    [`Hull`, `${100 - Math.round(plane.damage)}%`],
  ];
  ctx.font = '700 17.5px "Segoe UI", sans-serif';
  lines.forEach(([label, value], i) => {
    const ry = y + 192 + i * 31;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,233,201,0.75)';
    ctx.fillText(label, VIEW.w / 2 - 16, ry);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(value, VIEW.w / 2 + 16, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 36px "Segoe UI", sans-serif';
  ctx.fillText(`SCORE ${sortie.score.toLocaleString('en-US')}`, VIEW.w / 2, y + 356);
  if (best) {
    ctx.fillStyle = 'rgba(255,233,201,0.75)';
    ctx.font = '700 14px "Segoe UI", sans-serif';
    ctx.fillText(`Best: ${best.score.toLocaleString('en-US')} · R to fly again`, VIEW.w / 2, y + 384);
  }
}
