import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admitOptions } from "./admitOptions";

function refusedOn(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}

test("admits each level mode with its plain options", () => {
  for (const mode of ["walk", "run", "backpedal", "crouch"] as const)
    assert.doesNotThrow(() => admitOptions({ mode, turn: "step", stop: "rest" }));
  assert.doesNotThrow(() => admitOptions({ mode: "run", medium: [] }));
  assert.doesNotThrow(() =>
    admitOptions({ mode: "walk", profile: { kind: "elderly" }, medium: [{ type: "wind", velocity: { x: 2, y: 0, z: 0 } }] }),
  );
});

test("refuses another mode, a turn other than in steps, a moving stop or a load", () => {
  for (const mode of ["shuffle", "hop", "prone"] as const)
    assert.throws(() => admitOptions({ mode }), refusedOn("mode"));
  assert.throws(() => admitOptions({ mode: "walk", turn: "pivot" }), refusedOn("turn"));
  assert.throws(() => admitOptions({ mode: "walk", stop: "moving" }), refusedOn("stop"));
  assert.throws(() => admitOptions({ mode: "walk", load: 10 }), refusedOn("load"));
});

test("keeps a body profile and a medium to walk mode", () => {
  assert.throws(() => admitOptions({ mode: "run", profile: { kind: "elderly" } }), refusedOn("profile"));
  assert.throws(
    () => admitOptions({ mode: "crouch", medium: [{ type: "wind", velocity: { x: 2, y: 0, z: 0 } }] }),
    refusedOn("medium"),
  );
});
