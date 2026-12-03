import { AutoMovieEnginePhysicalTracking as Tracking } from "@automovie/engine";
import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieContactReceipt as Receipt,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalFixtures } from "../../internal/PhysicalFixtures";

/**
 * Resolve withdrawal from a completed solver sample in its bound window.
 *
 * Scenarios:
 *
 * 1. The first sample supplies impulse only to the other body, so it cannot
 *    release the pad. The later sample releases it exactly at its start.
 * 2. Replacing the caller's policy after preparation does not change the bound
 *    reader. A recorded release still withdraws tracking with no new receipts.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies causal time, impulse ownership and bound declaration ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public withdrawal sampler before and at the declaration boundary, then with a recorded release.
 * @evidence contracts/development/testing.md#independent-expectations The first sample applies no pad impulse and the only positive pad sample starts exactly at one second.
 */
export function test_engine_physics_contact_release_bound_policy(): void {
  const body = PhysicalFixtures.body("pad", PhysicalFixtures.sphere(), 1);
  body.releaseOnContact = {
    start: 0.5,
    end: 1,
    shapes: ["surface"],
    otherBody: "stop",
    otherShapes: ["surface"],
  };
  const read = Tracking.prepareSampleTarget(body);
  body.releaseOnContact = undefined;
  const point = { x: 0, y: 0, z: 0 };
  const normal = { x: 1, y: 0, z: 0 };
  const common = { point, normal, separation: 0, compression: 0 };
  const receipt: Receipt = {
    ...common,
    id: "stop-contact",
    source: "solver",
    start: 0.5,
    end: 1,
    a: { body: "pad", bone: "root", shape: "surface", material: "solid" },
    b: { body: "stop", bone: "root", shape: "surface", material: "solid" },
    impulse: 2,
    samples: [
      {
        ...common,
        start: 0.5,
        end: 0.75,
        impulse: 1,
        appliedImpulse: { a: 0, b: 1 },
      },
      {
        ...common,
        start: 1,
        end: 1.25,
        impulse: 1,
        appliedImpulse: { a: 1, b: 0 },
      },
    ],
  };
  const target: IAutoMoviePhysicalSimulationInput.ITarget = {
    ...body.targets[0]!,
    strength: 1,
  };
  TestValidator.predicate(
    "withdrawal uses the bound policy and only the causal pad impulse",
    read(target, [receipt], 1 - 1 / 960, false).target === target &&
      read(target, [receipt], 1, false).released &&
      read(target, [], 1, true).target.strength === 0,
  );
}
