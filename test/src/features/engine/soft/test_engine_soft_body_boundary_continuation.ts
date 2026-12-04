import { AutoMovieEngineSoftBody } from "@automovie/engine";
import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose, throwsError } from "../../internal/predicates";
import { wearableSoftBodyTestDomain } from "../../internal/wearableSoftBodyTestDomain";

/**
 * A resumed soft body retains a rewound pin's release velocity.
 *
 * Scenarios:
 * 1. Gravity moves a particle from y=1 to y=7/8 in one eighth-second step.
 * 2. Rewind the first pin and set a revised target at (1/4, 1, 0). Its outgoing
 *    velocity on release is (2, 0, 0) after gravity; its next step has y=7/8.
 * 3. Refuse a skipped boundary and keep independently opened runs separate.
 * 4. The same revised pin and release can be replayed from zero with a
 *    declared moving anchor, yielding the same positions and velocities.
 * 5. A new save replaces the preceding save and a no-save advance drops it.
 */
export function test_engine_soft_body_boundary_continuation(): void {
  const base: IAutoMovieSoftBodyDomain = wearableSoftBodyTestDomain();
  const domain: IAutoMovieSoftBodyDomain = {
    ...base,
    anchors: [],
    colliders: [],
    solver: { ...base.solver, gravity: { x: 0, y: -8, z: 0 } },
  };
  const begin: ReturnType<typeof AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries> =
    AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(domain);
  const empty = (step: number): IAutoMovieSoftBodyBoundarySample => ({
    step,
    anchors: [],
    capsules: [],
  });
  const pin = (x: number): IAutoMovieSoftBodyBoundarySample => ({
    ...empty(2),
    anchors: [{ particle: 0, position: { x, y: 1, z: 0 } }],
  });
  const run: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration = begin(
    empty(0),
  );
  const independent: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration =
    begin(empty(0));
  const tolerance: number = 1e-12;
  run.advance(empty(1));
  run.advance(pin(1), null, true);
  run.rewind();
  TestValidator.predicate(
    "rewind restores the preceding free state",
    run.step === 1 && nclose(run.read().positions[1]!, 0.875, tolerance),
  );
  TestValidator.predicate(
    "the next boundary must be the next absolute step",
    throwsError(() => run.advance(empty(3)), "absolute step 2"),
  );
  run.advance(pin(0.25));
  run.advance(empty(3));
  const released: IAutoMovieSoftBodyState = run.read();
  TestValidator.predicate(
    "release inherits the revised pin's displacement and then applies gravity",
    nclose(released.positions[0]!, 0.5, tolerance) &&
      nclose(released.positions[1]!, 1, tolerance) &&
      nclose(released.velocities[0]!, 2, tolerance) &&
      nclose(released.velocities[1]!, 0, tolerance),
  );
  run.advance(empty(4));
  const continued: IAutoMovieSoftBodyState = run.read();
  TestValidator.predicate(
    "a second run stays at its own rest while the first continues",
    independent.step === 0 &&
      nclose(independent.read().positions[1]!, 1, tolerance) &&
      nclose(continued.positions[0]!, 0.75, tolerance) &&
      nclose(continued.positions[1]!, 0.875, tolerance),
  );

  const releasedAt = (step: number): IAutoMovieSoftBodyBoundarySample => ({
    ...empty(step),
    released: [0],
  });
  const replayed: IAutoMovieSoftBodyState =
    AutoMovieEngineSoftBody.prepareSimulateSoftBodyWithBoundaries({
      ...domain,
      anchors: base.anchors,
    })(4, [releasedAt(0), releasedAt(1), pin(0.25), releasedAt(3), releasedAt(4)]);
  TestValidator.predicate(
    "continuation matches an absolute seek over the same revised boundary",
    continued.positions.every((value: number, index: number): boolean =>
      nclose(value, replayed.positions[index]!, tolerance),
    ) &&
      continued.velocities.every((value: number, index: number): boolean =>
        nclose(value, replayed.velocities[index]!, tolerance),
      ),
  );

  const checkpointed: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration =
    begin({
      ...empty(0),
      anchors: [{ particle: 0, position: { x: -0, y: 1, z: 0 } }],
    });
  checkpointed.advance(empty(1), null, true);
  checkpointed.rewind();
  TestValidator.predicate(
    "rewinding restores the sign of the saved coordinate",
    Object.is(checkpointed.read().positions[0], -0),
  );

  let preceding: IAutoMovieSoftBodyState | undefined;
  checkpointed.advance(
    empty(1),
    {
      step: () => {
        preceding = checkpointed.read();
        checkpointed.advance(pin(0.25), null, true);
      },
    },
    true,
  );
  TestValidator.predicate(
    "refusing a skipped boundary preserves the saved step",
    throwsError(() => checkpointed.advance(empty(4)), "absolute step 3"),
  );
  checkpointed.rewind();
  TestValidator.predicate(
    "a nested save replaces the preceding save and can be consumed once",
    checkpointed.step === 1 &&
      throwsError(() => checkpointed.rewind(), "has no previous step saved"),
  );
  TestValidator.equals(
    "the newest saved state owns the coordinates from before the nested pin",
    preceding,
    checkpointed.read(),
  );
  checkpointed.advance(pin(0.25), null, true);
  checkpointed.advance(empty(3));
  TestValidator.predicate(
    "advancing without a save discards the preceding saved step",
    throwsError(() => checkpointed.rewind(), "has no previous step saved"),
  );
  checkpointed.advance(empty(4), null, true);
  checkpointed.rewind();
  TestValidator.equals(
    "a new save after a no-save advance restores the released particle",
    released,
    checkpointed.read(),
  );
}
