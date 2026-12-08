import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { partOf } from "./partOf";

/**
 * Whether a hand or foot bone bears on the fixture at a ratio of the action. A
 * window that reaches the action's end holds its last instant.
 */
export function prepareBearing(
  windows: readonly IAutoMovieMotionHumanContactWindow[],
  subject: string,
): (bone: AutoMovieHumanoidBone, ratio: number) => boolean {
  const borne: IAutoMovieMotionHumanContactWindow[] = windows.filter(
    ({ support }): boolean =>
      support.kind === "prop" && support.subject === subject,
  );
  return (bone: AutoMovieHumanoidBone, ratio: number): boolean => {
    const part: IAutoMovieMotionHumanContactWindow["part"] | undefined =
      partOf(bone);
    return (
      part !== undefined &&
      borne.some(
        (window): boolean =>
          window.part === part &&
          window.start <= ratio &&
          (ratio < window.end || window.end >= 1),
      )
    );
  };
}
