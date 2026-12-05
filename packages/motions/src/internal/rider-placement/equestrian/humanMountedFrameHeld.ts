import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";
import { prepareHumanMountedFrameContact } from "./prepareHumanMountedFrameContact";

/**
 * The hands the entry already holds on the first figure's contacts: each
 * whose arm goal lies in the world within a hand's length of the contact it
 * is to hold, as a ride's held reins do.
 * Parameter body: The body.
 * Parameter entry: The entered posture, in the world.
 * Parameter support: The carrier.
 * Parameter first: The first figure.
 * Parameter start: The performance's start, film seconds.
 * Returns: The hands held from the start.
 */
export function humanMountedFrameHeld(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  support: IAutoMovieMotionHumanPropReader,
  first: IAutoMovieMotionHumanMounted.IFigure,
  start: number,
): AutoMovieHumanSide[] {
  const out: AutoMovieHumanSide[] = [];
  for (const side of ["left", "right"] as const) {
    const id: string | undefined =
      side === "left" ? first.supports?.leftHand : first.supports?.rightHand;
    const arm: IAutoMovieMotionHumanPosture["limbs"]["leftArm"] =
      side === "left" ? entry.limbs.leftArm : entry.limbs.rightArm;
    if (
      id !== undefined &&
      arm !== undefined &&
      arm.on === undefined &&
      AutoMovieEngineVector3.distance(
        arm.point,
        prepareHumanMountedFrameContact(support, id)(start),
      ) <= body.measure.hand
    )
      out.push(side);
  }
  return out;
}
