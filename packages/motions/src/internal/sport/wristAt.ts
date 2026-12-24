import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

/**
 * The frame of a hand whose palm meets a frame, by the performer's own hand.
 *
 * @param side The hand.
 * @param palm The palm's frame there.
 * @returns The frame of the hand's joint.
 */
export function wristAt(
  side: AutoMovieHumanSide,
  palm: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionFrameTarget {
  const carrier = side === "left" ? "leftHand" : "rightHand";
  return {
    type: "kept",
    of: { type: "place", name: "restSite", site: carrier, carrier },
    from: {
      type: "place",
      name: "restSite",
      site: side === "left" ? "palmLeft" : "palmRight",
      carrier,
    },
    to: palm,
  };
}
