import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The hinge's squared span is a sinusoid of its angle (Tolani, Goswami and
 * Badler 2000, section 3.2). Read its two end stops and any interior minimum.
 * Distal twist can move the wrist by at most twice its perpendicular distance
 * to the twist axis, which the reverse triangle inequality subtracts from the
 * hinge-only radius.
 * Parameter upper: The upper arm's offset in the lower arm's rest frame.
 * Parameter lower: The wrist's offset in the same frame.
 * Parameter axes: The unit flexion and distal-twist axes.
 * Parameter range: The flexion stops, degrees relative to rest.
 * Returns: The lower bound on the wrist radius, metres.
 */
export function humanArmWristShellRadius(
  upper: IAutoMovieVector3,
  lower: IAutoMovieVector3,
  axes: WristAxes,
  range: IAutoMovieAngleRange,
): number {
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    axes.flexion,
    AutoMovieEngineVector3.dot(axes.flexion, lower),
  );
  const moving: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    lower,
    along,
  );
  const fixed: IAutoMovieVector3 = AutoMovieEngineVector3.add(upper, along);
  const constant: number =
    AutoMovieEngineVector3.dot(fixed, fixed) +
    AutoMovieEngineVector3.dot(moving, moving);
  const cosine: number = 2 * AutoMovieEngineVector3.dot(fixed, moving);
  const sine: number =
    2 *
    AutoMovieEngineVector3.dot(
      fixed,
      AutoMovieEngineVector3.cross(axes.flexion, moving),
    );
  const radian: number = Math.PI / 180;
  const first: number = range.min * radian;
  const last: number = range.max * radian;
  const period: number = 2 * Math.PI;
  const phase: number = Math.atan2(sine, cosine) + Math.PI;
  const nearest: number =
    phase + period * Math.ceil((first - phase) / period);
  function at(t: number): number {
    return cosine * Math.cos(t) + sine * Math.sin(t);
  }
  const least: number =
    nearest <= last
      ? -Math.hypot(cosine, sine)
      : Math.min(at(first), at(last));
  const travel: number =
    2 *
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.cross(lower, axes.twist),
    );
  return Math.max(0, Math.sqrt(Math.max(0, constant + least)) - travel);
}

/*
 * The two admitted unit axes that affect wrist span.
 */
type WristAxes = Pick<IAutoMovieJointAxes, "flexion" | "twist">;
