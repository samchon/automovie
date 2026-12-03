import { AutoMovieEnginePhysicalProjectile } from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileDragInterval,
  IAutoMovieProjectileFlight,
  IAutoMovieProjectileState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A finite animation flight prepares each required drag chunk once.
 *
 * Scenarios:
 *
 * 1. Read across two chunk joins in shuffled order and at the last prepared
 *    second. Compare states with still-air coast formulas and the unrestricted
 *    reader, and compare complete Hermite intervals at both joins.
 * 2. Interleave a second flight and repeat reads. The counted acceleration
 *    input shows the same integration work for a single unrestricted read
 *    through the same time and zero additional work for the prepared reads.
 * 3. Sweep the coast to a fixed boundary across the same two joins. The
 *    search and subsequent playback together integrate each chunk once.
 * 4. Rebound at that boundary and retain the outgoing drag over the same
 *    duration. Its playback reads each retained chunk without reintegrating.
 * 5. Sweep the original flight again to a later boundary. The second sweep
 *    integrates one additional chunk and retains it on its own reader.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Pins the drag reader's finite preparation, chunk joins, repeated reads and isolated extensions of a prepared search.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public reader with a gravity component getter that observes derivative evaluations without replacing any engine method.
 * @evidence contracts/development/testing.md#independent-expectations For horizontal quadratic drag, a coast has speed v0/(1+k*v0*t) and travels log(1+k*v0*t)/k. The unrestricted engine reader independently supplies compatibility expectations at the identical chunk joins.
 */
export function test_engine_physics_prepared_drag_flight(): void {
  let reads: number = 0;
  const projectile: IAutoMovieProjectile = {
    origin: { x: 2, y: 1, z: 0 },
    velocity: { x: 9, y: 0, z: 0 },
    gravity: {
      get x(): number {
        ++reads;
        return 0;
      },
      y: 0,
      z: 0,
    },
    drag: { density: 1, area: 0.024, mass: 1, coefficient: 1 },
  };
  const unrestricted: IAutoMovieProjectileFlight =
    AutoMovieEnginePhysicalProjectile.dragFlight(projectile);
  const chunk: number =
    unrestricted.step * AutoMovieEnginePhysicalProjectile.DRAG_CHUNK;
  const through: number = 2.25 * chunk;
  const before: number = reads;
  unrestricted.at(through);
  const laterReads: number = reads - before;
  const expectedPreparation: number = reads;
  reads = 0;
  const prepared: IAutoMovieProjectileFlight =
    AutoMovieEnginePhysicalProjectile.dragFlight(projectile, through);
  const second: IAutoMovieProjectileFlight =
    AutoMovieEnginePhysicalProjectile.dragFlight(
      {
        ...projectile,
        origin: { x: 2, y: 4, z: 0 },
        gravity: { x: 0, y: 0, z: 0 },
      },
      through,
    );
  TestValidator.predicate(
    "preparation integrates both later chunks once",
    laterReads > 0 && reads === expectedPreparation,
  );

  const times: readonly number[] = [
    through,
    chunk,
    -1,
    2 * chunk,
    chunk - unrestricted.step / 2,
    2 * chunk + unrestricted.step / 2,
    through,
  ];
  const expected: readonly IObservation[] = times.map(
    (t: number): IObservation => ({
      state: unrestricted.at(t),
      interval: unrestricted.interval(t),
    }),
  );
  const preparedReads: number = reads;
  for (const [i, t] of times.entries()) {
    const state: IAutoMovieProjectileState = prepared.at(t);
    const actual: IAutoMovieProjectileDragInterval = prepared.interval(t);
    const reference = expected[i]!;
    const time: number = Math.max(0, t);
    const exactX: number = 2 + Math.log1p(0.012 * 9 * time) / 0.012;
    const exactV: number = 9 / (1 + 0.012 * 9 * time);
    TestValidator.predicate(
      `analytic coast and unchanged interpolation at ${t} s`,
      nclose(state.position.x, exactX, 1e-8) &&
        nclose(state.velocity.x, exactV, 1e-8) &&
        vclose(state.position, reference.state.position, 1e-12) &&
        vclose(state.velocity, reference.state.velocity, 1e-12) &&
        nclose(actual.start, reference.interval.start, 1e-12) &&
        nclose(actual.end, reference.interval.end, 1e-12) &&
        sameState(actual.startState, reference.interval.startState) &&
        sameState(actual.endState, reference.interval.endState) &&
        nclose(second.at(t).position.y - state.position.y, 3, 1e-12),
    );
  }
  TestValidator.predicate(
    "sampling integrates no more chunks",
    reads === preparedReads,
  );
  assert.throws(() => prepared.at(through + unrestricted.step), RangeError);
  assert.throws(() => prepared.interval(Infinity), RangeError);

  const beforeSweep: number = reads;
  const contact: AutoMovieEnginePhysicalProjectile.IFlightContact =
    AutoMovieEnginePhysicalProjectile.firstContactFlight(
      { ...projectile, flight: unrestricted },
      [
        AutoMovieEnginePhysicalProjectile.planeCollider(
          "finish",
          { x: 2 + Math.log1p(0.012 * 9 * through) / 0.012, y: 0, z: 0 },
          { x: -1, y: 0, z: 0 },
        ),
      ],
      { start: 0, end: 5 * chunk },
      { radius: 0, thickness: 1 },
    );
  assert.ok(contact.hit);
  assert.ok(contact.projectile.flight);
  TestValidator.predicate(
    "the sweep finds the analytic crossing and integrates only through its chunk",
    nclose(contact.hit.time, through, 1e-6) && reads - beforeSweep === laterReads,
  );
  const afterSweep: number = reads;
  for (const [i, t] of times.entries()) {
    TestValidator.predicate(
      `playback shares the sweep's integrated state at ${t} s`,
      sameState(contact.projectile.flight.at(t), expected[i]!.state),
    );
    contact.projectile.flight.interval(t);
  }
  TestValidator.predicate(
    "playback integrates no more chunks",
    reads === afterSweep,
  );

  const segment = AutoMovieEnginePhysicalProjectile.prepareContinueFlight(
    contact.projectile,
    { kind: "bounce", restitution: 0.5, friction: 0 },
  )(contact.hit);
  const reboundAt = AutoMovieEnginePhysicalProjectile.prepareContinued(
    segment,
    contact.hit.time + through,
  );
  const preparedReboundReads: number = reads;
  const wall: number = 2 + Math.log1p(0.012 * 9 * through) / 0.012;
  const outgoingSpeed: number = 4.5 / (1 + 0.012 * 9 * through);
  for (const elapsed of [through, 0, chunk, 2 * chunk, through]) {
    const state: IAutoMovieProjectileState = reboundAt(
      contact.hit.time + elapsed,
    );
    TestValidator.predicate(
      `prepared rebound follows the analytic coast at ${elapsed} s`,
      nclose(
        state.position.x,
        wall - Math.log1p(0.012 * outgoingSpeed * elapsed) / 0.012,
        1e-6,
      ) &&
        nclose(
          state.velocity.x,
          -outgoingSpeed / (1 + 0.012 * outgoingSpeed * elapsed),
          1e-6,
        ),
    );
  }
  TestValidator.predicate(
    "sampling the outgoing leg integrates no more chunks",
    reads === preparedReboundReads,
  );

  const laterTime: number = 3.25 * chunk;
  const beforeLaterPreparation: number = reads;
  const laterFlight: IAutoMovieProjectileFlight =
    AutoMovieEnginePhysicalProjectile.dragFlight(projectile, laterTime);
  const additionalReads: number =
    reads - beforeLaterPreparation - expectedPreparation;
  const beforeLaterSweep: number = reads;
  const later: AutoMovieEnginePhysicalProjectile.IFlightContact =
    AutoMovieEnginePhysicalProjectile.firstContactFlight(
      contact.projectile,
      [
        AutoMovieEnginePhysicalProjectile.planeCollider(
          "later finish",
          { x: 2 + Math.log1p(0.012 * 9 * laterTime) / 0.012, y: 0, z: 0 },
          { x: -1, y: 0, z: 0 },
        ),
      ],
      { start: through, end: 4 * chunk },
      { radius: 0, thickness: 1 },
    );
  assert.ok(later.hit);
  assert.ok(later.projectile.flight);
  TestValidator.predicate(
    "the second sweep finds the later analytic crossing",
    nclose(later.hit.time, laterTime, 1e-6) && additionalReads > 0,
  );
  TestValidator.equals(
    "a second sweep integrates only the additional chunk",
    reads - beforeLaterSweep,
    additionalReads,
  );
  const afterLaterSweep: number = reads;
  for (const elapsed of [laterTime, through, chunk, laterTime])
    TestValidator.predicate(
      `later playback keeps the original flight at ${elapsed} s`,
      sameState(later.projectile.flight.at(elapsed), laterFlight.at(elapsed)),
    );
  TestValidator.equals(
    "later playback integrates no more chunks",
    reads,
    afterLaterSweep,
  );
  contact.projectile.flight.at(laterTime);
  TestValidator.equals(
    "the earlier reader keeps its original retained prefix",
    reads - afterLaterSweep,
    additionalReads,
  );
}

interface IObservation {
  state: IAutoMovieProjectileState;
  interval: IAutoMovieProjectileDragInterval;
}

function sameState(
  actual: IAutoMovieProjectileState,
  expected: IAutoMovieProjectileState,
): boolean {
  return (
    vclose(actual.position, expected.position, 1e-12) &&
    vclose(actual.velocity, expected.velocity, 1e-12)
  );
}
