// Sortie structure: a ring run over the island, then home to the runway.
// Rings must be threaded in order; the last gate is the landing itself.
import { runwayTouchdown } from './terrain.js';

export const RING_COURSE = [
  { x: 620, y: 330, z: -980, r: 74, label: 'Harbour Gate' },
  { x: -60, y: 470, z: -520, r: 68, label: 'River Bend' },
  { x: -760, y: 560, z: -180, r: 64, label: 'Town Overlook' },
  { x: -1180, y: 720, z: 520, r: 60, label: 'Windmill Ridge' },
  { x: -420, y: 880, z: 1120, r: 58, label: 'High Senja' },
  { x: 560, y: 760, z: 1420, r: 62, label: 'North Turn' },
  { x: 1500, y: 520, z: 760, r: 66, label: 'East Coast' },
  { x: 1680, y: 380, z: -420, r: 70, label: 'Lighthouse' },
  { x: 1120, y: 300, z: -1180, r: 72, label: 'Final Approach' },
];

export function newSortie() {
  return {
    ringIndex: 0,
    score: 0,
    ringsHit: 0,
    startedAt: 0,
    elapsed: 0,
    bestCombo: 0,
    combo: 0,
    message: 'Thread the gold ring, then bring her home.',
    messageUntil: 0,
    finished: false,
    grade: '',
  };
}

export function activeRing(sortie) {
  return RING_COURSE[sortie.ringIndex] ?? null;
}

export function ringDistance(plane, ring) {
  if (!ring) return Infinity;
  return Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
}

// Returns 'ring' | 'landed' | null for the event that just happened.
export function stepSortie(sortie, plane, dt, now) {
  if (sortie.finished) return null;
  sortie.elapsed += dt;
  const ring = activeRing(sortie);
  if (ring && ringDistance(plane, ring) < ring.r) {
    const centreBonus = Math.round(120 * (1 - ringDistance(plane, ring) / ring.r));
    sortie.combo += 1;
    sortie.bestCombo = Math.max(sortie.bestCombo, sortie.combo);
    sortie.score += 400 + centreBonus + sortie.combo * 40;
    sortie.ringsHit += 1;
    sortie.ringIndex += 1;
    const next = activeRing(sortie);
    sortie.message = next
      ? `${ring.label} threaded — next: ${next.label}`
      : 'All rings threaded. Land on the lit runway.';
    sortie.messageUntil = now + 4.2;
    return 'ring';
  }
  if (plane.landed && plane.speed < 4) {
    const home = runwayTouchdown();
    const parked = Math.hypot(plane.x - home.x, plane.z - home.z) < 900;
    if (parked) {
      sortie.finished = true;
      const fuelBonus = Math.round(plane.fuel * 6);
      const cleanBonus = Math.round((100 - plane.damage) * 4);
      sortie.score += 800 + fuelBonus + cleanBonus;
      sortie.grade = sortie.ringsHit === RING_COURSE.length
        ? 'Golden hour ace' : sortie.ringsHit >= 6 ? 'Senja regular' : 'Home safe';
      sortie.message = `${plane.landingGrade}. Sortie complete.`;
      return 'landed';
    }
  }
  if (plane.crashed) {
    sortie.finished = true;
    sortie.grade = 'Sortie lost';
    sortie.message = plane.landingGrade;
    return 'crashed';
  }
  return null;
}

const SAVE_KEY = 'senja-ring-runner-best-v1';

export function loadBest() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function saveBest(sortie) {
  const prev = loadBest();
  const entry = {
    score: sortie.score,
    rings: sortie.ringsHit,
    seconds: Math.round(sortie.elapsed),
    grade: sortie.grade,
  };
  if (!prev || entry.score > prev.score) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(entry)); } catch { /* private mode */ }
    return entry;
  }
  return prev;
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
