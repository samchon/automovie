import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMoviePhysicsDeck as Deck } from "../../physics/dynamics/AutoMoviePhysicsDeck";
import { simulateDeck } from "./simulateDeck";

const zero = { x: 0, y: 0, z: 0 };
const origin = { position: zero, rotation: { ...zero, w: 1 } };
function ball(x: number, speed: number): Deck.IBody {
  return {
    from: { ...origin, position: { ...zero, x } }, fixed: false, spin: zero, velocity: { ...zero, x: speed },
    profile: {
      id: "ball", provenance: "Uniform sphere, 1 kg, radius 0.5 m.", mass: 1, centerOfMass: zero, joints: [],
      segments: [{
        bone: "root", neutral: origin, inertia: { x: 0.1, y: 0.1, z: 0.1 }, inertiaRotation: origin.rotation,
        centerOfMass: zero, mass: 1, shapes: [{ kind: "sphere", id: "body", material: "solid", radius: 0.5, transform: origin }],
      }],
      materials: [{ id: "solid", friction: 0, compliance: 0, restitution: 0.5, damping: 0 }],
    },
  };
}

test("one deck conserves horizontal momentum and separates at the measured restitution", () => {
  const { tracks } = simulateDeck([ball(-0.5, 1), ball(0.5, -1)], -10, 0.25);
  const a = tracks[0]!;
  const b = tracks[1]!;
  assert.equal(a.contacts[0]?.index, 1);
  assert.equal(b.contacts[0]?.index, 0);
  const left = a.frames.at(-1)!.position.x;
  const right = b.frames.at(-1)!.position.x;
  assert.ok(nclose(left + right, 0, 1e-12));
  // Ignore the position correction of the first substep, then compare the last full cache interval.
  const delta = right - b.frames.at(-2)!.position.x - (left - a.frames.at(-2)!.position.x);
  assert.ok(nclose(delta * 120, 1, 1e-10));
});

test("a deck refuses fractional ticks and invalid moments before integration", () => {
  const row = ball(0, 0);
  assert.throws(() => simulateDeck([row], -2, 1 / 240), RangeError);
  row.profile.segments[0]!.inertia.x = 1;
  assert.throws(() => simulateDeck([row], -2, 0.25), RangeError);
});
