// Flight model: throttle discipline, bank-to-turn, stall, fuel and damage.
// Heading 0 = north (+z), angles in radians unless named Deg.
import { terrainHeight, WORLD } from './terrain.js';

export const LIMITS = {
  stallSpeed: 34,        // m/s — below this the wing lets go
  cruiseSpeed: 92,
  maxSpeed: 148,
  maxBank: 1.05,
  maxPitch: 0.62,
  ceiling: 1650,
};

export function newAircraft() {
  return {
    x: WORLD.runway.x, y: 330, z: -1650,
    heading: 0, pitch: 0.02, roll: 0,
    speed: 86, throttle: 0.72,
    fuel: 100, damage: 0,
    gearDown: true, flaps: 0,
    airborne: true, landed: false, crashed: false,
    verticalSpeed: 0, gLoad: 1, stalled: false,
    touchdownRate: 0, landingGrade: '',
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// controls: { pitchIn, rollIn, throttleIn, rudderIn } each -1..1
export function stepFlight(plane, controls, dt, wind) {
  if (plane.crashed) return plane;
  const authority = clamp(plane.speed / LIMITS.cruiseSpeed, 0.25, 1.25);
  plane.roll += (controls.rollIn * LIMITS.maxBank - plane.roll)
    * Math.min(1, dt * 3.4 * authority);
  plane.pitch += (controls.pitchIn * LIMITS.maxPitch - plane.pitch)
    * Math.min(1, dt * 2.6 * authority);
  plane.throttle = clamp(plane.throttle + controls.throttleIn * dt * 0.55, 0, 1);

  // Bank turns the nose; rudder trims it. Turn rate grows as speed falls.
  const turnRate = Math.tan(plane.roll) * 9.81 / Math.max(plane.speed, 30);
  plane.heading += (turnRate + controls.rudderIn * 0.12) * dt;
  plane.gLoad = 1 / Math.max(0.35, Math.cos(plane.roll));

  // Energy: thrust pushes, drag and climbing bleed, diving pays back.
  const thrust = plane.fuel > 0 ? plane.throttle * 26 : 0;
  const drag = 0.0016 * plane.speed * plane.speed
    + plane.flaps * 3.2 + (plane.gearDown ? 1.1 : 0);
  const gravityAlongPath = -Math.sin(plane.pitch) * 9.81;
  plane.speed = clamp(
    plane.speed + (thrust - drag + gravityAlongPath) * dt, 0, LIMITS.maxSpeed);

  plane.stalled = plane.speed < LIMITS.stallSpeed && plane.airborne;
  const liftPitch = plane.stalled ? -0.34 : plane.pitch;
  const climb = Math.sin(liftPitch) * plane.speed
    - (plane.stalled ? 13 : 0)
    + (plane.flaps ? 1.6 : 0);
  plane.verticalSpeed = climb;

  const vx = Math.sin(plane.heading) * Math.cos(plane.pitch) * plane.speed + wind.x;
  const vz = Math.cos(plane.heading) * Math.cos(plane.pitch) * plane.speed + wind.z;
  plane.x += vx * dt;
  plane.z += vz * dt;
  plane.y = clamp(plane.y + climb * dt, 0, LIMITS.ceiling);

  // Fuel burn rewards a gentle throttle hand.
  plane.fuel = Math.max(0, plane.fuel - dt * (0.16 + plane.throttle * 0.85));

  const ground = terrainHeight(plane.x, plane.z);
  const overRunway = Math.abs(plane.x - WORLD.runway.x) < WORLD.runway.width / 2 + 14
    && plane.z > WORLD.runway.zFrom && plane.z < WORLD.runway.zTo;
  if (plane.y <= ground + 4 && plane.airborne) {
    plane.touchdownRate = plane.verticalSpeed;
    const gentle = plane.verticalSpeed > -6.5;
    const aligned = Math.abs(Math.sin(plane.heading)) < 0.24;
    if (overRunway && gentle && aligned && plane.gearDown) {
      plane.landed = true;
      plane.airborne = false;
      plane.y = ground + 4;
      plane.landingGrade = plane.verticalSpeed > -2.2 ? 'Greased it'
        : plane.verticalSpeed > -4.5 ? 'Firm arrival' : 'Heavy arrival';
      plane.damage += plane.verticalSpeed < -4.5 ? 9 : 0;
    } else if (ground <= 2 && gentle) {
      plane.crashed = true;
      plane.landingGrade = 'Ditched in the sea';
    } else {
      plane.crashed = true;
      plane.damage = 100;
      plane.landingGrade = overRunway && !plane.gearDown
        ? 'Belly landing — gear was up' : 'Terrain strike';
    }
  }
  if (plane.landed) {
    plane.speed = Math.max(0, plane.speed - dt * (plane.throttle > 0.4 ? -6 : 14));
    plane.y = terrainHeight(plane.x, plane.z) + 4;
    if (plane.speed > 58 && plane.throttle > 0.75) {
      plane.landed = false; plane.airborne = true; plane.y += 6;
    }
  }
  return plane;
}

export function altitudeAgl(plane) {
  return Math.max(0, plane.y - terrainHeight(plane.x, plane.z));
}

export function headingDeg(plane) {
  return ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
}

export function knots(plane) { return plane.speed * 1.944; }
export function feet(metres) { return metres * 3.281; }
