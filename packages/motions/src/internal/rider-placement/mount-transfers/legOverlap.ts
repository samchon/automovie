import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { HUMAN_BODY_FIT_TOLERANCE } from "../../body-fit/HUMAN_BODY_FIT_TOLERANCE";
import { humanFitExteriorPrepare } from "../../body-fit/exterior/humanFitExteriorPrepare";

export function legOverlap(
  parts: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): boolean {
  const right: IAutoMovieMotionHumanColliders.IExternal[] = parts
    .filter((part) => part.bone.startsWith("right"))
    .map((part) => ({ ...part, subject: "rider", part: part.bone }));
  const left = parts.filter((part) => part.bone.startsWith("left"));
  const overlap = humanFitExteriorPrepare(right, HUMAN_BODY_FIT_TOLERANCE);
  return overlap(left)(left).some(
    (pair) => pair.contact.distance < -HUMAN_BODY_FIT_TOLERANCE,
  );
}
