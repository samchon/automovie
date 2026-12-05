import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import type { IHumanMountedSeatsPart } from "./HumanMountedSeats";

/**
 * The contact window a figure's supporting part holds on the carrier: a grip
 * for a hand, a plant for a sole (on its stirrup's own frame when one is
 * named), a knee bearing on its region, the right thigh bearing over its
 * bar.
 * Parameter part: The supporting part.
 * Parameter on: The carrier's subject id.
 * Parameter point: The carrier's point the part rests on, when the figure names
 * one.
 * Returns: The window over the whole performance, which the clock then cuts.
 */
export function humanMountedPathsWindow(
  part: IHumanMountedSeatsPart,
  on: string,
  point?: string,
): IAutoMovieMotionHumanContactWindow {
  const support: IAutoMovieMotionHumanContactWindow["support"] = {
    kind: "prop",
    subject: on,
  };
  if (part === "leftHand" || part === "rightHand")
    return { part, kind: "grip", start: 0, end: 1, support };
  // A sole on a named stirrup rides the stirrup's own frame, which swings
  // on the moving horse, not the horse's; the ball is what bears on the
  // tread, the point a leg aid turns the foot about, so it is the contact.
  if (part === "leftFoot" || part === "rightFoot")
    return {
      part,
      kind: "plant",
      start: 0,
      end: 1,
      support:
        point === undefined ? support : { kind: "prop", subject: on, point },
      socket: "ball",
    };
  if (part === "leftKnee")
    return {
      part: "leftLowerLeg",
      kind: "bear",
      start: 0,
      end: 1,
      support,
      region: "kneeLeft",
    };
  if (part === "rightKnee")
    return {
      part: "rightLowerLeg",
      kind: "bear",
      start: 0,
      end: 1,
      support,
      region: "kneeRight",
    };
  return { part: "rightUpperLeg", kind: "bear", start: 0, end: 1, support };
}
