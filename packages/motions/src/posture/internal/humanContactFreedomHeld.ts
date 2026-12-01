import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionContactFreedom, IAutoMovieMotionContactFreedomRing, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { humanContactFreedomTwisted } from "./humanContactFreedomTwisted";
import { humanContactFreedomCone } from "./humanContactFreedomCone";
import { humanContactFreedomAcross } from "./humanContactFreedomAcross";
import { humanContactFreedomUnresolved } from "./humanContactFreedomUnresolved";

/*
 * The asked rotation turned by the hand's free turns: what the hand's swing
 * is read against. A free twist about an axis is the hand's turn off the
 * asked rotation, `conj(asked) hand`, projected on the axis with its scalar
 * part and normalised (swing–twist decomposition, Dobrowolski 2015,
 * "Swing-twist decomposition in Clifford algebra", arXiv:1506.05481), the
 * twist that leaves the least angle between the two; a bounded twist is
 * clamped to its bounds. A hook takes its twist about the bar, then its
 * bounded diagonal about the palm's normal. The axes are in the hand's
 * frame, so a turned rotation is `asked twist`.
 * Parameter asked: The site's asked world rotation.
 * Parameter freedom: The contact's freedom; the whole frame held when absent.
 * Parameter hand: The hand's world rotation.
 * Returns: The rotation the hand's turn is read against.
 */
export function humanContactFreedomHeld(
  asked: IAutoMovieQuaternion,
  freedom: IAutoMovieMotionContactFreedom | undefined,
  hand: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  if (freedom === undefined) return asked;
  switch (freedom.type) {
    case "fixed":
      return asked;
    case "sphere":
      return humanContactFreedomTwisted(
        freedom.round === undefined
          ? asked
          : swung(asked, freedom.normal, hand, freedom.round.band),
        freedom.normal,
        hand,
        undefined,
      );
    case "cylinder":
      return humanContactFreedomTwisted(asked, freedom.axis, hand, undefined);
    case "slab":
      return humanContactFreedomTwisted(asked, freedom.normal, hand, freedom.turn);
    case "hook":
      return humanContactFreedomTwisted(
        humanContactFreedomTwisted(asked, freedom.axis, hand, undefined),
        freedom.across,
        hand,
        { from: -freedom.diagonal, to: freedom.diagonal },
      );
    case "ring":
      // Round the ring's axis within the arc, then the roll about the rim.
      return humanContactFreedomTwisted(
        humanContactFreedomTwisted(asked, freedom.axis, hand, freedom.arc),
        tangent(freedom),
        hand,
        undefined,
      );
    case "path":
      throw humanContactFreedomUnresolved();
    case "cone":
      // The line swung into the cone toward the hand's, then its free turn.
      return humanContactFreedomTwisted(
        between(asked, freedom.axis, hand, freedom.from, freedom.to),
        freedom.axis,
        hand,
        undefined,
      );
  }
}

/*
 * The asked rotation swung, on the shortest arc, so its view of a hand-frame
 * direction turns toward the hand's, no further than a bound, degrees.
 */
function swung(
  asked: IAutoMovieQuaternion,
  direction: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
  bound: number,
): IAutoMovieQuaternion {
  const from: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    asked,
    direction,
  );
  const to: IAutoMovieVector3 = humanContactFreedomCone(
    from,
    AutoMovieEngineQuaternion.rotateVector(hand, direction),
    bound,
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
  const sine: number = AutoMovieEngineVector3.length(axis);
  if (sine < 1e-12) return asked;
  const angle: number =
    (Math.atan2(sine, AutoMovieEngineVector3.dot(from, to)) * 180) / Math.PI;
  return AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.fromAxisAngle(
      AutoMovieEngineVector3.scale(axis, 1 / sine),
      angle,
    ),
    asked,
  );
}

/*
 * A ring's rim tangent in the hand's frame: across the axis and the
 * direction to the centre.
 */
function tangent(
  freedom: IAutoMovieMotionContactFreedomRing,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(freedom.axis, freedom.inward),
  );
}

/*
 * The asked rotation swung on the shortest arc so its view of a hand-frame
 * line turns toward the hand's, the angle between the swung and the asked
 * view brought within [from, to] degrees. Where the hand's view coincides
 * with the asked one and a least angle is asked, the line swings about the
 * first direction across it, so the result is still a function of its
 * inputs alone.
 */
function between(
  asked: IAutoMovieQuaternion,
  line: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
  from: number,
  to: number,
): IAutoMovieQuaternion {
  const centre: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    asked,
    line,
  );
  const toward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hand,
    line,
  );
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(centre, toward);
  const sine: number = AutoMovieEngineVector3.length(cross);
  const angle: number =
    (Math.atan2(sine, AutoMovieEngineVector3.dot(centre, toward)) * 180) /
    Math.PI;
  const clamped: number = Math.min(to, Math.max(from, angle));
  if (clamped === 0) return asked;
  const axis: IAutoMovieVector3 =
    sine < 1e-12
      ? AutoMovieEngineQuaternion.rotateVector(asked, humanContactFreedomAcross(line)[0])
      : AutoMovieEngineVector3.scale(cross, 1 / sine);
  return AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.fromAxisAngle(axis, clamped),
    asked,
  );
}
