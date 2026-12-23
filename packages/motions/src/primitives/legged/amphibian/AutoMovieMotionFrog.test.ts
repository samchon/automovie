import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionFrog } from "./AutoMovieMotionFrog";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";

/** Two frogs of other mass, legs and springs. */
const FROGS: readonly AutoMovieMotionFrog.IHop[] = [
  { start: 0, mass: 0.2, stiffness: 120, leg: 0.18, apex: 0.15, distance: 0, count: 2, origin: { x: 0, y: 0, z: 0 } },
  { start: 1, mass: 0.03, stiffness: 40, leg: 0.06, apex: 0.05, distance: 0, count: 3, origin: { x: 0.4, y: 0.1, z: -0.2 } },
];

function hopping(frog: AutoMovieMotionFrog.IHop) {
  const moved = playMovement(AutoMovieMotionFrog.hop(frog));
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const body = moved.value.bodies[0]!;
  return {
    root: (time: number) => body.pose(time).root.position,
    at: (name: string): number => {
      const instant = body.instants.find((row) => row.name === name);
      assert.ok(instant, `${name} of ${body.instants.map((row) => row.name)}`);
      return instant.time;
    },
  };
}

test("each hop rises as high above the stretched leg as it is told and comes down on it", (): void => {
  for (const frog of FROGS) {
    const { root, at } = hopping(frog);
    const stretched: number = frog.origin.y + frog.leg;
    assert.equal(at("touchdown1"), frog.start);
    for (let hop = 1; hop <= frog.count; ++hop) {
      assert.ok(Math.abs(root(at(`apex${hop}`)).y - stretched - frog.apex) <= 1e-6, `apex ${hop} of ${frog.mass} kg`);
      assert.ok(Math.abs(root(at(`touchdown${hop + 1}`)).y - stretched) <= 1e-6, `touchdown ${hop + 1} of ${frog.mass} kg`);
      // From the apex to the ground is a free fall.
      const fall: number = at(`touchdown${hop + 1}`) - at(`apex${hop}`);
      assert.ok(Math.abs(9.80665 * fall * fall / 2 - frog.apex) <= 1e-6, `fall ${hop} of ${frog.mass} kg`);
      // The spring gives way between a touchdown and the next takeoff.
      assert.ok(root(at(`touchdown${hop}`) + 0.01).y < stretched, `contact ${hop} of ${frog.mass} kg`);
    }
  }
});

test("each hop takes the frog its distance ahead", (): void => {
  for (const frog of FROGS) {
    const { root, at } = hopping({ ...frog, distance: 0.3 });
    for (let hop = 1; hop <= frog.count; ++hop)
      assert.ok(
        Math.abs(root(at(`touchdown${hop + 1}`)).z - root(at(`touchdown${hop}`)).z - 0.3) <= 1e-6, `hop ${hop} of ${frog.mass} kg`,
      );
  }
});

test("a frog whose spring would give way by its whole leg is refused", (): void => {
  assert.equal(playMovement(AutoMovieMotionFrog.hop({ ...FROGS[0]!, stiffness: 5 })).success, false);
});
