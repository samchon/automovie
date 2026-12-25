import type {
  IAutoMovieDrawnVideoResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

/**
 * Warn of every run of drawn frames whose picture does not change.
 *
 * After FFmpeg n7.0, `libavfilter/vf_freezedetect.c`, `activate`: each frame is
 * compared with the first one of the open run, the run is a freeze when the
 * time from that frame to the first changed frame, or to the film's last one,
 * reaches the minimum duration, and the changed frame starts the next run. The
 * minimum is the filter's default. The filter's noise tolerance is for encoded
 * frames. These are compared before encoding, so equal means equal hashes. A
 * single frame repeats nothing and is never a freeze, however low the rate.
 *
 * A freeze can be a fault, a beat the film holds still, or a subject outside
 * the frame. The pictures cannot tell them apart, so the cause stays unknown.
 *
 * @reference [FFmpeg](https://github.com/FFmpeg/FFmpeg): the rule of its freeze
 * detection, its principle alone
 * @param frames The drawn frames in film order.
 * @returns One warning for each freeze.
 */
export function findFrozenFrames(
  frames: readonly Pick<
    IAutoMovieDrawnVideoResult["frames"][number],
    "index" | "seconds" | "hash"
  >[],
): IAutoMovieVideoEncodingError[] {
  const warnings: IAutoMovieVideoEncodingError[] = [];
  let first: number = 0;
  for (let next: number = 1; next <= frames.length; ++next) {
    const from = frames[first]!;
    if (next < frames.length && frames[next]!.hash === from.hash) continue;
    const to = frames[next - 1]!;
    // The run lasts until the changed frame shows, or to the film's last frame.
    const until: number = (frames[next] ?? to).seconds;
    if (next - first > 1 && until - from.seconds >= MINIMUM)
      warnings.push({
        domain: "video-encoding",
        kind: "draw",
        severity: "warning",
        path: "$input.session.frame",
        value: {
          frames: [from.index, to.index],
          seconds: [from.seconds, to.seconds],
          count: next - first,
          cause: "unknown",
        },
        expected: `The picture changes within ${MINIMUM} s.`,
        reason:
          `Frames ${from.index} to ${to.index} (${next - first} frames, ` +
          `${from.seconds} s to ${to.seconds} s) are one unchanged picture. The cause is unknown.`,
        fix: "Look at the interval. Ignore the warning if the film holds still there.",
        location: { filmTime: from.seconds },
      });
    first = next;
  }
  return warnings;
}

/** The shortest freeze reported, seconds: `freezedetect`'s default duration. */
const MINIMUM: number = 2;
