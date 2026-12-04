import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Preserve first support and the directed enclosure for dense, flat cores.
 *
 * Scenarios:
 *
 * 1. A 3-4-5 support plane admits exact floor equality and retains its first tie.
 * 2. A vertex whose rounded projection ties can still lower the certified plane.
 * 3. A half-spacing radius gives the exact predecessor at four binades.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the support order, cancellation and binary64 boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification The cases exercise live and fixed public pair readers with dense typed hulls and singleton cores.
 * @evidence contracts/development/testing.md#independent-expectations The plane equation, the first vertex norm and half-spacing subtraction independently determine the endpoints.
 */
export function test_engine_physics_gjk_projection_filter(): void {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const identity: IAutoMovieRigidTransform = {
    position: origin,
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const sphere: IAutoMoviePhysicalShapeSphere = {
    id: "point",
    kind: "sphere",
    material: "fixture",
    radius: 0,
    transform: identity,
  };
  const seed: IAutoMovieVector3 = { x: -3, y: -4, z: 0 };
  // The first two points lie on 3x + 4y = 25. The others alternate
  // duplicates on that plane with vertices strictly behind it.
  const plane: IAutoMovieVector3[] = [
    { x: 7, y: 1, z: 0 },
    { x: 3, y: 4, z: 0 },
  ];
  for (let i: number = 0; i < 32; ++i) {
    const z: number = (i % 8) / 8;
    plane.push({ x: 11, y: -2, z }, { x: 12, y: -2, z });
  }
  // The projected numerator of this closer point rounds back to -25.
  const protruding: IAutoMovieVector3[] = [
    ...plane,
    { x: 3 - 2 ** -51, y: 4, z: 0 },
  ];
  let pointReads: number = 0;
  function hull(points: IAutoMovieVector3[]): IAutoMoviePhysicalShapeHull {
    return {
      id: "plane",
      kind: "hull",
      material: "fixture",
      transform: identity,
      get points(): IAutoMovieVector3[] {
        ++pointReads;
        return points;
      },
    };
  }
  const flush: IAutoMoviePhysicalShapeHull = hull(plane);
  const raised: IAutoMoviePhysicalShapeHull = hull(protruding);
  const profiling: boolean = process.env.AUTOMOVIE_TEST_PROFILE === "1";
  const prepStart: NodeJS.CpuUsage | undefined = profiling
    ? process.cpuUsage()
    : undefined;
  const placePoint = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(
    sphere,
  );
  const placeFlush = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(flush);
  const placeRaised = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(
    raised,
  );
  const exactFloor = AutoMovieEnginePhysics.preparePhysicalShapeGjk(5);
  const openFloor = AutoMovieEnginePhysics.preparePhysicalShapeGjk(0);
  const fixedFlush = AutoMovieEnginePhysics.preparePhysicalShapeGjkPair(
    sphere,
    flush,
    5,
  );
  const fixedRaised = AutoMovieEnginePhysics.preparePhysicalShapeGjkPair(
    sphere,
    raised,
    0,
  );
  const prep: NodeJS.CpuUsage | undefined =
    prepStart === undefined ? undefined : process.cpuUsage(prepStart);
  const readStart: NodeJS.CpuUsage | undefined = profiling
    ? process.cpuUsage()
    : undefined;
  const point: AutoMovieEnginePhysicsGjkTypes.ISolid = placePoint(identity);
  const flushResults: AutoMovieEnginePhysicsGjkTypes.IBound[] = [
    exactFloor(point, placeFlush(identity), seed),
    fixedFlush(identity, identity, seed),
  ];
  const raisedResults: AutoMovieEnginePhysicsGjkTypes.IBound[] = [
    openFloor(point, placeRaised(identity), seed),
    fixedRaised(identity, identity, seed),
  ];
  const elapsed: NodeJS.CpuUsage | undefined =
    readStart === undefined ? undefined : process.cpuUsage(readStart);
  const firstLength: number = Math.sqrt(50);
  for (const result of flushResults)
    TestValidator.predicate(
      "the first tied vertex gives the feasible upper at exact floor equality",
      result.lower === 5 &&
        result.upper >= firstLength &&
        nclose(result.upper, firstLength, 1e-13) &&
        result.axis !== seed &&
        result.axis?.x === -3 &&
        result.axis.y === -4,
    );
  for (const result of raisedResults)
    TestValidator.predicate(
      "the rounded tie keeps the first vertex and includes the closer plane",
      result.lower <= 5 - 2 ** -50 &&
        nclose(result.lower, 5, 1e-13) &&
        result.upper >= firstLength &&
        nclose(result.upper, firstLength, 1e-13),
    );
  TestValidator.equals(
    "each hull is read once by each preparation",
    pointReads,
    4,
  );
  if (prep !== undefined && elapsed !== undefined)
    console.log(
      `GJK plane CPU seconds prepare=${(prep.user + prep.system) / 1e6} read=${(elapsed.user + elapsed.system) / 1e6} hullReads=${pointReads} pairSamples=${flushResults.length + raisedResults.length} supportVertices=${2 * (plane.length + protruding.length + 2)}`,
    );

  const read = AutoMovieEnginePhysics.preparePhysicalShapeGjk();
  for (const distance of [2 ** -1020, 2 ** -970, 1, 2 ** 970]) {
    const measured: AutoMovieEnginePhysicsGjkTypes.IBound = read(point, {
      points: [{ x: distance, y: 0, z: 0 }],
      radius: distance * 2 ** -54,
    });
    TestValidator.predicate(
      "the exact signed distance lies midway between adjacent values",
      measured.lower === distance - distance * 2 ** -53 &&
        measured.upper === distance &&
        measured.axis?.x !== undefined &&
        measured.axis.x < 0,
    );
  }
}
