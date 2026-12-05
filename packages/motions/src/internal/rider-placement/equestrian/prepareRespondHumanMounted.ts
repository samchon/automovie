import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../body-kinematics/readHumanBone";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { addHumanSpineFlexion } from "../mount-transfers/addHumanSpineFlexion";
import { prepareHumanMountRiderLean } from "../mount-transfers/prepareHumanMountRiderLean";

/**
 * A mounted rider's seat response to the carrier's own pitch and roll: the
 * trunk leans against the carrier's turn away from its attitude when the
 * performance began, so the rider leans forward while the horse rears and back
 * while it bucks, and bends against a roll; it also leans into the carrier's
 * surge, forward as a horse bolts and back as it pulls up. The share is the
 * author's (`IAutoMovieMotionHumanMounted.respond`); 1 keeps the trunk's
 * inclination in space as it was.
 *
 * The turn is read as the carrier's pitch and roll in the posture convention
 * (`humanPostureHeadingAngles`) of its rotation now against its rotation at
 * the start, and spread over the spine and the chest, six and four tenths, each
 * held within its own range of motion (`getConstraint`).
 * Parameter body: The body.
 * Returns: The posture with its trunk joints leant against the turn, for:
 * - posture: The posture in the carrier's frame.
 * - start: The carrier's rotation when the performance began.
 * - now: The carrier's rotation now.
 * - share: How much of the turn the trunk cancels, 0 to 1.
 * - grips: Where the holding hands' contacts are now, in the carrier frame: the
 *   trunk leans forward as far as brings them in reach after the response
 *   (`HumanMountRider.lean`).
 * - surge: The carrier's forward acceleration, metres per second squared
 *   (`HumanMountedFrame.surge`): the trunk leans forward into a surge and back
 *   against a pull-up, by the angle whose tangent is the acceleration over
 *   gravity, so the felt vertical stays along it.
 * - reach: How much of the forward lean that brings the holding hands in reach
 *   the trunk takes, 0 to 1; all of it when absent.
 */
export function prepareRespondHumanMounted(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  start: IAutoMovieQuaternion,
  now: IAutoMovieQuaternion,
  share: number,
  grips: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  surge: number,
  reach?: number,
) => IAutoMovieMotionHumanPosture {
  // Each joint's own range of motion, which no second changes.
  const spine: ReturnType<typeof AutoMovieEngineKinematics.getConstraint> =
    AutoMovieEngineKinematics.getConstraint(
      "spine",
      readHumanBone(body, "spine")?.constraint ?? null,
    );
  const chest: ReturnType<typeof AutoMovieEngineKinematics.getConstraint> =
    AutoMovieEngineKinematics.getConstraint(
      "chest",
      readHumanBone(body, "chest")?.constraint ?? null,
    );
  const spineFlexion: (value: number) => number = prepareClamp(spine?.flexion);
  const spineAbduction: (value: number) => number = prepareClamp(
    spine?.abduction,
  );
  const chestFlexion: (value: number) => number = prepareClamp(chest?.flexion);
  const chestAbduction: (value: number) => number = prepareClamp(
    chest?.abduction,
  );
  const reachLean: ReturnType<typeof prepareHumanMountRiderLean> =
    prepareHumanMountRiderLean(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    start: IAutoMovieQuaternion,
    now: IAutoMovieQuaternion,
    share: number,
    grips: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
    surge: number,
    reach: number = 1,
  ): IAutoMovieMotionHumanPosture => {
    if (share === 0) return posture;
    // Leaning with a surge by the angle whose tangent is the acceleration over gravity keeps the trunk along the felt vertical.
    const lean: number = (Math.atan2(surge, GRAVITY) * 180) / Math.PI;
    const turn: Pick<IAutoMovieMotionHumanPosture, RespondHumanMountedTurn> =
      humanPostureHeadingAngles(
        AutoMovieEngineQuaternion.multiply(
          now,
          AutoMovieEngineQuaternion.inverse(start),
        ),
      );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    // The trunk joints share the response, and each one's share of it.
    const was: readonly [number, number, number] = joints.spine ?? [0, 0, 0];
    joints.spine = [
      spineFlexion(was[0] + share * SPINE * (lean - turn.pitch)),
      spineAbduction(was[1] - share * SPINE * turn.roll),
      was[2],
    ];
    const upper: readonly [number, number, number] = joints.chest ?? [0, 0, 0];
    joints.chest = [
      chestFlexion(upper[0] + share * CHEST * (lean - turn.pitch)),
      chestAbduction(upper[1] - share * CHEST * turn.roll),
      upper[2],
    ];
    const leant: IAutoMovieMotionHumanPosture = { ...posture, joints };
    return reach === 0
      ? leant
      : addHumanSpineFlexion(leant, reach * reachLean(leant, grips));
  };
}
/**
 * Standard gravity, metres per second squared.
 */
const GRAVITY: number = 9.80665;

/**
 * The spine's and the chest's shares of the response.
 */
const SPINE: number = 0.6;
const CHEST: number = 0.4;

/**
 * The alternatives of `RespondHumanMountedTurn`'s site.
 */
type RespondHumanMountedTurn = "yaw" | "pitch" | "roll";

/**
 * A joint range of the engine's constraint table.
 */
type Range = NonNullable<ReturnType<typeof AutoMovieEngineKinematics.getConstraint>>["flexion"];

/**
 * A value held within a range; unchanged where the joint has none.
 */
function prepareClamp(range: Range | undefined): (value: number) => number {
  return range === null || range === undefined
    ? (value: number): number => value
    : (value: number): number => Math.max(range.min, Math.min(range.max, value));
}
