// Lit cockpit HUD: mission card, compass tape, round instruments, minimap,
// throttle quadrant and warnings — drawn over the chase view.
import { VIEW, project } from './render.js';
import { WORLD, terrainHeight } from './terrain.js';
import { RING_COURSE, activeRing, ringDistance, formatClock } from './missions.js';
import { headingDeg, knots, feet, altitudeAgl } from './flight-model.js';

const INK = '#ffe9c9';
const DIM = 'rgba(255,233,201,0.72)';
const GOLD = '#ffd166';
const TEAL = '#6fd3e7';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(22,16,40,0.62)';
  ctx.strokeStyle = 'rgba(255,209,102,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = GOLD;
    ctx.font = '800 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 14, y + 21);
  }
}

function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.fillStyle = DIM;
  ctx.font = '700 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
  ctx.textAlign = 'right';
  ctx.fillStyle = INK;
  ctx.fillText(value, x + w, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, Math.min(1, frac)) * w, 9, 4.5);
  ctx.fill();
}

export function drawMissionCard(ctx, sortie, plane, now) {
  panel(ctx, 22, 20, 330, 118, 'SENJA RING RUNNER · SORTIE');
  const ring = activeRing(sortie);
  ctx.fillStyle = INK;
  ctx.font = '800 21px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    ring ? `Ring ${sortie.ringIndex + 1}/${RING_COURSE.length} — ${ring.label}`
      : 'Land on the lit runway',
    36, 66);
  ctx.font = '600 14.5px "Segoe UI", sans-serif';
  ctx.fillStyle = DIM;
  const dist = ring ? `${Math.round(ringDistance(plane, ring))} m to gate`
    : `${Math.round(Math.hypot(plane.x - WORLD.runway.x, plane.z))} m to field`;
  ctx.fillText(`${dist} · ${formatClock(sortie.elapsed)} · combo ×${sortie.combo}`, 36, 90);
  // Ring pips: threaded gold, next pulsing, rest teal.
  RING_COURSE.forEach((_, i) => {
    const x = 44 + i * 34;
    const y = 116;
    ctx.beginPath();
    ctx.arc(x, y, i === sortie.ringIndex ? 9 + Math.sin(now * 5) * 1.6 : 7.5, 0, Math.PI * 2);
    ctx.fillStyle = i < sortie.ringIndex ? GOLD
      : i === sortie.ringIndex ? '#fff3c9' : 'rgba(111,211,231,0.4)';
    ctx.fill();
    ctx.fillStyle = '#2b1c34';
    ctx.font = '800 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x, y + 3.5);
  });
}

export function drawScoreCard(ctx, sortie, plane) {
  panel(ctx, VIEW.w - 272, 20, 250, 118, 'SCORE · AIRFRAME');
  ctx.fillStyle = INK;
  ctx.font = '800 30px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(sortie.score.toLocaleString('en-US'), VIEW.w - 258, 72);
  ctx.font = '700 12px "Segoe UI", sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`best combo ×${sortie.bestCombo}`, VIEW.w - 150, 72);
  bar(ctx, VIEW.w - 258, 92, 222, plane.fuel / 100,
    plane.fuel < 22 ? '#ff6b5e' : GOLD, 'FUEL', `${Math.round(plane.fuel)}%`);
  bar(ctx, VIEW.w - 258, 122, 222, 1 - plane.damage / 100,
    plane.damage > 55 ? '#ff6b5e' : '#8fe6be', 'HULL', `${100 - Math.round(plane.damage)}%`);
}

export function drawCompass(ctx, plane) {
  const cx = VIEW.w / 2;
  panel(ctx, cx - 210, 18, 420, 52, null);
  const hdg = headingDeg(plane);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - 210, 18, 420, 52, 12);
  ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 5) {
    const deg = ((Math.round(hdg / 5) * 5 + d) % 360 + 360) % 360;
    const x = cx + (d - (hdg % 5)) * 3.4;
    const major = deg % 45 === 0;
    ctx.strokeStyle = major ? GOLD : 'rgba(255,233,201,0.55)';
    ctx.lineWidth = major ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 52);
    ctx.lineTo(x, major ? 38 : 45);
    ctx.stroke();
    if (major) {
      const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
      ctx.fillStyle = deg === 0 ? GOLD : INK;
      ctx.font = '800 15px "Segoe UI", sans-serif';
      ctx.fillText(names[deg], x, 35);
    }
  }
  ctx.restore();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(cx - 8, 18);
  ctx.lineTo(cx + 8, 18);
  ctx.lineTo(cx, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${String(Math.round(hdg)).padStart(3, '0')}°`, cx, 66);
}

function dial(ctx, cx, cy, r, label, value, frac, unit) {
  ctx.fillStyle = 'rgba(16,12,32,0.78)';
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i > 8 ? '#ff8c7a' : 'rgba(255,233,201,0.7)';
    ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
    ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 13), cy + Math.sin(na) * (r - 13));
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '800 17px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(value, cx, cy + r * 0.52);
  ctx.fillStyle = DIM;
  ctx.font = '700 10px "Segoe UI", sans-serif';
  ctx.fillText(`${label} ${unit}`, cx, cy + r * 0.52 + 14);
}

export function drawInstruments(ctx, plane) {
  panel(ctx, 22, VIEW.h - 168, 368, 146, 'INSTRUMENTS · LIT');
  dial(ctx, 92, VIEW.h - 92, 54, 'SPEED', String(Math.round(knots(plane))),
    knots(plane) / 290, 'KT');
  // Attitude ball in the middle: sky, ground, fixed wings.
  const ax = 206;
  const ay = VIEW.h - 92;
  const ar = 54;
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(ax, ay);
  ctx.rotate(-plane.roll);
  const pitchPx = plane.pitch * 74;
  ctx.fillStyle = '#4a6fa5';
  ctx.fillRect(-ar, -ar + pitchPx, ar * 2, ar);
  ctx.fillStyle = '#8a5a44';
  ctx.fillRect(-ar, pitchPx, ar * 2, ar);
  ctx.strokeStyle = '#ffe9c9';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-ar, pitchPx);
  ctx.lineTo(ar, pitchPx);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ax - 34, ay);
  ctx.lineTo(ax - 10, ay);
  ctx.moveTo(ax + 10, ay);
  ctx.lineTo(ax + 34, ay);
  ctx.stroke();
  ctx.fillStyle = DIM;
  ctx.font = '700 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', ax, ay + ar * 0.52 + 14);
  dial(ctx, 320, VIEW.h - 92, 54, 'ALTITUDE',
    String(Math.round(feet(plane.y))), feet(plane.y) / 5400, 'FT');
  ctx.fillStyle = INK;
  ctx.font = '700 12.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    `AGL ${Math.round(feet(altitudeAgl(plane)))} ft · VS ${Math.round(plane.verticalSpeed * 197)} fpm · ${plane.gLoad.toFixed(1)}g`,
    36, VIEW.h - 30);
}

export function drawMinimap(ctx, sortie, plane, now) {
  const x = VIEW.w - 238;
  const y = VIEW.h - 258;
  const w = 216;
  const h = 216;
  panel(ctx, x - 12, y - 34, w + 24, h + 48, 'ISLAND CHART · N ↑');
  const map = (wx, wz) => [
    x + ((wx + 3000) / 6000) * w,
    y + h - ((wz + 3000) / 6000) * h,
  ];
  // Island silhouette from the same heightfield the world flies over.
  for (let gx = 0; gx < 36; gx++) {
    for (let gz = 0; gz < 36; gz++) {
      const wx = -3000 + (gx / 36) * 6000;
      const wz = -3000 + (gz / 36) * 6000;
      const th = terrainHeight(wx, wz);
      if (th <= 0) continue;
      const [px, py] = map(wx, wz);
      ctx.fillStyle = th > 380 ? '#a87a72' : th > 150 ? '#3f7d55' : '#69a05e';
      ctx.fillRect(px, py - h / 36, w / 36 + 1, h / 36 + 1);
    }
  }
  // Runway, town and the ring course as a dotted route.
  const [rx, ry1] = map(WORLD.runway.x, WORLD.runway.zFrom);
  const [, ry2] = map(WORLD.runway.x, WORLD.runway.zTo);
  ctx.strokeStyle = '#ffe9b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(rx, ry1);
  ctx.lineTo(rx, ry2);
  ctx.stroke();
  const [tx, ty] = map(WORLD.town.x, WORLD.town.z);
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(tx, ty, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  RING_COURSE.forEach((ring, i) => {
    const [px, py] = map(ring.x, ring.z);
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  RING_COURSE.forEach((ring, i) => {
    const [px, py] = map(ring.x, ring.z);
    ctx.beginPath();
    ctx.arc(px, py, i === sortie.ringIndex ? 6 + Math.sin(now * 5) * 1.4 : 4.4, 0, Math.PI * 2);
    ctx.fillStyle = i < sortie.ringIndex ? GOLD
      : i === sortie.ringIndex ? '#ffffff' : TEAL;
    ctx.fill();
  });
  // Own ship: a little arrow that turns with the nose.
  const [px, py] = map(plane.x, plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c8434b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(6.4, 7);
  ctx.lineTo(0, 3.4);
  ctx.lineTo(-6.4, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawThrottle(ctx, plane) {
  const x = VIEW.w / 2 - 150;
  const y = VIEW.h - 64;
  panel(ctx, x - 14, y - 34, 328, 82, null);
  bar(ctx, x, y, 300, plane.throttle, GOLD, 'THROTTLE',
    `${Math.round(plane.throttle * 100)}%`);
  ctx.font = '700 12px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = plane.gearDown ? '#8fe6be' : DIM;
  ctx.fillText(plane.gearDown ? '● GEAR DOWN' : '○ GEAR UP', x, y + 32);
  ctx.fillStyle = plane.flaps ? '#8fe6be' : DIM;
  ctx.fillText(plane.flaps ? '● FLAPS' : '○ FLAPS', x + 112, y + 32);
  ctx.fillStyle = plane.stalled ? '#ff6b5e' : DIM;
  ctx.fillText(plane.stalled ? '▲ STALL' : '○ WING FLYING', x + 196, y + 32);
}

export function drawReticle(ctx, cam, sortie, plane, now) {
  const cx = VIEW.w / 2;
  const cy = VIEW.h / 2 - 26;
  ctx.strokeStyle = 'rgba(255,240,210,0.9)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 22, cy);
  ctx.moveTo(cx + 22, cy); ctx.lineTo(cx + 34, cy);
  ctx.moveTo(cx, cy - 34); ctx.lineTo(cx, cy - 22);
  ctx.moveTo(cx, cy + 22); ctx.lineTo(cx, cy + 34);
  ctx.stroke();
  // Velocity vector: where the nose is actually taking you.
  const vx = cx + Math.sin(plane.roll) * 26;
  const vy = cy - plane.pitch * 90;
  ctx.strokeStyle = TEAL;
  ctx.beginPath();
  ctx.arc(vx, vy, 8, 0, Math.PI * 2);
  ctx.moveTo(vx - 15, vy); ctx.lineTo(vx - 8, vy);
  ctx.moveTo(vx + 8, vy); ctx.lineTo(vx + 15, vy);
  ctx.stroke();
  // Edge arrow pointing at the active ring when it is off-screen.
  const ring = activeRing(sortie);
  if (!ring) return;
  const p = project(cam, ring.x, ring.y, ring.z);
  const onScreen = p && p.x > 70 && p.x < VIEW.w - 70 && p.y > 90 && p.y < VIEW.h - 90;
  if (onScreen) return;
  const bearing = Math.atan2(ring.x - plane.x, ring.z - plane.z);
  let rel = bearing - plane.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const ax = cx + Math.sin(rel) * 300;
  const ay = cy - Math.cos(rel) * 196;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(rel);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(0, -20 - Math.sin(now * 5) * 3);
  ctx.lineTo(13, 12);
  ctx.lineTo(0, 5);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(ringDistance(plane, ring))} m`, ax, ay + 34);
}

export function drawBanner(ctx, sortie, plane, now) {
  const warnings = [];
  if (plane.stalled) warnings.push('STALL — nose down, add power');
  if (plane.fuel < 22 && plane.fuel > 0) warnings.push('LOW FUEL — head for the runway');
  if (plane.fuel <= 0) warnings.push('ENGINE OUT — glide her home');
  if (altitudeAgl(plane) < 60 && plane.verticalSpeed < -9) {
    warnings.push('SINK RATE — flare!');
  }
  if (!activeRing(sortie) && !plane.gearDown && altitudeAgl(plane) < 260) {
    warnings.push('GEAR UP — press G before landing');
  }
  warnings.slice(0, 2).forEach((text, i) => {
    const y = 104 + i * 40;
    ctx.fillStyle = 'rgba(120,26,32,0.82)';
    ctx.strokeStyle = '#ff8c7a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(VIEW.w / 2 - 230, y, 460, 34, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe4dc';
    ctx.font = '800 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚠ ${text}`, VIEW.w / 2, y + 22.5);
  });
  if (sortie.message && now < sortie.messageUntil) {
    ctx.fillStyle = 'rgba(22,16,40,0.66)';
    ctx.beginPath();
    ctx.roundRect(VIEW.w / 2 - 300, VIEW.h - 158, 600, 40, 11);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = '700 17.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sortie.message, VIEW.w / 2, VIEW.h - 132);
  }
}
