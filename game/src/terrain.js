// Island world: a heightfield with a river valley, a flattened runway strip,
// a harbour town, a lighthouse and windmills. Pure data + maths, no drawing.
export const WORLD = {
  islandRadius: 2700,
  seaLevel: 0,
  runway: { x: 620, zFrom: -560, zTo: 560, width: 64, headingDeg: 0 },
  town: { x: -980, z: -1240 },
  lighthouse: { x: 1780, z: -1500 },
  harbour: { x: -1420, z: -980 },
};

function ridge(x, z) {
  return Math.sin(x * 0.0016 + z * 0.0009) * 90
    + Math.sin(z * 0.0023 - x * 0.0011) * 64
    + Math.sin((x + z) * 0.0042) * 26;
}

// The river snakes from the high north-west down to the harbour mouth.
export function riverCenterX(z) {
  return -420 + Math.sin(z * 0.0011) * 520 + Math.sin(z * 0.00037) * 300;
}

export function terrainHeight(x, z) {
  const d = Math.hypot(x, z) / WORLD.islandRadius;
  if (d > 1.25) return -46;
  const dome = Math.max(0, 1 - d * d);
  let h = dome * dome * 620 + ridge(x, z) * dome - 30;
  // Carve the river valley.
  const riverDist = Math.abs(x - riverCenterX(z));
  if (z > -2100 && z < 1500) {
    const carve = Math.max(0, 1 - riverDist / 240);
    h -= carve * carve * 150;
    if (riverDist < 52) h = Math.min(h, 3);
  }
  // Flatten the airfield plateau around the runway.
  const r = WORLD.runway;
  const dx = Math.abs(x - r.x);
  const dz = Math.max(r.zFrom - 1050 - z, z - (r.zTo + 260), 0);
  const flat = Math.max(0, 1 - Math.hypot(Math.max(dx - 210, 0), dz) / 420);
  h = h * (1 - flat) + 42 * flat;
  // Soften the town shelf so houses sit level.
  const td = Math.hypot(x - WORLD.town.x, z - WORLD.town.z);
  const shelf = Math.max(0, 1 - td / 520);
  h = h * (1 - shelf * 0.8) + 26 * shelf * 0.8;
  return h;
}

export function isWater(x, z) {
  if (terrainHeight(x, z) <= WORLD.seaLevel + 1) return true;
  return Math.abs(x - riverCenterX(z)) < 50 && z > -2100 && z < 1500;
}

// Deterministic scatter so every load grows the same island.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildFeatures() {
  const rand = seeded(20261220);
  const trees = [];
  for (let i = 0; i < 900 && trees.length < 420; i++) {
    const x = (rand() * 2 - 1) * 2400;
    const z = (rand() * 2 - 1) * 2400;
    const h = terrainHeight(x, z);
    if (h < 14 || h > 430) continue;
    if (Math.abs(x - WORLD.runway.x) < 190 && Math.abs(z) < 820) continue;
    if (Math.abs(x - riverCenterX(z)) < 80) continue;
    trees.push({ x, z, h, s: 0.75 + rand() * 0.9, tone: rand() });
  }
  const houses = [];
  for (let i = 0; i < 130; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.pow(rand(), 0.6) * 430;
    const x = WORLD.town.x + Math.cos(a) * d;
    const z = WORLD.town.z + Math.sin(a) * d * 0.72;
    houses.push({
      x, z, h: terrainHeight(x, z),
      w: 26 + rand() * 30, tall: 18 + rand() * 34,
      roof: rand(), lit: 0.35 + rand() * 0.65,
    });
  }
  const windmills = [
    { x: -1250, z: 980 }, { x: -980, z: 1240 }, { x: -1520, z: 640 },
    { x: 1420, z: 1180 }, { x: 1690, z: 860 },
  ].map((m) => ({ ...m, h: terrainHeight(m.x, m.z), phase: rand() * 6.28 }));
  const boats = [];
  for (let i = 0; i < 9; i++) {
    const a = rand() * Math.PI * 2;
    const d = 2900 + rand() * 1500;
    boats.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, drift: rand() * 6.28 });
  }
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({
      x: (rand() * 2 - 1) * 5200, z: (rand() * 2 - 1) * 5200,
      y: 780 + rand() * 520, s: 260 + rand() * 520, tone: rand(),
    });
  }
  return { trees, houses, windmills, boats, clouds };
}

export function runwayTouchdown() {
  return { x: WORLD.runway.x, z: WORLD.runway.zFrom + 180, y: 42 };
}
