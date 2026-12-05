import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { Lying as HoldInfantCrookLying } from "./hold-infant-crook/Lying";
import type { ICrook as IHoldInfantCrookCrook } from "./hold-infant-crook/ICrook";
import { UP as HOLD_INFANT_CROOK_DATA_UP } from "./hold-infant-crook-data/UP";
import { FLEXION as HOLD_INFANT_CROOK_DATA_FLEXION } from "./hold-infant-crook-data/FLEXION";
import { ACROSS as HOLD_INFANT_CROOK_DATA_ACROSS } from "./hold-infant-crook-data/ACROSS";
import { RISE as HOLD_INFANT_CROOK_RISE } from "./hold-infant-crook/RISE";

/*
 * Prepare the cradling arm of a hold.
 * Parameter body: The body.
 * Parameter side: The holding arm.
 * Parameter hold: The hold.
 * Returns: The reader of the elbow and the wrist by the holding shoulder's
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
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
  const lower: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftLowerArm
      : AutoMovieEngineBoneIndex.rightLowerArm;
  const wristBone: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  function length(from: number, to: number): number {
    return AutoMovieEngineVector3.distance(body.rest[from]!, body.rest[to]!);
  }
  function radians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }
  const hangs: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    HOLD_INFANT_CROOK_DATA_UP,
    -Math.cos(radians(HOLD_INFANT_CROOK_DATA_FLEXION)),
  );
  const flexed: number = Math.sin(radians(HOLD_INFANT_CROOK_DATA_FLEXION));
  const arm: number = length(upper, lower);
  const turned: number = -Math.cos(radians(HOLD_INFANT_CROOK_DATA_ACROSS));
  const ahead: number = Math.sin(radians(HOLD_INFANT_CROOK_DATA_ACROSS));
  const along: number = Math.cos(radians(HOLD_INFANT_CROOK_RISE[hold]));
  const risen: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    HOLD_INFANT_CROOK_DATA_UP,
    -Math.sin(radians(HOLD_INFANT_CROOK_RISE[hold])),
  );
  const forearm: number = length(lower, wristBone);
  return (
    shoulder: IAutoMovieVector3,
    forward: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): IHoldInfantCrookCrook => {
    const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulder,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          hangs,
          AutoMovieEngineVector3.scale(forward, flexed),
        ),
        arm,
      ),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(toward, turned),
      AutoMovieEngineVector3.scale(forward, ahead),
    );
    return {
      elbow,
      wrist: AutoMovieEngineVector3.add(
        elbow,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(across, along),
            risen,
          ),
          forearm,
        ),
      ),
    };
  };
}
