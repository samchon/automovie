import type { AutoMovieRenderCapture } from "../../capture/AutoMovieRenderCapture";
import { REVIEW_CADENCE } from "./REVIEW_CADENCE";
import { REVIEW_MOVEMENT } from "./REVIEW_MOVEMENT";
import { chooseMovingFrames } from "./chooseMovingFrames";

/**
 * Plan representative stills at native addresses on an exact uniform grid.
 *
 * Keep both endpoints and all frames in decisive intervals. Where the caller
 * gives the points of each picture, choose the frames between by their way on
 * the picture; otherwise use the longest native stride within the gap. A budget
 * raises the share of the picture that may be missed, and the plan states the
 * share it used. A stated gap shorter than one frame keeps every sample and is
 * reported. The plan does not certify that the caller has retained any
 * requested image.
 */
export function planCaptureReviewFrames(
  props: AutoMovieRenderCapture.INativeReviewFramePlanProps,
): AutoMovieRenderCapture.INativeReviewFramePlan {
  const [numerator, denominator] = props.frameRate;
  if (numerator < 1 || denominator < 1)
    throw new Error("A review frame grid needs a positive rational rate");
  const [first, last] = props.frames;
  if (first < 0 || last < first || last > Number.MAX_SAFE_INTEGER)
    throw new Error("A review needs consecutive native frame addresses");
  const intervals: [number, number][] = (props.decisive ?? []).map(
    ([start, end]) => {
      if (start < first || end < start || end > last)
        throw new Error(
          "A decisive interval must be within the requested native frame addresses",
        );
      return [start, end];
    },
  );
  intervals.sort((left, right) => left[0] - right[0]);
  const [seconds, parts] =
    props.largestGap ??
    (props.movement === undefined
      ? REVIEW_CADENCE
      : REVIEW_MOVEMENT.largestGap);
  if (seconds < 1 || parts < 1)
    throw new Error("A review gap must be a positive fraction of seconds");
  const asked: number = props.movement?.share ?? REVIEW_MOVEMENT.share;
  if (asked <= 0)
    throw new Error("A review needs a positive share of the picture");

  // The comparison stays in integers, so three frames at 30000/1001 never pass
  // as a tenth of a second.
  const stride: number = Number(
    (BigInt(numerator) * BigInt(seconds)) /
      (BigInt(denominator) * BigInt(parts)),
  );
  const step: number = Math.max(1, stride);
  const decisive: Set<number> = new Set<number>();
  let visitedThrough: number = first - 1;
  for (const [start, end] of intervals) {
    for (
      let frame: number = Math.max(start, visitedThrough + 1);
      frame <= end;
      frame++
    )
      decisive.add(frame);
    visitedThrough = Math.max(visitedThrough, end);
  }

  let frames: Set<number> = new Set<number>([first, last]);
  let movement: AutoMovieRenderCapture.INativeReviewFramePlan["movement"];
  if (props.movement === undefined)
    for (let frame: number = first; frame < last; frame += step) {
      frames.add(frame);
      if (last - frame <= step) break;
    }
  else {
    const { most, picture: read } = props.movement;
    /** The pictures that were read. A budget asks for each of them again at another share. */
    const pictures: Map<number, AutoMovieRenderCapture.IPicturePoints> = new Map();
    const picture: typeof read = most === undefined ? read : (frame) => {
      const points: AutoMovieRenderCapture.IPicturePoints = pictures.get(frame) ?? read(frame);
      pictures.set(frame, points);
      return points;
    };
    for (let share: number = asked; ; ) {
      const chosen: ReturnType<typeof chooseMovingFrames> = chooseMovingFrames({
        first,
        last,
        stride: step,
        share,
        picture,
      });
      frames = new Set<number>(chosen.frames);
      movement = { share, largestStep: chosen.largestStep };
      const count: number = new Set<number>([...frames, ...decisive]).size;
      // No way on the picture is longer than its diagonal, so a share past
      // every step leaves the gap and the decisive frames alone.
      if (
        most === undefined ||
        count <= most ||
        share > chosen.largestStep * step
      )
        break;
      share *= Math.max(1.1, count / most);
    }
  }

  const ordered: number[] = [...new Set<number>([...frames, ...decisive])].sort(
    (left, right) => left - right,
  );
  let gap: number = 0;
  for (let index: number = 1; index < ordered.length; index++)
    gap = Math.max(gap, ordered[index]! - ordered[index - 1]!);
  return {
    type:
      stride === 0 && props.largestGap !== undefined
        ? "source-rate-below-review"
        : "planned",
    frames: ordered,
    largestGap: gap === 0 ? null : [gap * denominator, numerator],
    ...(movement === undefined ? {} : { movement }),
  };
}
