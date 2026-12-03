import { AutoMovieEngineSoftBody } from "@automovie/engine";
import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyState,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose, vclose } from "../../internal/predicates";

/**
 * An indexed patch pushes back on a capsule supplied by its step consumer.
 *
 * Scenarios:
 * 1. Hold two vertices at their boundary positions. A moving capsule projects
 *    the remaining vertex by 1/16 m and receives the opposite impulse with
 *    zero moment about its centered segment.
 * 2. Feed the reaction into a finite capsule before preparing the next
 *    boundary. Both the capsule and cloth travel less than without feedback.
 * 3. Move an external capsule's center above and below that contact along its
 *    own axis. The same impulse produces opposite moments in world axes.
 * 4. Project two particles of unequal masses at opposite ends of the segment.
 *    Each contact contributes its own signed moment to a single receipt.
 * 5. Move one pin with the capsule out of reach. The pin follows its declared
 *    position and the stretched patch pulls against it without body contact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Declares the pinned patch, capsule impulse and feedback cases separately.
 * @evidence contracts/development/testing.md#behavioral-verification Observes cloth positions, velocities, held loads and both opt-in capsule receipts through the public fixed-step integration, including externally placed capsule geometry.
 * @evidence contracts/development/testing.md#independent-expectations Segment radius and translation determine the projection. The particle and body masses determine both momentum changes. A quarter-metre lever about the capsule midpoint gives the half-newton-second reaction a signed Y moment of one eighth newton-metre-second. At opposite endpoints, half-metre levers give signed Y moments of 1/4 and -1/8 newton-metre-seconds.
 */
export function test_engine_soft_indexed_cloth_capsule_reaction(): void {
  const dt: number = 1 / 4;
  const radius: number = 1 / 4;
  const domain: IAutoMovieIndexedSoftCloth = {
    type: "indexed-cloth",
    version: 1,
    units: "meter",
    id: "pinned-hem",
    rest: [0, 0, 0, 1, 0, 0, 1, 0, 1],
    indices: [0, 1, 2],
    mass: [2, 1, 1],
    solver: {
      fixedStepDuration: dt,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 4,
      stretchCompliance: 1 / 64,
      referenceSpeed: 1,
      maxSteps: 2,
    },
    anchors: [],
    states: [],
    colliders: [
      {
        kind: "body-capsule",
        id: "striker",
        actor: "carrier",
        capsule: { from: "leftLowerArm", to: "leftHand", radius },
      },
    ],
    wind: null,
    selfCollision: false,
    contact: null,
  };
  TestValidator.predicate(
    "the pinned indexed patch admits one moving body capsule",
    AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success,
  );

  const begin: ReturnType<typeof AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries> =
    AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(domain);
  const boundary = (
    step: number,
    x: number,
    pinX: number = 1,
    centerZ: number = 0,
  ): IAutoMovieSoftBodyBoundarySample => ({
    step,
    anchors: [
      { particle: 1, position: { x: pinX, y: 0, z: 0 } },
      { particle: 2, position: { x: 1, y: 0, z: 1 } },
    ],
    capsules: [
      {
        id: "striker",
        from: { x, y: 0, z: centerZ - 1 / 2 },
        to: { x, y: 0, z: centerZ + 1 / 2 },
        radius,
      },
    ],
  });
  const initial: IAutoMovieSoftBodyBoundarySample = boundary(0, -3 / 8);
  const contact: IAutoMovieSoftBodyBoundarySample = boundary(1, -3 / 16);
  const linked: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration = begin(
    initial,
  );
  const prescribed: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration = begin(
    initial,
  );
  const bodyMass: number = 2;
  const entrySpeed: number = 3 / 4;
  let bodySpeed: number = entrySpeed;
  let receipt: IAutoMovieSoftBodyObserver.ICapsuleImpulse | undefined;
  let centered: IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse | undefined;
  let stepRead: number = 0;
  let linearRead: number = 0;
  linked.advance(contact, {
    step: (step): void => {
      stepRead = step;
    },
    capsuleImpulses: (step, impulses): void => {
      TestValidator.equals(
        "one report follows the completed step",
        [1, 1, 1],
        [step, stepRead, impulses.length],
      );
      receipt = impulses[0];
      bodySpeed += receipt!.impulse.x / bodyMass;
      linearRead = step;
    },
    capsuleSpatialImpulses: (step, impulses): void => {
      TestValidator.equals(
        "one spatial report follows the linear report",
        [1, 1, 1],
        [step, linearRead, impulses.length],
      );
      centered = impulses[0];
    },
  });
  prescribed.advance(contact);
  const posed: IAutoMovieSoftBodyState = linked.read();
  const unobserved: IAutoMovieSoftBodyState = prescribed.read();
  const tolerance: number = 1e-12;
  TestValidator.predicate(
    "the projection changes just the free vertex and the observer leaves the solve unchanged",
    posed.contacts === 1 && nclose(posed.positions[0]!, 1 / 16, tolerance) &&
      nclose(posed.velocities[0]!, 1 / 4, tolerance) &&
      posed.positions.every((value, index): boolean => nclose(value, unobserved.positions[index]!, tolerance)),
  );
  TestValidator.predicate(
    "the capsule receives the opposite half newton-second and slows from 3/4 to 1/2 m/s",
    receipt?.id === "striker" &&
      nclose(receipt.impulse.x, -1 / 2, tolerance) &&
      nclose(receipt.impulse.y, 0, tolerance) &&
      nclose(receipt.impulse.z, 0, tolerance) &&
      nclose(bodySpeed, 1 / 2, tolerance),
  );
  TestValidator.predicate(
    "a centered contact carries the linear impulse with zero angular impulse",
    centered?.id === "striker" &&
      vclose(centered.impulse, { x: -1 / 2, y: 0, z: 0 }, tolerance) &&
      vclose(centered.angularImpulse, { x: 0, y: 0, z: 0 }, tolerance),
  );

  const linkedCenter: number = -3 / 16 + bodySpeed * dt;
  const prescribedCenter: number = -3 / 16 + entrySpeed * dt;
  linked.advance(boundary(2, linkedCenter));
  prescribed.advance(boundary(2, prescribedCenter));
  TestValidator.predicate(
    "the returned impulse shifts the next capsule and its cloth contact by the same distance",
    nclose(linkedCenter, -1 / 16, tolerance) &&
      nclose(linked.read().positions[0]!, 3 / 16, tolerance) &&
      nclose(prescribed.read().positions[0]!, 1 / 4, tolerance),
  );

  const external: ReturnType<typeof AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries> =
    AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(
      { ...domain, colliders: [] },
      null,
      ["striker"],
    );
  for (const [centerZ, momentY] of [
    [1 / 4, 1 / 8],
    [-1 / 4, -1 / 8],
  ] as const) {
    const run: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration = external(
      initial,
    );
    let result: readonly IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse[] = [];
    run.advance(boundary(1, -3 / 16, 1, centerZ), {
      step: (): void => {},
      capsuleSpatialImpulses: (_step, impulses): void => {
        result = impulses;
      },
    });
    const hit: IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse | undefined = result[0];
    TestValidator.predicate(
      `capsule center at z = ${centerZ} m gives the expected world angular impulse`,
      result.length === 1 && hit?.id === "striker" &&
        vclose(hit.impulse, { x: -1 / 2, y: 0, z: 0 }, tolerance) &&
        vclose(hit.angularImpulse, { x: 0, y: momentY, z: 0 }, tolerance),
    );
    TestValidator.predicate(
      "moving the capsule axially preserves its projection onto the strip",
      nclose(run.read().positions[0]!, 1 / 16, tolerance),
    );
  }

  const preparePair: ReturnType<typeof AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries> =
    AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(
      { ...domain, rest: [0, 0, 0, 1, 0, 0, 0, 0, 1], colliders: [] },
      null,
      ["striker"],
    );
  const pairBoundary = (step: number, x: number): IAutoMovieSoftBodyBoundarySample => {
    const sample: IAutoMovieSoftBodyBoundarySample = boundary(
      step,
      x,
      1,
      1 / 2,
    );
    return { ...sample, anchors: sample.anchors.slice(0, 1) };
  };
  const pair: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration = preparePair(
    pairBoundary(0, -3 / 8),
  );
  let pairImpulses: readonly IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse[] = [];
  pair.advance(pairBoundary(1, -3 / 16), {
    step: (): void => {},
    capsuleSpatialImpulses: (_step, impulses): void => {
      pairImpulses = impulses;
    },
  });
  const pairHit: IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse | undefined = pairImpulses[0];
  TestValidator.predicate(
    "one capsule receives both linear impulses and the sum of their moments",
    pairImpulses.length === 1 && pairHit?.id === "striker" &&
      vclose(pairHit.impulse, { x: -3 / 4, y: 0, z: 0 }, tolerance) &&
      vclose(pairHit.angularImpulse, { x: 0, y: 1 / 8, z: 0 }, tolerance),
  );

  const pinned: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration = external(
    boundary(0, -2),
  );
  let pull: IAutoMovieVector3 | undefined;
  let noContact: boolean = false;
  let noMoment: boolean = false;
  pinned.advance(boundary(1, -2, 9 / 8), {
    step: (_step, _positions, _velocities, loads): void => {
      pull = loads[1];
    },
    capsuleImpulses: (_step, impulses): void => {
      noContact = impulses.length === 0;
    },
    capsuleSpatialImpulses: (_step, impulses): void => {
      noMoment = impulses.length === 0;
    },
  });
  const movedPin: IAutoMovieSoftBodyState = pinned.read();
  TestValidator.predicate(
    "a prescribed pin carries the cloth and separately reports a pull against the move",
    nclose(movedPin.positions[3]!, 9 / 8, tolerance) &&
      nclose(movedPin.velocities[3]!, 0, tolerance) &&
      movedPin.positions[0]! > 0 && pull !== undefined && pull.x < 0 && noContact && noMoment,
  );
}
