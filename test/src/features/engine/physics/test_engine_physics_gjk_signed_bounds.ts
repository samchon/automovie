import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Distinguish signed clearance, exact touch, and feasible overlap proofs.
 *
 * Scenarios:
 *
 * 1. Sphere pairs exercise all three signs and a negative floor at equality.
 * 2. Tiny positive core gaps survive the near-zero stop and extreme seed scales.
 * 3. Coincident boxes, touching faces and thin separated cores keep valid bounds.
 * 4. Fixed offsets survive common translation and represented quaternion scaling.
 * 5. Invalid geometry, poses and floors yield an unresolved interval.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios distinguish signs, equality, placement models and admission failures.
 * @evidence contracts/development/testing.md#behavioral-verification The live and fixed pair readers exercise ordered solids through the exported Physics namespace.
 * @evidence contracts/development/testing.md#independent-expectations Sphere centre distances minus radii and axial polyhedral extents give independent signed values.
 */
export function test_engine_physics_gjk_signed_bounds(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const axial: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const identity: IAutoMovieRigidTransform = at(zero);
  const a: IAutoMoviePhysicalShapeSphere = sphere(0.25);
  const b: IAutoMoviePhysicalShapeSphere = sphere(0.5);
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: a.material,
    kind: "box",
    halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    transform: identity,
  };
  const near: number = 2 ** -44;
  const panel: IAutoMoviePhysicalShape = {
    id: "panel",
    material: a.material,
    kind: "hull",
    points: [
      { x: 0, y: -0.5, z: -0.5 },
      { x: 0, y: -0.5, z: 0.5 },
      { x: 0, y: 0.5, z: -0.5 },
      { x: 0, y: 0.5, z: 0.5 },
    ],
    transform: identity,
  };
  for (const placed of [false, true]) {
    for (const [position, signed] of [
      [-2, 1.25],
      [-0.75, 0],
      [-0.5, -0.25],
      [0, -0.75],
    ] as const) {
      const bounds: AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds = read(
        a,
        b,
      );
      for (const seed of [undefined, { x: 0, y: 1, z: 0 }]) {
        const result: AutoMovieEnginePhysicsGjkTypes.IBound = bounds(
          identity,
          at({ x: 0, y: position, z: 0 }),
          seed,
        );
        TestValidator.predicate(
          "axial spheres enclose their exact signed value",
          result.lower === signed &&
            result.upper === signed &&
            signed > 0 === (result.axis !== undefined),
        );
      }
    }
    const equality: AutoMovieEnginePhysicsGjkTypes.IBound = read(
      a,
      b,
      -0.25,
    )(identity, at({ x: 0, y: -0.5, z: 0 }));
    TestValidator.predicate(
      "penetration at the negative floor keeps it",
      equality.lower === -0.25,
    );

    const tinyPose: IAutoMovieRigidTransform = at({ x: near, y: 0, z: 0 });
    const tinyOverlap: AutoMovieEnginePhysicsGjkTypes.IBound = read(a, a)(
      identity,
      tinyPose,
    );
    TestValidator.predicate(
      "a nonzero singleton difference keeps its feasible upper endpoint",
      tinyOverlap.upper === near - 0.5 && tinyOverlap.axis === undefined,
    );
    const tiny: IAutoMoviePhysicalShapeSphere = sphere(2 ** -46);
    for (const scale of [Number.MIN_VALUE, Number.MAX_VALUE]) {
      const clear: AutoMovieEnginePhysicsGjkTypes.IBound = read(
        tiny,
        tiny,
        2 ** -45,
      )(identity, tinyPose, { x: -scale, y: 0, z: 0 });
      TestValidator.predicate(
        "an extreme finite seed certifies tiny positive clearance",
        clear.lower === 2 ** -45 &&
          clear.upper === 2 ** -45 &&
          clear.axis !== undefined &&
          clear.axis.x < 0,
      );
    }

    const interior: AutoMovieEnginePhysicsGjkTypes.IBound = read(box, box)(
      identity,
      identity,
    );
    TestValidator.predicate(
      "coincident boxes prove only a nonpositive upper",
      interior.lower === -Infinity &&
        interior.upper === 0 &&
        interior.axis === undefined,
    );
    const touch: AutoMovieEnginePhysicsGjkTypes.IBound = read(box, box, 0)(
      identity,
      at({ x: 1, y: 0, z: 0 }),
      axial,
    );
    TestValidator.predicate(
      "a through-origin support plane proves face touch",
      touch.lower === 0 && touch.upper === 0 && touch.axis === undefined,
    );
    const thin: AutoMovieEnginePhysicsGjkTypes.IBound = read(panel, panel)(
      identity,
      tinyPose,
    );
    TestValidator.predicate(
      "a degenerate simplex preserves the tiny positive gap",
      thin.lower <= near &&
        thin.upper >= near &&
        nclose(thin.upper, near, 1e-25),
    );

    function read(
      first: IAutoMoviePhysicalShape,
      second: IAutoMoviePhysicalShape,
      floor?: number,
    ): AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds {
      if (placed)
        return AutoMovieEnginePhysics.preparePhysicalShapeGjkPair(
          first,
          second,
          floor,
        );
      const prepare = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid;
      const firstSolid = prepare(first);
      const secondSolid = prepare(second);
      const live = AutoMovieEnginePhysics.preparePhysicalShapeGjk(floor);
      return (aPose, bPose, seed) =>
        live(firstSolid(aPose), secondSolid(bPose), seed);
    }
  }

  const shifted: IAutoMoviePhysicalShapeSphere = sphere(0.5, {
    x: 2,
    y: 0,
    z: 0,
  });
  const fixed: AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds =
    AutoMovieEnginePhysics.preparePhysicalShapeGjkPair(a, shifted);
  const far: IAutoMovieRigidTransform = at({ x: 2 ** 54, y: 0, z: 0 });
  shifted.transform.position.x = 4;
  const translated: AutoMovieEnginePhysicsGjkTypes.IBound = fixed(far, far);
  TestValidator.predicate(
    "a fixed reader owns its local offsets before common translation",
    translated.lower === 1.25 && translated.upper === 1.25,
  );
  const live = AutoMovieEnginePhysics.preparePhysicalShapeGjk();
  const rounded: AutoMovieEnginePhysicsGjkTypes.IBound = live(
    { points: [far.position], radius: 0.25 },
    { points: [far.position], radius: 0.5 },
  );
  TestValidator.predicate(
    "identical represented live centres actually overlap",
    rounded.lower === -0.75 && rounded.upper === -0.75,
  );

  const component: number = Math.SQRT1_2 * (1 + 2 ** -23);
  const rotated: IAutoMovieRigidTransform = {
    ...far,
    rotation: { x: 0, y: 0, z: component, w: component },
  };
  const turn: AutoMovieEnginePhysicsGjkTypes.IBound = fixed(rotated, rotated);
  TestValidator.predicate(
    "equal quaternion components give a rigid quarter turn around Z",
    turn.lower <= 1.25 &&
      turn.upper >= 1.25 &&
      nclose(turn.lower, 1.25, 1e-12) &&
      nclose(turn.upper, 1.25, 1e-12),
  );

  const empty: AutoMovieEnginePhysicsGjkTypes.ISolid = {
    points: [],
    radius: 0,
  };
  const good: AutoMovieEnginePhysicsGjkTypes.ISolid = {
    points: [zero],
    radius: 0,
  };
  for (const invalid of [
    live(empty, good),
    live({ ...good, radius: -1 }, good),
    live({ ...good, points: [{ ...zero, x: NaN }] }, good),
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(Infinity)(good, good),
    fixed({ ...identity, rotation: { x: 0, y: 0, z: 0, w: 0 } }, identity),
  ]) {
    TestValidator.predicate(
      "invalid input yields the unresolved sentinel",
      invalid.lower === -Infinity &&
        invalid.upper === Infinity &&
        invalid.axis === undefined,
    );
  }

  function sphere(
    radius: number,
    position: IAutoMovieVector3 = zero,
  ): IAutoMoviePhysicalShapeSphere {
    return {
      id: "sphere",
      material: "fixture",
      kind: "sphere",
      radius,
      transform: at(position),
    };
  }
}

function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
