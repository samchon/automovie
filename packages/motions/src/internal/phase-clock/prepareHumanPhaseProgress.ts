import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * Progress through a span of a scalar other than time: 0 at `from`, 1 at
 * `to`, held beyond both, and minimum-jerk (Flash and Hogan 1985) or linear
 * between. A shape driven by an angle or a distance reads it as phases read
 * a share of time, and the span may run either way.
 *
 * Use it to drive a shape by a joint angle or a distance, such as a hand
 * that opens as a door swings; for a share of time, use the phases' own
 * `share`. Skill and seed change nothing.
 *
 * @param props The span's two ends and the profile.
 * @returns The reader of a value: its progress, in [0, 1].
 * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `to`) when the
 *   span's ends are equal: give the span two different ends.
 */
export function prepareHumanPhaseProgress(
  props: Omit<IAutoMovieMotionHumanPhases.IProgress, "value">,
): (value: number) => number {
  const { from, to } = props;
  if (to === from)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: to,
      reason: `the span opens and closes at ${to}`,
      fix: "give the span two different ends",
    });
  const length: number = to - from;
  const linear: boolean = props.shape === "linear";
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (value: number): number => {
    const u: number = Math.min(1, Math.max(0, (value - from) / length));
    return linear ? u : share(u);
  };
}
