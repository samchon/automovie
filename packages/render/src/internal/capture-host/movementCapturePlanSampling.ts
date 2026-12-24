import type {
  IAutoMovieCaptureSamplingEven,
  IAutoMovieCaptureSamplingMovement,
} from "@automovie/interface";

import { REVIEW_MOVEMENT } from "./REVIEW_MOVEMENT";
import { boundedCapturePlanNumber } from "./boundedCapturePlanNumber";
import { evenCapturePlanSampling } from "./evenCapturePlanSampling";
import { refuseCapturePlanValue } from "./refuseCapturePlanValue";

/**
 * A sampling by movement from `from`, `to` and `movement`, whose empty text
 * takes the share a review allows.
 */
export function movementCapturePlanSampling(
  read: (key: string) => string | null,
): IAutoMovieCaptureSamplingMovement {
  const { from, to }: IAutoMovieCaptureSamplingEven =
    evenCapturePlanSampling(read);
  const text: string | null = read("movement");
  const share: number =
    text === null || text.trim() === ""
      ? REVIEW_MOVEMENT.share
      : boundedCapturePlanNumber("movement", text, 0, Infinity)!;
  if (share <= 0)
    refuseCapturePlanValue(
      "movement",
      text!,
      "a positive part of the picture's height",
    );
  return { kind: "movement", from, to, share };
}
