// Chase-view renderer: sunset sky, island heightfield mesh, river, runway,
// town, rings and the aircraft — all painted on one 2D canvas, no assets.
import { terrainHeight, riverCenterX, WORLD } from './terrain.js';
import { RING_COURSE } from './missions.js';

export const VIEW = { w: 1280, h: 720, focal: 880 };

export function makeCamera(plane, cam) {
  const back = 118;
  const f = {
    x: Math.sin(cam.heading) * Math.cos(cam.pitch),
    y: Math.sin(cam.pitch),
    z: Math.cos(cam.heading) * Math.cos(cam.pitch),
  };
  const pos = {
    x: plane.x - f.x * back,
    y: plane.y - f.y * back + 30,
    z: plane.z - f.z * back,
  };
  const right = norm({ x: f.z, y: 0, z: -f.x });
  const up = cross(f, right);
  return { pos, f, right, up, roll: plane.roll * 0.32 };
}

function norm(v) {
  const m = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / m, y: v.y / m, z: v.z / m };
}
function cross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

// World point -> screen point, or null when behind the camera.
export function project(cam, x, y, z) {
  const d = { x: x - cam.pos.x, y: y - cam.pos.y, z: z - cam.pos.z };
  const depth = dot(d, cam.f);
  if (depth < 8) return null;
  let sx = (dot(d, cam.right) / depth) * VIEW.focal;
  let sy = -(dot(d, cam.up) / depth) * VIEW.focal;
  const cos = Math.cos(cam.roll);
  const sin = Math.sin(cam.roll);
  const rx = sx * cos - sy * sin;
  const ry = sx * sin + sy * cos;
  return { x: VIEW.w / 2 + rx, y: VIEW.h / 2 + ry, depth, scale: VIEW.focal / depth };
}

function mix(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const HAZE = [244, 164, 116];

function groundColor(x, z, h, slope) {
  let c;
  if (h <= 2) c = [238, 183, 128];                    // wet sand
  else if (h < 46) c = mix([122, 168, 92], [86, 140, 78], h / 46);
  else if (h < 260) c = mix([86, 140, 78], [47, 107, 70], (h - 46) / 214);
  else if (h < 470) c = mix([47, 107, 70], [138, 106, 114], (h - 260) / 210);
  else c = mix([138, 106, 114], [224, 196, 184], Math.min(1, (h - 470) / 220));
  const riverDist = Math.abs(x - riverCenterX(z));
  if (riverDist < 58 && z > -2100 && z < 1500 && h < 120) {
    c = mix([87, 183, 201], [255, 190, 130], 0.34);  // sunset on the river
  }
  const shade = 0.82 + Math.max(-0.3, Math.min(0.34, slope)) ;
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

export function drawSky(ctx, cam, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#2b2350');
  g.addColorStop(0.34, '#6b3a6e');
  g.addColorStop(0.55, '#c85a63');
  g.addColorStop(0.72, '#f49a5c');
  g.addColorStop(1, '#ffd29a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Sun low in the west, with a halo the whole scene is lit by.
  const sun = project(cam, cam.pos.x - 4300, 610, cam.pos.z + 7200);
  if (sun) {
    const halo = ctx.createRadialGradient(sun.x, sun.y, 10, sun.x, sun.y, 460);
    halo.addColorStop(0, 'rgba(255,236,190,0.95)');
    halo.addColorStop(0.18, 'rgba(255,190,120,0.55)');
    halo.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sun.x - 460, sun.y - 460, 920, 920);
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 44, 0, Math.PI * 2);
    ctx.fill();
  }
  // Early stars up top, birds crossing the glow.
  ctx.fillStyle = 'rgba(255,244,220,0.75)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173.3) % VIEW.w;
    const y = (i * 97.7) % 210;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(40,24,52,0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) {
    const bx = ((time * 26 + i * 190) % (VIEW.w + 240)) - 120;
    const by = 150 + Math.sin(time * 0.9 + i * 1.7) * 26 + i * 13;
    const flap = Math.sin(time * 7 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx, by - 5, bx + 1, by);
    ctx.quadraticCurveTo(bx + 8, by - 5, bx + 15, by + flap);
    ctx.stroke();
  }
}

export function drawSea(ctx, cam, time) {
  // One vast sea quad to the horizon, then a glitter path under the sun.
  const corners = [
    [-14000, -14000], [14000, -14000], [14000, 14000], [-14000, 14000],
  ].map(([dx, dz]) => project(cam, cam.pos.x + dx, -6, cam.pos.z + dz));
  if (corners.some((p) => !p)) {
    ctx.fillStyle = '#33507e';
    ctx.fillRect(0, VIEW.h * 0.52, VIEW.w, VIEW.h * 0.48);
  } else {
    const g = ctx.createLinearGradient(0, VIEW.h * 0.4, 0, VIEW.h);
    g.addColorStop(0, '#7d6a9a');
    g.addColorStop(0.35, '#3d5a8c');
    g.addColorStop(1, '#24365e');
    ctx.fillStyle = g;
    ctx.beginPath();
    corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,196,130,0.5)';
  for (let i = 0; i < 90; i++) {
    const t = i / 90;
    const wx = cam.pos.x - 2600 - t * 5200 + Math.sin(i * 12.9 + time * 1.6) * 190;
    const wz = cam.pos.z + 900 + Math.cos(i * 7.3) * 700 * (0.3 + t);
    const p = project(cam, wx, -4, wz);
    if (!p) continue;
    const w = 26 + t * 130;
    ctx.globalAlpha = 0.12 + 0.4 * Math.abs(Math.sin(time * 2 + i * 1.9));
    ctx.fillRect(p.x - w / 2, p.y, w, Math.max(1.4, p.scale * 2.2));
  }
  ctx.globalAlpha = 1;
}

export function drawTerrain(ctx, cam) {
  const step = 138;
  const extent = 1980;
  const ox = Math.round(cam.pos.x / step) * step;
  const oz = Math.round(cam.pos.z / step) * step;
  const quads = [];
  for (let gx = -extent; gx < extent; gx += step) {
    for (let gz = -extent; gz < extent; gz += step) {
      const x = ox + gx;
      const z = oz + gz;
      const h00 = terrainHeight(x, z);
      const h10 = terrainHeight(x + step, z);
      const h11 = terrainHeight(x + step, z + step);
      const h01 = terrainHeight(x, z + step);
      const hAvg = (h00 + h10 + h11 + h01) / 4;
      if (hAvg < -24) continue;
      const cx = x + step / 2;
      const cz = z + step / 2;
      const dist = Math.hypot(cx - cam.pos.x, cz - cam.pos.z);
      if (dist > 3400) continue;
      quads.push({ x, z, h00, h10, h11, h01, hAvg, dist });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  for (const q of quads) {
    const pts = [
      project(cam, q.x, q.h00, q.z),
      project(cam, q.x + step, q.h10, q.z),
      project(cam, q.x + step, q.h11, q.z + step),
      project(cam, q.x, q.h01, q.z + step),
    ];
    if (pts.some((p) => !p)) continue;
    const slope = ((q.h01 + q.h11) - (q.h00 + q.h10)) / (2 * step);
    let c = groundColor(q.x + step / 2, q.z + step / 2, q.hAvg, slope);
    const fog = Math.min(0.78, Math.max(0, (q.dist - 900) / 3000));
    c = mix(c, HAZE, fog);
    ctx.fillStyle = rgb(c);
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  }
}

function poly(ctx, cam, points, fill) {
  const pts = points.map(([x, y, z]) => project(cam, x, y, z));
  if (pts.some((p) => !p)) return null;
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  return pts;
}

export function drawRunway(ctx, cam, time) {
  const r = WORLD.runway;
  const y = 43.5;
  const hw = r.width / 2;
  poly(ctx, cam, [
    [r.x - hw - 26, y - 1, r.zFrom - 90], [r.x + hw + 26, y - 1, r.zFrom - 90],
    [r.x + hw + 26, y - 1, r.zTo + 90], [r.x - hw - 26, y - 1, r.zTo + 90],
  ], '#6d7a52');
  poly(ctx, cam, [
    [r.x - hw, y, r.zFrom], [r.x + hw, y, r.zFrom],
    [r.x + hw, y, r.zTo], [r.x - hw, y, r.zTo],
  ], '#33363f');
  // Threshold bars, centreline dashes and the touchdown zone.
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    poly(ctx, cam, [
      [r.x + i * 11 - 3, y + 0.4, r.zFrom + 18], [r.x + i * 11 + 3, y + 0.4, r.zFrom + 18],
      [r.x + i * 11 + 3, y + 0.4, r.zFrom + 74], [r.x + i * 11 - 3, y + 0.4, r.zFrom + 74],
    ], '#f4ead2');
  }
  for (let z = r.zFrom + 130; z < r.zTo - 60; z += 120) {
    poly(ctx, cam, [
      [r.x - 2.4, y + 0.4, z], [r.x + 2.4, y + 0.4, z],
      [r.x + 2.4, y + 0.4, z + 56], [r.x - 2.4, y + 0.4, z + 56],
    ], '#ffe9b8');
  }
  // Edge lights breathing in sequence, PAPI boxes beside the touchdown.
  for (let z = r.zFrom; z <= r.zTo; z += 92) {
    for (const side of [-1, 1]) {
      const p = project(cam, r.x + side * (hw + 9), y + 3, z);
      if (!p) continue;
      const glow = 0.55 + 0.45 * Math.sin(time * 3 - z * 0.012);
      ctx.fillStyle = `rgba(255,214,130,${glow})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 3.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 0; i < 4; i++) {
    const p = project(cam, r.x - hw - 34 - i * 13, y + 5, r.zFrom + 210);
    if (!p) continue;
    ctx.fillStyle = i < 2 ? '#ff5a4e' : '#ffffff';
    const s = Math.max(2, p.scale * 7);
    ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s * 0.7);
  }
  // Hangar + windsock so the field reads as a place, not a strip.
  poly(ctx, cam, [
    [r.x + 150, y, -240], [r.x + 300, y, -240], [r.x + 300, y, -90], [r.x + 150, y, -90],
  ], '#7a5a48');
  poly(ctx, cam, [
    [r.x + 150, y + 44, -240], [r.x + 300, y + 44, -240],
    [r.x + 300, y + 44, -90], [r.x + 150, y + 44, -90],
  ], '#a34a3c');
  const sockBase = project(cam, r.x - 130, y, 60);
  const sockTop = project(cam, r.x - 130, y + 42, 60);
  if (sockBase && sockTop) {
    ctx.strokeStyle = '#e8ddc8';
    ctx.lineWidth = Math.max(1.4, sockTop.scale * 2);
    ctx.beginPath();
    ctx.moveTo(sockBase.x, sockBase.y);
    ctx.lineTo(sockTop.x, sockTop.y);
    ctx.stroke();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.moveTo(sockTop.x, sockTop.y);
    ctx.lineTo(sockTop.x + sockTop.scale * 34, sockTop.y + Math.sin(time * 4) * 3);
    ctx.lineTo(sockTop.x, sockTop.y + sockTop.scale * 9);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawFeatures(ctx, cam, features, time) {
  const items = [];
  for (const t of features.trees) items.push({ d: dist2(cam, t.x, t.z), kind: 'tree', o: t });
  for (const h of features.houses) items.push({ d: dist2(cam, h.x, h.z), kind: 'house', o: h });
  for (const m of features.windmills) items.push({ d: dist2(cam, m.x, m.z), kind: 'mill', o: m });
  for (const b of features.boats) items.push({ d: dist2(cam, b.x, b.z), kind: 'boat', o: b });
  items.sort((a, b) => b.d - a.d);
  for (const item of items) {
    if (item.d > 2600) continue;
    if (item.kind === 'tree') drawTree(ctx, cam, item.o);
    else if (item.kind === 'house') drawHouse(ctx, cam, item.o, time);
    else if (item.kind === 'mill') drawWindmill(ctx, cam, item.o, time);
    else drawBoat(ctx, cam, item.o, time);
  }
  drawLighthouse(ctx, cam, time);
}

function dist2(cam, x, z) { return Math.hypot(x - cam.pos.x, z - cam.pos.z); }

function drawTree(ctx, cam, t) {
  const base = project(cam, t.x, t.h, t.z);
  if (!base || base.scale < 0.06 || base.depth < 150) return;
  const s = Math.min(44, base.scale * 17 * t.s);
  ctx.fillStyle = t.tone > 0.5 ? '#24513a' : '#2e6547';
  ctx.beginPath();
  ctx.moveTo(base.x, base.y - s * 1.7);
  ctx.lineTo(base.x - s * 0.62, base.y);
  ctx.lineTo(base.x + s * 0.62, base.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,170,110,0.35)';
  ctx.beginPath();
  ctx.moveTo(base.x, base.y - s * 1.7);
  ctx.lineTo(base.x - s * 0.62, base.y);
  ctx.lineTo(base.x - s * 0.1, base.y);
  ctx.closePath();
  ctx.fill();
}

function drawHouse(ctx, cam, h, time) {
  const base = project(cam, h.x, h.h, h.z);
  if (!base || base.scale < 0.05) return;
  const w = base.scale * h.w;
  const tall = base.scale * h.tall;
  ctx.fillStyle = h.roof > 0.5 ? '#e6d3b8' : '#d9bfa4';
  ctx.fillRect(base.x - w / 2, base.y - tall, w, tall);
  ctx.fillStyle = h.roof > 0.66 ? '#a34a3c' : h.roof > 0.33 ? '#7a4a5e' : '#5e5a7a';
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.62, base.y - tall);
  ctx.lineTo(base.x, base.y - tall - w * 0.42);
  ctx.lineTo(base.x + w * 0.62, base.y - tall);
  ctx.closePath();
  ctx.fill();
  // Windows lit for the evening — the town is awake.
  ctx.fillStyle = `rgba(255,206,120,${0.55 + h.lit * 0.45})`;
  const cols = Math.max(1, Math.floor(w / 9));
  const rows = Math.max(1, Math.floor(tall / 11));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if ((i * 7 + j * 13 + Math.floor(h.x)) % 3 === 0) continue;
      ctx.fillRect(
        base.x - w / 2 + 3 + i * 9, base.y - tall + 4 + j * 11, 4.4, 5.6);
    }
  }
  void time;
}

function drawWindmill(ctx, cam, m, time) {
  const base = project(cam, m.x, m.h, m.z);
  const top = project(cam, m.x, m.h + 118, m.z);
  if (!base || !top) return;
  ctx.strokeStyle = '#e9e2d2';
  ctx.lineWidth = Math.max(1.6, top.scale * 5);
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(top.x, top.y);
  ctx.stroke();
  const blade = top.scale * 62;
  ctx.lineWidth = Math.max(1.4, top.scale * 3.4);
  for (let i = 0; i < 3; i++) {
    const a = time * 1.5 + m.phase + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(top.x + Math.cos(a) * blade, top.y + Math.sin(a) * blade);
    ctx.stroke();
  }
  ctx.fillStyle = '#c85a63';
  ctx.beginPath();
  ctx.arc(top.x, top.y, Math.max(2, top.scale * 6), 0, Math.PI * 2);
  ctx.fill();
}

function drawBoat(ctx, cam, b, time) {
  const bob = Math.sin(time * 0.9 + b.drift) * 2;
  const p = project(cam, b.x, bob, b.z);
  if (!p || p.scale < 0.04) return;
  const s = p.scale * 60;
  ctx.fillStyle = '#4a3a52';
  ctx.beginPath();
  ctx.moveTo(p.x - s * 0.7, p.y);
  ctx.lineTo(p.x + s * 0.7, p.y);
  ctx.lineTo(p.x + s * 0.42, p.y + s * 0.22);
  ctx.lineTo(p.x - s * 0.42, p.y + s * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9c9';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - s * 1.15);
  ctx.lineTo(p.x, p.y - s * 0.06);
  ctx.lineTo(p.x + s * 0.52, p.y - s * 0.06);
  ctx.closePath();
  ctx.fill();
}

function drawLighthouse(ctx, cam, time) {
  const l = WORLD.lighthouse;
  const ground = terrainHeight(l.x, l.z);
  const base = project(cam, l.x, ground, l.z);
  const top = project(cam, l.x, ground + 150, l.z);
  if (!base || !top) return;
  const w = Math.max(3, base.scale * 26);
  for (let i = 0; i < 5; i++) {
    const y0 = base.y + (top.y - base.y) * (i / 5);
    const y1 = base.y + (top.y - base.y) * ((i + 1) / 5);
    ctx.fillStyle = i % 2 ? '#f2e6d2' : '#c8434b';
    ctx.fillRect(base.x - w / 2 + i * 0.4, y1, w - i * 0.8, y0 - y1);
  }
  // Rotating beam sweeping the dusk.
  const a = time * 0.55;
  const beamLen = top.scale * 900;
  const grad = ctx.createLinearGradient(top.x, top.y, top.x + Math.cos(a) * beamLen, top.y + Math.sin(a) * beamLen * 0.24);
  grad.addColorStop(0, 'rgba(255,240,190,0.5)');
  grad.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(top.x + Math.cos(a) * beamLen, top.y + Math.sin(a) * beamLen * 0.24 - beamLen * 0.05);
  ctx.lineTo(top.x + Math.cos(a) * beamLen, top.y + Math.sin(a) * beamLen * 0.24 + beamLen * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3c9';
  ctx.beginPath();
  ctx.arc(top.x, top.y, Math.max(2.4, top.scale * 9), 0, Math.PI * 2);
  ctx.fill();
}

export function drawClouds(ctx, cam, features, time) {
  const sorted = [...features.clouds]
    .sort((a, b) => dist2(cam, b.x, b.z) - dist2(cam, a.x, a.z));
  for (const c of sorted) {
    const drift = (time * 7) % 400;
    const p = project(cam, c.x + drift, c.y, c.z);
    if (!p) continue;
    const w = p.scale * c.s;
    if (w < 26) continue;
    const h = w * 0.2;
    ctx.fillStyle = c.tone > 0.5 ? 'rgba(255,183,150,0.5)' : 'rgba(214,150,170,0.46)';
    for (const [ox, oy, s] of [[0, 0, 1], [-0.34, 0.16, 0.66], [0.36, 0.14, 0.72], [0.05, -0.22, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * w, p.y + oy * h, w * 0.5 * s, h * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,226,190,0.4)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - h * 0.3, w * 0.34, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawRings(ctx, cam, sortie, time) {
  RING_COURSE.forEach((ring, i) => {
    const prev = RING_COURSE[i - 1] ?? { x: WORLD.runway.x, y: 330, z: -1650 };
    const dir = norm({ x: ring.x - prev.x, y: ring.y - prev.y, z: ring.z - prev.z });
    const side = norm(cross(dir, { x: 0, y: 1, z: 0 }));
    const upv = cross(side, dir);
    const active = i === sortie.ringIndex;
    const done = i < sortie.ringIndex;
    const pulse = active ? 1 + Math.sin(time * 4.4) * 0.045 : 1;
    const pts = [];
    for (let s = 0; s <= 36; s++) {
      const a = (s / 36) * Math.PI * 2;
      const px = ring.x + (side.x * Math.cos(a) + upv.x * Math.sin(a)) * ring.r * pulse;
      const py = ring.y + (side.y * Math.cos(a) + upv.y * Math.sin(a)) * ring.r * pulse;
      const pz = ring.z + (side.z * Math.cos(a) + upv.z * Math.sin(a)) * ring.r * pulse;
      pts.push(project(cam, px, py, pz));
    }
    if (pts.some((p) => !p)) return;
    const centre = project(cam, ring.x, ring.y, ring.z);
    if (done && centre && centre.depth < 320) return;
    if (active && centre) {
      // Light pillar so the next gate is findable from anywhere.
      const foot = project(cam, ring.x, terrainHeight(ring.x, ring.z), ring.z);
      if (foot) {
        const g = ctx.createLinearGradient(0, centre.y, 0, foot.y);
        g.addColorStop(0, 'rgba(255,205,92,0.4)');
        g.addColorStop(1, 'rgba(255,205,92,0)');
        ctx.fillStyle = g;
        const w = Math.max(3, centre.scale * 16);
        ctx.fillRect(centre.x - w / 2, centre.y, w, foot.y - centre.y);
      }
    }
    ctx.lineJoin = 'round';
    const trace = () => {
      ctx.beginPath();
      pts.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    };
    ctx.strokeStyle = active ? 'rgba(255,190,70,0.35)'
      : done ? 'rgba(140,230,190,0.25)' : 'rgba(90,200,220,0.3)';
    ctx.lineWidth = active ? 15 : 9;
    trace();
    ctx.strokeStyle = active ? '#ffd166' : done ? '#8fe6be' : '#6fd3e7';
    ctx.lineWidth = active ? 6 : 3.6;
    trace();
    if (centre && centre.depth < 1500
      && centre.x > 90 && centre.x < VIEW.w - 90 && centre.y > 80) {
      ctx.font = `700 ${Math.max(12, Math.min(21, centre.scale * 30))}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#ffe9b8' : 'rgba(220,240,250,0.85)';
      ctx.fillText(
        `${i + 1} · ${ring.label}`,
        centre.x, centre.y - ring.r * centre.scale - 14);
    }
  });
}

export function drawPlaneShadow(ctx, cam, plane) {
  const ground = terrainHeight(plane.x, plane.z);
  const p = project(cam, plane.x + 26, Math.max(ground, 0) + 2, plane.z);
  if (!p) return;
  const agl = Math.max(0, plane.y - ground);
  const alpha = Math.max(0.06, 0.42 - agl / 1400);
  const w = p.scale * 190;
  ctx.fillStyle = `rgba(24,16,40,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, w, w * 0.22, -plane.roll * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

// The aircraft, seen from behind-above: built, lit, and banking with you.
export function drawAircraft(ctx, plane, time) {
  const cx = VIEW.w / 2;
  const cy = VIEW.h * 0.66 + plane.pitch * 46;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.82);
  const wing = 196;
  // Tailplane + fin first, fuselage over them.
  ctx.fillStyle = '#8c3b4a';
  ctx.beginPath();
  ctx.moveTo(-64, 34); ctx.lineTo(64, 34); ctx.lineTo(48, 52); ctx.lineTo(-48, 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c8434b';
  ctx.beginPath();
  ctx.moveTo(-7, 46); ctx.lineTo(0, -6); ctx.lineTo(9, 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('S1', 1, 34);
  // Main wing with sunset on the leading edge and aileron lines.
  const wingGrad = ctx.createLinearGradient(-wing, 0, wing, 0);
  wingGrad.addColorStop(0, '#7a3040');
  wingGrad.addColorStop(0.5, '#e8d9c0');
  wingGrad.addColorStop(1, '#7a3040');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-wing, 6);
  ctx.quadraticCurveTo(-wing * 0.4, -20, -30, -14);
  ctx.lineTo(30, -14);
  ctx.quadraticCurveTo(wing * 0.4, -20, wing, 6);
  ctx.quadraticCurveTo(wing * 0.55, 22, 34, 20);
  ctx.lineTo(-34, 20);
  ctx.quadraticCurveTo(-wing * 0.55, 22, -wing, 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,50,0.55)';
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * wing * 0.52, -6);
    ctx.lineTo(side * wing * 0.52, 16);
    ctx.moveTo(side * wing * 0.8, -2);
    ctx.lineTo(side * wing * 0.8, 13);
    ctx.stroke();
  }
  ctx.fillStyle = '#8c3b4a';
  ctx.font = '800 15px "Segoe UI", sans-serif';
  ctx.fillText('SENJA-1', -wing * 0.66, 9);
  ctx.fillText('RING RUNNER', wing * 0.66, 9);
  // Fuselage, spine stripe and the glass canopy catching the sun.
  const body = ctx.createLinearGradient(0, -64, 0, 58);
  body.addColorStop(0, '#f2e3c8');
  body.addColorStop(0.55, '#d9bfa4');
  body.addColorStop(1, '#9a6a5e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -72);
  ctx.quadraticCurveTo(30, -44, 27, 4);
  ctx.quadraticCurveTo(24, 44, 9, 58);
  ctx.lineTo(-9, 58);
  ctx.quadraticCurveTo(-24, 44, -27, 4);
  ctx.quadraticCurveTo(-30, -44, 0, -72);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c8434b';
  ctx.fillRect(-4.5, -70, 9, 124);
  const glass = ctx.createLinearGradient(-18, -52, 18, -6);
  glass.addColorStop(0, '#ffe2ae');
  glass.addColorStop(0.45, '#7fb7c9');
  glass.addColorStop(1, '#2c4a6e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -30, 17, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,36,44,0.7)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-17, -30); ctx.lineTo(17, -30);
  ctx.stroke();
  // Prop disc + blades ahead of the nose, exhaust shimmer behind.
  ctx.fillStyle = 'rgba(240,230,220,0.16)';
  ctx.beginPath();
  ctx.ellipse(0, -76, 58, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(50,36,44,0.75)';
  ctx.lineWidth = 5;
  const bladeA = time * (14 + plane.throttle * 40);
  ctx.beginPath();
  ctx.moveTo(Math.cos(bladeA) * -54, -76 + Math.sin(bladeA) * -13);
  ctx.lineTo(Math.cos(bladeA) * 54, -76 + Math.sin(bladeA) * 13);
  ctx.stroke();
  ctx.fillStyle = '#5e3a44';
  ctx.beginPath();
  ctx.arc(0, -74, 8, 0, Math.PI * 2);
  ctx.fill();
  // Nav lights: red port, green starboard, white strobe on the tail.
  const blink = Math.sin(time * 5.2) > 0.55;
  ctx.fillStyle = '#ff4b4b';
  ctx.beginPath(); ctx.arc(-wing + 4, 7, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3dff8e';
  ctx.beginPath(); ctx.arc(wing - 4, 7, 5, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(0, 54, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
