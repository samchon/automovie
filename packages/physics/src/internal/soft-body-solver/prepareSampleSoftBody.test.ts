import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { seekableSoftPanel } from "../test/engine/seekableSoftPanel";
import { prepareSampleSoftBody } from "./prepareSampleSoftBody";
import { prepareSimulateSoftBody } from "./prepareSimulateSoftBody";
import { prepareSimulateSoftBodyCore } from "./prepareSimulateSoftBodyCore";
import { softBodyStateDigest } from "./softBodyStateDigest";

/** Two free particles one metre apart, falling under gravity at dt = 0.01 s. */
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
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

test("samples rest before the first completed step and in pre-roll", () => {
  const sample: (t: number) => IAutoMovieSoftBodyState =
    prepareSampleSoftBody(pair());
  for (const t of [-0.5, 0, 0.0099]) {
    const state: IAutoMovieSoftBodyState = sample(t);
    assert.equal(state.step, 0, `t = ${t}`);
    assert.deepEqual(Array.from(state.positions), [0, 0, 0, 1, 0, 0]);
  }
});

test("snaps a second to its fixed-clock step, a near boundary included", () => {
  const sample: (t: number) => IAutoMovieSoftBodyState =
    prepareSampleSoftBody(pair());
  // 0.009999999999 / 0.01 + 1e-9 passes 1, so it reads step 1: y = g dt^2.
  for (const t of [0.01, 0.009999999999, 0.0199]) {
    const state: IAutoMovieSoftBodyState = sample(t);
    assert.equal(state.step, 1, `t = ${t}`);
    assert.equal(state.positions[1], -9.8 * 0.01 * 0.01);
  }
});

test("refuses a time past the step budget when it is sampled", () => {
  assert.throws(() => prepareSampleSoftBody(pair())(1.01), {
    message:
      'soft body "pair" cannot be seeked to step 101: the declared budget stops at 100',
  });
});

test("snaps a shot second of a live panel down to its fixed step and holds negative time at zero", () => {
  const domain: IAutoMovieSoftBodyDomain = seekableSoftPanel();
  const sample = prepareSampleSoftBody(domain);
  const dt: number = domain.solver.fixedStepDuration;
  assert.deepEqual([dt * 9.75, dt * 10, -5, 0].map((t: number): number => sample(t).step), [9, 10, 0, 0]);
  assert.equal(softBodyStateDigest(sample(dt * 9.75)), softBodyStateDigest(prepareSimulateSoftBody(domain)(9)));
  assert.equal(prepareSampleSoftBody(domain, "gathered")(dt * 3).state, "gathered");
  assert.throws(() => prepareSampleSoftBody(domain)(Infinity), (error: unknown): boolean => error instanceof Error && error.message.includes("budget stops at 64"));
});

test("forward samples share one integration and return independent states", (): void => {
  const domain: IAutoMovieSoftBodyDomain = pair();
  const reference: ReturnType<typeof prepareSimulateSoftBodyCore> =
    prepareSimulateSoftBodyCore(domain, null);
  let impulses: number = 0;
  const sample: ReturnType<typeof prepareSampleSoftBody> = prepareSampleSoftBody({
    ...domain,
    solver: {
      ...domain.solver,
      gravity: {
        ...domain.solver.gravity,
        get y(): number {
          ++impulses;
          return domain.solver.gravity.y;
        },
      },
    },
  });
  const dt: number = domain.solver.fixedStepDuration;
  for (let step: number = 1; step <= 60; ++step)
    assert.deepEqual(sample(step * dt), reference(step, null));
  const last: IAutoMovieSoftBodyState = sample(60 * dt);
  assert.notEqual(last.positions, sample(60 * dt).positions);
  assert.notEqual(last.velocities, sample(60 * dt).velocities);
  assert.ok(impulses <= 60, `60 steps read gravity ${impulses} times`);
  for (const step of [7, 17, 0, 60, 1])
    assert.deepEqual(sample(step * dt), reference(step, null));
  assert.deepEqual(last, reference(60, null));
});
