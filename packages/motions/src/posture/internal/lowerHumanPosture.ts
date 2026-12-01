import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HUMAN_POSTURE_KNEE } from "./HUMAN_POSTURE_KNEE";
import { lowerHumanPostureToPlants } from "./lowerHumanPostureToPlants";
import { prepareHumanPostureShort } from "./prepareHumanPostureShort";

/*
 * A posture with its root lowered along gravity to the highest height at which
 * every planted leg reaches its goal with at least `knee` degrees of knee
 * flexion: a standing body bends its knees rather than letting a foot leave its
 * plant, the root adjustment of footskate cleanup (Kovar, Schreiner and
 * Gleicher 2002). The hip joints are read from the posture's root, heading and
 * trunk joints, so a turned or listed pelvis counts. A leg whose goal lies
 * horizontally beyond its reach cannot be helped by lowering and is left to the
 * audits. For repeated lowering of one body, use `prepareLowerHumanPosture`.
 * Parameter body: The performer's body.
 * Parameter posture: The posture; legs with `planted` goals are kept reachable.
 * Parameter knee: The least knee flexion, degrees; a planted leg's
 * (`HUMAN_POSTURE_KNEE`) when absent.
 * Parameter resolution: Optional exact FK reader or lazy supplier borrowed from
 * this synchronous person evaluation; never requested without an actual
 * planted-leg read.
 * Parameter step: The hip's largest vertical step a frame of the audit's rate in
 * the motion this posture is read from, metres (its law's planned hip
 * trajectory); given, the reach is eased over the soft band that step asks
 * (`solveHumanPostureReach`), so the knee straightens continuously; absent,
 * the reach is hard.
 * Returns: The posture, its root lowered when needed.
 */
export function lowerHumanPosture(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  knee: number = HUMAN_POSTURE_KNEE,
  resolution?: IAutoMoviePoseResolution.ISource,
  step?: number,
): IAutoMovieMotionHumanPosture {
  return lowerHumanPostureToPlants(
    body,
    posture,
    prepareHumanPostureShort(body, knee, step),
    resolution,
  );
}
