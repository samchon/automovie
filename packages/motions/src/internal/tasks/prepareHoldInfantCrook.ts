import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../reference-frames/UP";
import { ACROSS as HOLD_INFANT_CROOK_DATA_ACROSS } from "./hold-infant-crook-data/ACROSS";
import { FLEXION as HOLD_INFANT_CROOK_DATA_FLEXION } from "./hold-infant-crook-data/FLEXION";
import type { ICrook as IHoldInfantCrookCrook } from "./hold-infant-crook/ICrook";
import type { Lying as HoldInfantCrookLying } from "./hold-infant-crook/Lying";
import { RISE as HOLD_INFANT_CROOK_RISE } from "./hold-infant-crook/RISE";

/**
 * Prepare the cradling arm of a hold.
 * @param body The body.
 * @param side The holding arm.
 * @param hold The hold.
 * @returns The reader of the elbow and the wrist by the holding shoulder's
 * joint (world metres), the body's level forward (unit) and the level unit
 * toward the holding side.
 */
export function prepareHoldInfantCrook(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  hold: HoldInfantCrookLying,
): (
  shoulder: IAutoMovieVector3,
  forward: IAutoMovieVector3,
  toward: IAutoMovieVector3,
) => IHoldInfantCrookCrook {
  const upper: number =
    side === "left"
      ? AutoMovieCoreBoneIndex.leftUpperArm
      : AutoMovieCoreBoneIndex.rightUpperArm;
  const lower: number =
    side === "left"
      ? AutoMovieCoreBoneIndex.leftLowerArm
      : AutoMovieCoreBoneIndex.rightLowerArm;
  const wristBone: number =
    side === "left"
      ? AutoMovieCoreBoneIndex.leftHand
      : AutoMovieCoreBoneIndex.rightHand;
  function length(from: number, to: number): number {
    return AutoMovieCoreVector3.distance(body.rest[from]!, body.rest[to]!);
  }
  function radians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }
  const hangs: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    UP,
    -Math.cos(radians(HOLD_INFANT_CROOK_DATA_FLEXION)),
  );
  const flexed: number = Math.sin(radians(HOLD_INFANT_CROOK_DATA_FLEXION));
  const arm: number = length(upper, lower);
  const turned: number = -Math.cos(radians(HOLD_INFANT_CROOK_DATA_ACROSS));
  const ahead: number = Math.sin(radians(HOLD_INFANT_CROOK_DATA_ACROSS));
  const along: number = Math.cos(radians(HOLD_INFANT_CROOK_RISE[hold]));
  const risen: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    UP,
    -Math.sin(radians(HOLD_INFANT_CROOK_RISE[hold])),
  );
  const forearm: number = length(lower, wristBone);
  return (
    shoulder: IAutoMovieVector3,
    forward: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): IHoldInfantCrookCrook => {
    const elbow: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      shoulder,
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.add(
          hangs,
          AutoMovieCoreVector3.scale(forward, flexed),
        ),
        arm,
      ),
    );
    const across: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.scale(toward, turned),
      AutoMovieCoreVector3.scale(forward, ahead),
    );
    return {
      elbow,
      wrist: AutoMovieCoreVector3.add(
        elbow,
        AutoMovieCoreVector3.scale(
          AutoMovieCoreVector3.add(
            AutoMovieCoreVector3.scale(across, along),
            risen,
          ),
          forearm,
        ),
      ),
    };
  };
}
