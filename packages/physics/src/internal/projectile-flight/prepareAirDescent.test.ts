import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import type { IAirDescentProps } from "./IAirDescentProps";
import { descendThroughAir } from "./descendThroughAir";
import { prepareAirDescent } from "./prepareAirDescent";
import { prepareProjectileDragFlight } from "./prepareProjectileDragFlight";

const G: number = Gravity.STANDARD;
const REST = { x: 0, y: 0, z: 0 };
/** Metres and metres per second within which the integrated stages follow an exact one. */
const INTEGRATED: number = 1e-5;

/** A jumper at 0.7 m² who opens a 25 m² canopy 250 m above the ground. */
const JUMP: IAirDescentProps = {
  velocity: { x: 30, y: 0, z: 0 }, drop: 900, mass: 75, area: 0.7,
  canopy: { height: 250, drag: 25, inflation: 2 },
};

function solve(props: IAirDescentProps) {
  const descent = prepareAirDescent(props);
  assert.ok(descent.success);
  return descent.value;
}

test("the integrated descent follows the closed form straight down and the flight reader sideways", () => {
  const { drop, mass, area } = JUMP;
  for (const y of [-40, 0, 5]) {
    const velocity = { x: 0, y, z: 0 };
    const exact = solve({ velocity, drop, mass, area });
    const run = descendThroughAir(velocity, drop, () => (AIR_DENSITY * area) / 2 / mass);
    assert.ok(run.success && run.value.landed);
    assert.ok(nclose(run.value.seconds, exact.seconds, INTEGRATED));
    for (const share of [0.1, 0.5, 1]) {
      const a = run.value.at(share * exact.seconds), b = exact.at(share * exact.seconds);
      assert.ok(vclose(a.position, b.position, INTEGRATED) && vclose(a.velocity, b.velocity, INTEGRATED));
    }
  }
  const { velocity } = JUMP;
  const thrown = solve({ velocity, drop, mass, area });
  const reader = prepareProjectileDragFlight({
    origin: REST, velocity, gravity: { x: 0, y: -G, z: 0 }, drag: { coefficient: 1, area, mass },
  });
  const landing = reader.at(thrown.seconds);
  assert.ok(nclose(landing.position.y, -drop, 1e-3));
  assert.ok(vclose(landing.position, thrown.at(thrown.seconds).position, 1e-3));
});

test("a canopy opens at its height, fills in its time and lets the body down at its own terminal speed", () => {
  const { drop, mass, area, canopy } = JUMP;
  const { height, drag, inflation } = canopy!;
  const { seconds, open, full, at } = solve(JUMP);
  assert.ok(open! > 0 && full! < seconds);
  assert.ok(nclose(full! - open!, inflation, 1e-12));
  assert.ok(nclose(at(open!).position.y, height - drop, INTEGRATED));
  assert.ok(nclose(at(seconds).position.y, -drop, INTEGRATED));
  const terminal: number = Math.sqrt((2 * mass * G) / (AIR_DENSITY * (area + drag)));
  assert.ok(nclose(-at(seconds).velocity.y, terminal, 1e-3));
  // Place and velocity are continuous where the stages meet.
  for (const joint of [open!, full!]) {
    const before = at(joint - 1e-9), after = at(joint);
    assert.ok(vclose(before.position, after.position, 1e-6) && vclose(before.velocity, after.velocity, 1e-6));
  }
  // Newton's law holds over the filling canopy, whose area grows with the sixth power of time.
  const step: number = 1e-4;
  for (const share of [0.3, 0.6, 0.9]) {
    const time: number = open! + share * inflation;
    const { velocity } = at(time);
    const rate = V.scale(V.subtract(at(time + step).velocity, at(time - step).velocity), 1 / (2 * step));
    const cube: number = share * share * share;
    const force: number = (AIR_DENSITY / 2 / mass) * (area + drag * cube * cube) * V.length(velocity);
    assert.ok(vclose(rate, V.add({ x: 0, y: -G, z: 0 }, V.scale(velocity, -force)), 1e-2));
  }
});

test("a canopy opened too low never fills, and the body lands under what has filled", () => {
  const { seconds, open, full, at } = solve({ ...JUMP, canopy: { ...JUMP.canopy!, height: 30 } });
  assert.equal(full, undefined);
  assert.ok(seconds > open! && seconds - open! < JUMP.canopy!.inflation);
  assert.ok(nclose(at(seconds).position.y, -JUMP.drop, INTEGRATED));
  const free = solve({ ...JUMP, canopy: undefined });
  assert.ok(seconds > free.seconds && -at(seconds).velocity.y < -free.at(free.seconds).velocity.y);
});
