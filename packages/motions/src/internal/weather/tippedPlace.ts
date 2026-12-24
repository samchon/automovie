import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import type { IHandPlace } from "../gesture/IHandPlace";
import { handPlace } from "../gesture/handPlace";

/**
 * An upright rod in one hand, its grip at a place and its top tipped along an azimuth.
 *
 * The grip's +Z runs up the rod and its +Y looks back at the body. The tip turns the rod
 * about its grip and leaves the way the hand closes round it as it was.
 */
export function tippedPlace(
  props: tippedPlace.IProps,
): IAutoMovieMotionFrameTarget {
  const { side, at, tip } = props;
  const upright = handPlace(side, {
    ...at,
    fingers: { x: 0, y: 1, z: 0 },
    palm: { x: 0, y: 0, z: -1 },
  });
  if (tip === undefined) return upright;
  const { facing, ...level } = upright;
  return {
    type: "proportional",
    of: {
      type: "proportional",
      of: { ...level, yaw: tip.azimuth, pitch: tip.degrees },
      axes: "of",
      yaw: -tip.azimuth,
    },
    axes: "of",
    ...(facing === undefined ? {} : { facing }),
  };
}

/** Companion types of {@link tippedPlace}. */
export namespace tippedPlace {
  /** A lean of the rod from upright. */
  export interface ITip {
    /** Degrees from the body's facing to where the top goes, positive to its left. */
    readonly azimuth: number;

    /** Degrees from upright. */
    readonly degrees: number;
  }

  export interface IProps {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** Where the grip is. */
    readonly at: Omit<IHandPlace, "fingers" | "palm">;

    /** Where the top leans; upright when absent. */
    readonly tip?: ITip;
  }
}
