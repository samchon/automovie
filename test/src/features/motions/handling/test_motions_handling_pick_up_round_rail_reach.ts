import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { FamilyCaseKit } from "../../../../../packages/motions/src/executable/cases/FamilyCaseKit";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../../../packages/motions/src/internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareFrame as humanHandPrepareFrame } from "../../../../../packages/motions/src/internal/hand-placement/human-hand/prepareFrame";

/**
 * A pick up of a round rail whose untilted grasp the arm can only take with
 * its wrist clamped off the asked attitude takes a grasp the arm meets.
 *
 * Scenarios:
 *
 * 1. Stand beside a carton on a bench, facing along its side rail, and pick
 *    the rail up with the near hand without lifting it: the untilted grasp
 *    asks the hand a turn its forearm and wrist cannot hold.
 * 2. At the grip's closure the rail lies in the palm's plane within the held
 *    attitude's tolerance (`HumanArmTrajectoryTerms.TURN`), whatever the
 *    hand's roll about the rail, and the palm lies on the rail's surface (its
 *    radius from the axis) within the contact tolerance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the clamped untilted grasp and the met grasp the pick up must take instead.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the product's pick up over a stored body, the stock carton and workbench, and reads the displayed hand at the grip's closure.
 * @evidence contracts/development/testing.md#independent-expectations A power grip lays the wrapped bar on the palm, so the rail's axis is square to the palm's normal, a relation a roll about the rail keeps, and the palm lies the bar's radius (half its 36 mm aperture) from the axis; a joint on its range end is legal, so only the grasp's own attitude and place are read, against the planner's turn tolerance and the 1 mm contact tolerance.
 */
export function test_motions_handling_pick_up_round_rail_reach(): void {
  const { body } = FamilyCaseKit.body("m-average");
  const model: ReturnType<typeof AutoMovieArchetypeBox.create> =
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    });
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    model,
    { at: { x: 0, y: BENCH_HEIGHT, z: 0.37 }, yaw: 0 },
  );
  const bench = AutoMovieMotionHumanObject.prop(
    "bench",
    AutoMovieArchetypeTable.create({ kind: "workbench", height: BENCH_HEIGHT }),
    { at: { x: 0, y: 0, z: 0.37 }, yaw: 0, fixed: true },
  );
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "round-rail-reach",
      performers: [
        {
          subject: "carrier",
          body,
          at: { x: -0.57, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [carton, bench],
      composition: AutoMovieMotionHumanChain.subject("carrier")
        .play({
          name: "pickUp",
          anchor: "take",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "carton", handle: "right", hand: "left", lift: 0 },
        })
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.2 },
        }).node,
    });
  const closed: number = film.time({ of: "take", event: "gripClosed" });
  const palm = humanHandPrepareFrame(
    body,
    "left",
    "palm",
  )(film.bones("carrier")(closed));
  const placed: IAutoMovieRigidTransform = film.prop("carton")(closed);
  const rail: IAutoMovieAffordance = model.affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === "right",
  )!;
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    placed.position,
    AutoMovieEngineQuaternion.rotateVector(
      placed.rotation,
      rail.frame.translation,
    ),
  );
  // The carton's round bars run along its depth, its +Z.
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(placed.rotation, {
      x: 0,
      y: 0,
      z: 1,
    }),
  );
  const radius: number = rail.aperture! / 2;
  const off: number =
    (Math.asin(
      Math.min(
        1,
        Math.abs(
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.normalize(palm.normal),
            along,
          ),
        ),
      ),
    ) *
      180) /
    Math.PI;
  TestValidator.predicate(
    `the rail lies in the palm's plane (${off.toFixed(4)} degrees off)`,
    off <= AutoMovieEngineRomTolerance,
  );
  const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    palm.point,
    centre,
  );
  const miss: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.addScaled(
      from,
      along,
      -AutoMovieEngineVector3.dot(from, along),
    ),
  );
  TestValidator.predicate(
    `the palm lies on the rail's surface (${(miss * 1000).toFixed(3)} mm from its axis)`,
    Math.abs(miss - radius) <= HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000,
  );
}

/** The bench's height, metres, as the shared carry stages it. */
const BENCH_HEIGHT: number = 0.9;
