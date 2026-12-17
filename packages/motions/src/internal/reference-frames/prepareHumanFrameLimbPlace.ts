import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanFrameLimbPlacePosture } from "./prepareHumanFrameLimbPlacePosture";
import { prepareHumanPostureSiteFrame } from "./prepareHumanPostureSiteFrame";

/**
 * A limb's own place: the posture so far with that limb hanging from its
 * shoulder or hip (`prepareHumanFrameLimbPlacePosture`), read at the hand's
 * grip socket or the foot's sole socket.
 */
export function prepareHumanFrameLimbPlace(
  context: IAutoMovieMotionHumanActionContext,
  name: "carry" | "hang",
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  carried: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const left: boolean = side === "left";
  const site: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = prepareHumanPostureSiteFrame(
    context.body,
    limb === "arm"
      ? left
        ? "gripLeft"
        : "gripRight"
      : left
        ? "soleLeft"
        : "soleRight",
  );
  // The limb hangs by its joints alone: its goal, if the posture holds one,
  // is dropped.
  const hung: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture =
    prepareHumanFrameLimbPlacePosture(context, name, side, limb, carried);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform =>
    site(hung(posture));
}
