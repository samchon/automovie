import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

/**
 * A place on the closed lid of one eye, where its lashes are.
 *
 * It rides the head and not the look of the eye. Its +Y leaves the skin and its +Z goes up
 * the head, as the places of the face do.
 *
 * @param side The eye.
 * @param across Metres along the lid from its middle, toward the temple; toward the nose below 0.
 * @returns The place, read live.
 * @todo Waits for a named place of the body on the lid and the lash line. Then that place
 *   replaces the middle of the eye and the authored distance ahead of it.
 */
export function eyelid(
  side: AutoMovieHumanSide,
  across: number = 0,
): IAutoMovieMotionFrameTargetProportional {
  const eye: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: side === "left" ? "leftEye" : "rightEye",
  };
  return {
    type: "proportional",
    of: { type: "link", link: "head" },
    axes: "of",
    x: { from: eye, metres: side === "left" ? across : -across },
    y: { from: eye },
    z: { from: eye, metres: eyelid.AHEAD },
    facing: { y: { x: 0, y: 0, z: 1 }, z: { x: 0, y: 1, z: 0 }, exact: "y" },
  };
}

/** Companions of {@link eyelid}. */
export namespace eyelid {
  /** Metres from the middle of an eye to its lid. An authored choice near an eyeball's radius. */
  export const AHEAD: number = 0.012;

  /** Metres from the middle of a lid to either corner. An authored choice. */
  export const CORNER: number = 0.012;
}
