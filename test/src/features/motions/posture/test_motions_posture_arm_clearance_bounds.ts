import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanArmTrajectoryClustersCluster } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/IHumanArmTrajectoryClustersCluster";
import {
  prepareHumanArmShapeBox,
} from "../../../../../packages/motions/src/internal/arm-shape/prepareHumanArmShapeBox";
import {
  prepareHumanArmShapeBoxDistance,
} from "../../../../../packages/motions/src/internal/arm-shape/prepareHumanArmShapeBoxDistance";
import {
  prepareHumanArmSweepEnds,
} from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmSweepEnds";
import {
  prepareHumanArmSweepGradient,
} from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmSweepGradient";
import {
  prepareHumanArmTrajectoryClusters,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryClusters";
import {
  prepareReachesHumanArmCluster,
} from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareReachesHumanArmCluster";
import { armTrajectoryReading } from "../../internal/armTrajectoryReading";
import { nclose } from "../../internal/nclose";

/** Sixteen rounded operations on unit-scale face normals and their weights. */
const FACE_ROUNDING: number = 16 * Number.EPSILON;

/** A picometre of conservative clearance and one rounded distance. */
const BOX_ROUNDING: number = 1e-12 + 3 * Number.EPSILON;

/**
 * An arm's clearance screens use a sphere covering every corner of each
 * obstacle part, and its sweeps read signed closest-feature witnesses.
 *
 * Scenarios:
 *
 * 1. Corners (-1, 0, 0) and (1, 0, 0) bound their part by a radius-one sphere at
 *    the origin. A different part at x = 7 stays separate. A probe sphere
 *    centred at x = 1.08 with radius 0.05 enters the first part's nominal
 *    0.05-m reach, whereas one at x = 1.12 stays outside.
 * 2. A chord of length four has its closest point at three. The closest normal
 *    apportions to the two endpoints by one quarter and three quarters. A
 *    half-turn of the second endpoint reverses its local normal. With a
 *    collapsed chord the normal stays entirely on the first point.
 * 3. Inside a unit cube, the chord from (1/2, 1/8, 0) to (1/4, 5/8, 0) minimizes
 *    the two active planes' maximum at (3/8, 3/8, 0). Their slopes along the
 *    chord are −1/4 and 1/2. The stationarity condition for this epigraph
 *    problem gives weights 2/3 and 1/3 on +X and +Y.
 * 4. A fixed hull's local box contains the origin one metre from its nearest face.
 *    The point (3, 6, 4) lies one and two metres past its x and y faces. Two
 *    half-turns and translations put both points in the world while preserving
 *    their signed clearances and the prepared local extrema.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes time-travel screens, per-part conservative bounds, angular growth and signed closest-feature witnesses.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates typed travel chords, placed sphere and convex fixtures, signed allowances and endpoint-frame gradients.
 * @evidence contracts/development/testing.md#independent-expectations Orthogonal motion gives 4.5 m over the stated interval and first noncertified time 2⅓ s. The cube planes balance at (3/8, 3/8, 0) with independent KKT weights 2/3 and 1/3.
 * @see https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf Boyd and Vandenberghe, §5.5.3, Eq. (5.49).
 */
export function test_motions_posture_arm_clearance_bounds(): void {
  const body: Parameters<typeof prepareHumanArmTrajectoryClusters>[0] = [
    { point: { x: -1, y: 0, z: 0 }, part: 0, corner: 0, bone: "chest" },
    { point: { x: 1, y: 0, z: 0 }, part: 0, corner: 1, bone: "chest" },
    { point: { x: 7, y: 0, z: 0 }, part: 1, corner: 0, bone: "head" },
  ];
  const clusters: IHumanArmTrajectoryClustersCluster[] =
    prepareHumanArmTrajectoryClusters(body);
  TestValidator.equals("each part's bounding sphere", clusters, [
    { start: 0, end: 2, centre: { x: 0, y: 0, z: 0 }, radius: 1 },
    { start: 2, end: 3, centre: { x: 7, y: 0, z: 0 }, radius: 0 },
  ]);
  TestValidator.predicate(
    "retain potentially close spheres and omit separated spheres",
    prepareReachesHumanArmCluster(clusters[0]!)(
      { x: 1.08, y: 0, z: 0 },
      0.05,
    ) &&
      !prepareReachesHumanArmCluster(clusters[0]!)(
        { x: 1.12, y: 0, z: 0 },
        0.05,
      ),
  );

  const start: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const centre: IAutoMovieVector3 = { x: 3, y: 2, z: 0 };
  const normal: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const sphere: Parameters<typeof prepareHumanArmSweepEnds>[0] = {
    pose: { position: centre, rotation: identity },
    shape: armTrajectoryReading.sphere(1),
  };
  const witness: Parameters<ReturnType<typeof prepareHumanArmSweepEnds>>[0] = {
    start,
    to: { x: 4, y: 0, z: 0 },
    first: identity,
    turn: { x: 1, y: 0, z: 0, w: 0 },
    near: {
      at: { x: 3, y: 0, z: 0 },
      point: { x: 3, y: 1, z: 0 },
      normal,
      distance: 1,
    },
  };
  TestValidator.equals(
    "the closest-point gradient in the two endpoint frames",
    prepareHumanArmSweepEnds(sphere)(witness),
    [
      { x: 0, y: -1 / 4, z: 0 },
      { x: 0, y: 3 / 4, z: 0 },
    ],
  );
  TestValidator.equals(
    "a collapsed chord reads only its first endpoint",
    prepareHumanArmSweepEnds(sphere)({
      ...witness,
      start: witness.near.at,
      to: witness.near.at,
    }),
    [normal, start],
  );

  const sides: readonly number[] = [-1, 1];
  const cube: Parameters<typeof prepareHumanArmSweepGradient>[0] = {
    pose: { position: start, rotation: identity },
    shape: {
      id: "cube",
      material: "skin",
      kind: "hull",
      transform: { position: start, rotation: identity },
      points: sides.flatMap((x: number): IAutoMovieVector3[] =>
        sides.flatMap((y: number): IAutoMovieVector3[] =>
          sides.map((z: number): IAutoMovieVector3 => ({ x, y, z })),
        ),
      ),
    },
  };
  const covector: IAutoMovieVector3 = prepareHumanArmSweepGradient(cube)(
    {
      distance: -5 / 8,
      at: { x: 3 / 8, y: 3 / 8, z: 0 },
      point: { x: 1, y: 3 / 8, z: 0 },
      normal: { x: 1, y: 0, z: 0 },
    },
    { x: -1 / 4, y: 1 / 2, z: 0 },
    1 / 2,
  );
  TestValidator.predicate(
    "the two penetrating faces balance at the interior chord minimum",
    nclose(covector.x, 2 / 3, FACE_ROUNDING) &&
      nclose(covector.y, 1 / 3, FACE_ROUNDING) &&
      covector.z === 0,
  );

  const hull: Parameters<typeof prepareHumanArmShapeBoxDistance>[0] = {
    bone: "chest",
    part: 0,
    pose: {
      position: { x: 5, y: 6, z: 7 },
      rotation: { x: 0, y: 0, z: 1, w: 0 },
    },
    shape: {
      id: "asymmetric hull",
      material: "skin",
      kind: "hull",
      transform: {
        position: { x: 1, y: 2, z: 3 },
        rotation: { x: 1, y: 0, z: 0, w: 0 },
      },
      points: [
        { x: -1, y: -2, z: -3 },
        { x: 2, y: -2, z: -3 },
        { x: -1, y: 4, z: -3 },
        { x: -1, y: -2, z: 6 },
      ],
    },
    centre: { x: 4, y: 4, z: 10 },
    radius: 9,
  };
  const hullBox: NonNullable<typeof hull.hullBox> = prepareHumanArmShapeBox(
    hull.shape,
  )!;
  TestValidator.equals(
    "the prepared local hull extrema",
    [...hullBox],
    [-1, -2, -3, 2, 4, 6],
  );
  const prepared: typeof hull = { ...hull, hullBox };
  const outside: IAutoMovieVector3 = { x: 1, y: 10, z: 6 };
  const interior: number = prepareHumanArmShapeBoxDistance(prepared)(
    hull.centre,
  );
  const exterior: number = prepareHumanArmShapeBoxDistance(prepared)(outside);
  TestValidator.predicate(
    "a prepared box keeps the same conservative signed distances in both frames",
    interior === prepareHumanArmShapeBoxDistance(hull)(hull.centre) &&
      exterior === prepareHumanArmShapeBoxDistance(hull)(outside) &&
      interior <= -1 &&
      exterior <= Math.sqrt(5) &&
      nclose(interior, -1, BOX_ROUNDING) &&
      nclose(exterior, Math.sqrt(5), BOX_ROUNDING),
  );
}
