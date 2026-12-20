import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { chestBone, chestSoftSkin } from "../test/engine/chestSoftSkin";
import { softPanel } from "../test/engine/softPanel";
import { prepareSimulateSoftBodyWithBoundaries } from "./prepareSimulateSoftBodyWithBoundaries";

/** A pair whose particle 0 is a moving anchor on the left hand. */
function pair(): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "pair",
    units: "meter",
    lattice: { columns: 2, rows: 1 },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 4,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 100,
    },
    rest: [0, 0, 0, 1, 0, 0],
    mass: [1, 1],
    anchors: [
      {
        id: "hand",
        particle: 0,
        position: null,
        binding: {
          kind: "actor-bone",
          actor: "hero",
          bone: "leftHand",
          offset: { x: 0, y: 0, z: 0 },
        },
      },
    ],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

/** A sample holding the anchor at (0, y, 0). */
function sample(step: number, y: number = 0): IAutoMovieSoftBodyBoundarySample {
  return {
    step,
    anchors: [{ particle: 0, position: { x: 0, y, z: 0 } }],
    capsules: [],
  };
}

test("starts the anchor at its step-zero target", () => {
  const state: IAutoMovieSoftBodyState =
    prepareSimulateSoftBodyWithBoundaries(pair())(0, [sample(0, 0.5)]);
  assert.equal(state.step, 0);
  assert.deepEqual(Array.from(state.positions), [0, 0.5, 0, 1, 0, 0]);
});

test("holds the anchor at each step's target while the free end falls", () => {
  const state: IAutoMovieSoftBodyState =
    prepareSimulateSoftBodyWithBoundaries(pair())(1, [sample(0), sample(1)]);
  assert.equal(state.step, 1);
  assert.deepEqual(Array.from(state.positions.slice(0, 3)), [0, 0, 0]);
  // The free end predicts (1, g dt^2, 0); the stiff edge to the held end
  // projects it back onto the unit circle around the anchor.
  const fall: number = -9.8 * 0.01 * 0.01;
  const length: number = Math.hypot(1, fall);
  assert.ok(nclose(state.positions[3]!, 1 / length, 1e-15));
  assert.ok(nclose(state.positions[4]!, fall / length, 1e-15));
  assert.equal(state.positions[5], 0);
});

test("needs exactly one sample for every step through the target", () => {
  const simulate = prepareSimulateSoftBodyWithBoundaries(pair());
  for (const boundaries of [[sample(0)], [sample(0), sample(1), sample(2)]])
    assert.throws(() => simulate(1, boundaries), {
      message:
        'soft body "pair" needs one moving boundary for every step from 0 through 1',
    });
});

test("validates each sample at its own index before integrating", () => {
  assert.throws(
    () =>
      prepareSimulateSoftBodyWithBoundaries(pair())(1, [sample(0), sample(0)]),
    { message: 'soft body "pair" moving boundary[1] must name absolute step 1' },
  );
  assert.throws(
    () =>
      prepareSimulateSoftBodyWithBoundaries(pair())(0, [
        { step: 0, anchors: [], capsules: [] },
      ]),
    {
      message:
        'soft body "pair" moving boundary[0] is missing authored moving anchor particle 0',
    },
  );
});

test("uses both unit face normals at a folded skin's shared corner, and the sole remaining face otherwise", () => {
  const [dt, radius] = [1 / 64, 0.5];
  const panel: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 2 });
  const boundaries: IAutoMovieSoftBodyBoundarySample[] = [0, 1].map((step) => ({
    step,
    anchors: [],
    capsules: [],
    bones: [chestBone({ x: 0, y: 0, z: 0 })],
  }));
  /** Particle 0 after one step under diagonal gravity, with particle 2 at `corner`. */
  const shared = (particles: readonly number[], corner: IAutoMovieVector3): number[] =>
    prepareSimulateSoftBodyWithBoundaries({
      ...panel,
      rest: [0, 0, 0, 1, 0, 0, corner.x, corner.y, corner.z, 0, 0, 1],
      solver: { ...panel.solver, fixedStepDuration: dt, gravity: { x: 64, y: 64, z: 0 }, iterations: 1, stiffness: { structural: 0, shear: 0, bend: 0 } },
      skin: chestSoftSkin(particles, 1, radius),
    })(1, boundaries).positions.slice(0, 3);
  // The face normals are -y and -x; gravity moves the corner along their bisector and the back stop returns it.
  assert.ok(shared([3, 1, 0, 2], { x: 0, y: 1, z: 0 }).every((value) => nclose(value, 0, 1e-12)));
  // With only the -y face, (dt, dt, 0) projects onto the half-metre sphere about (0, 1/2, 0).
  const length: number = Math.hypot(dt, dt - radius);
  const expected: number[] = [(dt * radius) / length, radius + ((dt - radius) * radius) / length, 0];
  for (const observed of [shared([3, 1, 0], { x: 0, y: 1, z: 0 }), shared([3, 1, 0, 2], { x: 0, y: 0, z: 0.5 })])
    assert.ok(observed.every((value, axis) => nclose(value, expected[axis]!, 1e-12)), "absent or collapsed face");
});
