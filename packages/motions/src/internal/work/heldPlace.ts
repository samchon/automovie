import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHandPlace } from "../gesture/IHandPlace";
import { handPlace } from "../gesture/handPlace";

/**
 * The frame of a held prop's site at a place stated for the hand that holds it.
 *
 * Mirroring a frame turns its handedness, so the right hand's +Z is the mirrored one
 * turned about. The site's +X, such as the length of a rod, is then the mirror image of
 * the left hand's.
 *
 * @param side The hand that holds the prop.
 * @param place Where the site is and which way it looks in the left hand.
 */
export function heldPlace(
  side: AutoMovieHumanSide,
  place: heldPlace.IPlace,
): IAutoMovieMotionFrameTargetProportional {
  const { y, z, ...position } = place;
  return handPlace(side, {
    ...position,
    palm: y,
    fingers: side === "left" ? z : { x: -z.x, y: -z.y, z: -z.z },
  });
}

/** Companion types of {@link heldPlace}. */
export namespace heldPlace {
  /** A place of a site, measured like that of a hand. */
  export interface IPlace extends Omit<IHandPlace, "fingers" | "palm"> {
    /** Where the site's +Y points in the left hand, as near as `z` allows. */
    readonly y: IAutoMovieVector3;

    /** Where the site's +Z points in the left hand. */
    readonly z: IAutoMovieVector3;
  }
}
