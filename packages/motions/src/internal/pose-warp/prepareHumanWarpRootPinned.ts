import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/**
 * Prepare the contact windows beneath that bear or are planted as a window
 * opens. Returns whether one pins a limb: its foot or hand, or its lower
 * segment.
 */
export function prepareHumanWarpRootPinned(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
  start: number,
  duration: number,
): (limb: AutoMovieHumanLimb) => boolean {
  const ratio: number = start / duration;
  const held: readonly IAutoMovieMotionHumanPreparedContact[] = parts.flatMap(
    (
      part: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedContact[] =>
      part.contacts.filter(
        (window: IAutoMovieMotionHumanPreparedContact): boolean =>
          window.kind !== "grip" &&
          window.kind !== "strike" &&
          window.start <= ratio &&
          ratio < window.end,
      ),
  );
  return (limb: AutoMovieHumanLimb): boolean => {
    const arm: boolean = limb === "leftArm" || limb === "rightArm";
    const left: boolean = limb === "leftArm" || limb === "leftLeg";
    const end: IAutoMovieMotionHumanPreparedContact["part"] = arm
      ? left
        ? "leftHand"
        : "rightHand"
      : left
        ? "leftFoot"
        : "rightFoot";
    const lower: IAutoMovieMotionHumanPreparedContact["part"] = arm
      ? left
        ? "leftLowerArm"
        : "rightLowerArm"
      : left
        ? "leftLowerLeg"
        : "rightLowerLeg";
    return held.some(
      ({ part }: IAutoMovieMotionHumanPreparedContact): boolean =>
        part === end || part === lower,
    );
  };
}
