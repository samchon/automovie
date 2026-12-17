import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTargetGrid,
} from "@automovie/interface";

/**
 * A height name as a share of the stature.
 * Parameter body: The body.
 * Returns: The reader of the share of the stature from the height's name.
 */
export function prepareHumanTargetGridHeight(
  body: {
    measure: Pick<
      IAutoMovieMotionHumanBody["measure"],
      | "stature"
      | "hipHeight"
      | "thigh"
      | "waistHeight"
      | "chestHeight"
      | "shoulderHeight"
      | "neckHeight"
      | "eyeHeight"
      | "upperArm"
      | "forearm"
    >;
  },
): (name: IAutoMovieMotionHumanTargetGrid.Height) => number {
  const m = body.measure;
  return (name: IAutoMovieMotionHumanTargetGrid.Height): number => {
    switch (name) {
      case "floor":
        return 0;
      case "knee":
        return (m.hipHeight - m.thigh) / m.stature;
      case "hip":
        return m.hipHeight / m.stature;
      case "waist":
        return m.waistHeight / m.stature;
      case "chest":
        return m.chestHeight / m.stature;
      case "shoulder":
        return m.shoulderHeight / m.stature;
      case "neck":
        return m.neckHeight / m.stature;
      case "eye":
        return m.eyeHeight / m.stature;
      case "crown":
        return 1;
      case "overhead":
        return (
          (m.shoulderHeight +
            HUMAN_TARGET_GRID_OVERHEAD * (m.upperArm +
            m.forearm)) /
            m.stature
        );
    }
  };
}

/**
 * How far above the shoulder a hand raised overhead stands, as a share of the
 * arm (provisional: the arm nearly straight, from the `raiseHand` and `cheer`
 * gestures, checked by their "hand above the head" verdicts).
 */
const HUMAN_TARGET_GRID_OVERHEAD: number = 0.92;
