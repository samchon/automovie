import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoalAxisRange,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { halfBreadth as humanHandHalfBreadth } from "../hand-placement/human-hand/halfBreadth";
import { humanPalmOnSphereResolutionOf } from "./humanPalmOnSphereResolutionOf";

/*
 * A palm laid on a sphere (a ball the hand pushes, presses or catches): the
 * contact point anywhere on the sphere's surface within a band about the
 * law's preferred one, the palm's normal the sphere's normal there, so the
 * palm presses the ball through its centre wherever it lies, and the fingers
 * carried round with it. The law states only its preferred place; the arm
 * planner chooses within the band (`IAutoMovieHumanLimbGoal.family`).
 *
 * The sphere is read from the place: its surface passes through the place's
 * point and its centre lies a radius along the place's facing, the hand
 * surface's normal into the ball. The contact point moves by two turns of
 * its direction from the centre, about two axes square to it: by default the
 * first across the fingers (the contact rolls toward or away from the
 * fingertips) and the second along them (the contact rolls to the hand's
 * sides), or about the axes a law names. Each turn's band runs both ways to
 * the turn at which the palm, a half breadth either side of its centre
 * (`HumanHand.halfBreadth`), still covers the law's preferred
 * point: sin(band) = e / r. It is resolved to the turn that moves the
 * contact the model's millimetre (`HUMAN_ARM_TRAJECTORY_TOLERANCE`) over
 * the sphere's radius.
 */

/**
 * The contact's two turns as family axes, degrees, each both ways to the
 * palm's covering band.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter radius: The sphere's radius, metres.
 * Returns: The two axes, or none for a hand without a solid to measure.
 */
export function humanPalmOnSphereAxes(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  radius: number,
): IAutoMovieHumanLimbGoalAxisRange[] {
  const half: number | undefined = humanHandHalfBreadth(body, side);
  if (half === undefined) return [];
  const band: number = (Math.asin(Math.min(1, half / radius)) * 180) / Math.PI;
  const resolution: number = humanPalmOnSphereResolutionOf(radius);
  return [
    { from: 0, to: band, resolution, unit: "deg", symmetric: true },
    { from: 0, to: band, resolution, unit: "deg", symmetric: true },
  ];
}
