import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionContactFreedomCylinder,
  IAutoMovieMotionContactFreedomPath,
  IAutoMovieMotionContactFreedomRing,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The one reader of a held contact's freedom (`IAutoMovieMotionContactFreedom`):
 * the rotation a site holds the hand to once the free turns are taken, the
 * axes its residual is linearised along, and the free axis the fit searches.
 * The arm planner's evaluation, convex model, Jacobians, limits, contact
 * circle and seed continuation, and the limb fit, all read the freedom here
 * and nowhere else, so none of them can disagree on what is free.
 */
export namespace HumanContactFreedom {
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
  export function held(
    asked: IAutoMovieQuaternion,
    freedom: IAutoMovieMotionContactFreedom | undefined,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    if (freedom === undefined) return asked;
    switch (freedom.type) {
      case "fixed":
        return asked;
      case "sphere":
        return twisted(
          freedom.round === undefined
            ? asked
            : swung(asked, freedom.normal, hand, freedom.round.band),
          freedom.normal,
          hand,
          undefined,
        );
      case "cylinder":
        return twisted(asked, freedom.axis, hand, undefined);
      case "slab":
        return twisted(asked, freedom.normal, hand, freedom.turn);
      case "hook":
        return twisted(
          twisted(asked, freedom.axis, hand, undefined),
          freedom.across,
          hand,
          { from: -freedom.diagonal, to: freedom.diagonal },
        );
      case "ring":
        // Round the ring's axis within the arc, then the roll about the rim.
        return twisted(
          twisted(asked, freedom.axis, hand, freedom.arc),
          tangent(freedom),
          hand,
          undefined,
        );
      case "path":
        throw unresolved();
      case "cone":
        // The line swung into the cone toward the hand's, then its free turn.
        return twisted(
          between(asked, freedom.axis, hand, freedom.from, freedom.to),
          freedom.axis,
          hand,
          undefined,
        );
    }
  }

  /*
   * The site's point moved by the hand's free slide: what the contact's miss
   * is read against. A palm on a ball (`ISphere.round`) moves round the
   * ball's centre, which lies `radius` along the asked palm normal from the
   * site, to where the hand's palm normal points, turned no further than the
   * band; a grip on a bar (`ICylinder.slide`) moves along the bar's axis to
   * the contact's own place along it, clamped to the slide. Every other
   * freedom holds the site's point. The miss's linearisation reads this
   * function by finite differences (`HumanArmTrajectorySiteError`), so its
   * dependence on the hand is in the model.
   * Parameter site: The site's point, world metres.
   * Parameter asked: The site's asked world rotation; none holds the point.
   * Parameter freedom: The contact's freedom.
   * Parameter pad: The hand's contact, world metres.
   * Parameter hand: The hand's world rotation.
   * Returns: The point the contact is read against, world metres.
   */
  export function point(
    site: IAutoMovieVector3,
    asked: IAutoMovieQuaternion | undefined,
    freedom: IAutoMovieMotionContactFreedom | undefined,
    pad: IAutoMovieVector3,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    if (freedom === undefined || asked === undefined) return site;
    if (freedom.type === "path") throw unresolved();
    if (freedom.type === "sphere" && freedom.round !== undefined) {
      const wanted: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        asked,
        freedom.normal,
      );
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        site,
        AutoMovieEngineVector3.scale(wanted, freedom.round.radius),
      );
      const facing: IAutoMovieVector3 = cone(
        wanted,
        AutoMovieEngineQuaternion.rotateVector(hand, freedom.normal),
        freedom.round.band,
      );
      return AutoMovieEngineVector3.subtract(
        centre,
        AutoMovieEngineVector3.scale(facing, freedom.round.radius),
      );
    }
    if (freedom.type === "ring") {
      // The contact goes round the centre by the hand's turn about the axis.
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        site,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineQuaternion.rotateVector(asked, freedom.inward),
          freedom.radius,
        ),
      );
      const around: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        twisted(asked, freedom.axis, hand, freedom.arc),
        AutoMovieEngineQuaternion.inverse(asked),
      );
      return AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineQuaternion.rotateVector(
          around,
          AutoMovieEngineVector3.subtract(site, centre),
        ),
      );
    }
    if (freedom.type === "cylinder" && freedom.slide !== undefined) {
      const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        asked,
        freedom.axis,
      );
      const share: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(pad, site),
        along,
      );
      return AutoMovieEngineVector3.add(
        site,
        AutoMovieEngineVector3.scale(
          along,
          Math.min(freedom.slide.ahead, Math.max(-freedom.slide.back, share)),
        ),
      );
    }
    return site;
  }

  /*
   * The hand-frame directions a rotation residual off `held` is linearised
   * along: the turns that are not free. A residual is in the hand's frame,
   * where a free axis is the freedom's own, so a turn about it is no residual
   * to linearise. None for a frame held whole: every direction.
   * Parameter freedom: The contact's freedom.
   * Returns: The unit directions; none for every direction.
   */
  export function residual(
    freedom: IAutoMovieMotionContactFreedom | undefined,
  ): readonly IAutoMovieVector3[] | undefined {
    if (freedom === undefined) return undefined;
    switch (freedom.type) {
      case "fixed":
        return undefined;
      case "sphere":
        // A palm free round a ball turns every way within its band.
        return freedom.round === undefined ? across(freedom.normal) : [];
      case "slab":
        return across(freedom.normal);
      case "cylinder":
        return across(freedom.axis);
      case "hook":
        return [
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.cross(freedom.axis, freedom.across),
          ),
        ];
      case "ring":
        // Free about the axis and about the rim: only the turn about the
        // centre's direction is held.
        return [AutoMovieEngineVector3.normalize(freedom.inward)];
      case "cone":
        // A line free within its cone turns every way within its bounds.
        return [];
      case "path":
        throw unresolved();
    }
  }

  /*
   * The free axis a fit turns the asked rotation about to find a turn its arm
   * takes, and the bounds of that turn, degrees: a bar's axis, a palm's or a
   * face's normal. None for a frame held whole.
   * Parameter freedom: The contact's freedom.
   * Returns: The axis and its bounds; none.
   */
  export function axis(
    freedom: IAutoMovieMotionContactFreedom | undefined,
  ): IAxis | undefined {
    if (freedom === undefined) return undefined;
    switch (freedom.type) {
      case "fixed":
        return undefined;
      case "sphere":
        return { axis: freedom.normal, from: -180, to: 180 };
      case "cylinder":
      case "hook":
      case "cone":
        return { axis: freedom.axis, from: -180, to: 180 };
      case "slab":
        return {
          axis: freedom.normal,
          from: freedom.turn?.from ?? -180,
          to: freedom.turn?.to ?? 180,
          ...(freedom.bias === undefined ? {} : { start: freedom.bias }),
        };
      case "path":
        throw unresolved();
      case "ring":
        return {
          axis: freedom.axis,
          from: freedom.arc?.from ?? -180,
          to: freedom.arc?.to ?? 180,
        };
    }
  }

  /*
   * A freedom's mirror image, its hand-frame directions reflected by the
   * mirror the hand's frame is reflected by, and a bounded turn's bounds
   * negated, a turn one way becoming the other.
   * Parameter freedom: The freedom.
   * Parameter flip: The hand-frame reflection of a direction.
   * Returns: The mirrored freedom.
   */
  export function mirrored(
    freedom: IAutoMovieMotionContactFreedom,
    flip: (v: IAutoMovieVector3) => IAutoMovieVector3,
  ): IAutoMovieMotionContactFreedom {
    switch (freedom.type) {
      case "fixed":
        return freedom;
      case "sphere":
        return {
          type: "sphere",
          normal: flip(freedom.normal),
          ...(freedom.round === undefined ? {} : { round: freedom.round }),
        };
      case "cylinder":
        return {
          type: "cylinder",
          axis: flip(freedom.axis),
          ...(freedom.slide === undefined ? {} : { slide: freedom.slide }),
        };
      case "hook":
        return {
          type: "hook",
          axis: flip(freedom.axis),
          across: flip(freedom.across),
          diagonal: freedom.diagonal,
        };
      case "slab":
        return {
          type: "slab",
          normal: flip(freedom.normal),
          ...(freedom.turn === undefined
            ? {}
            : { turn: { from: -freedom.turn.to, to: -freedom.turn.from } }),
          ...(freedom.bias === undefined ? {} : { bias: -freedom.bias }),
        };
      case "ring":
        return {
          type: "ring",
          axis: flip(freedom.axis),
          inward: flip(freedom.inward),
          radius: freedom.radius,
          ...(freedom.arc === undefined
            ? {}
            : { arc: { from: -freedom.arc.to, to: -freedom.arc.from } }),
        };
      case "path":
        // A path's frame is in the world, read live; the grip mirrors it.
        return freedom;
      case "cone":
        return {
          type: "cone",
          axis: flip(freedom.axis),
          from: freedom.from,
          to: freedom.to,
        };
    }
  }

  /*
   * A path freedom as the cylinder it is at one second, in closed form: the
   * run is the line through the frame's origin along its +X, `length` long and
   * centred there; the contact's nearest point on it (its projection, clamped
   * to the run's ends) gives the slide left to each end, and the run's
   * direction, carried into the hand's frame, is the axis the hand rolls
   * about. Every planner reads the cylinder, never the path.
   * Parameter freedom: The path freedom.
   * Parameter run: The run's world frame at the second.
   * Parameter contact: The contact's world point at the second.
   * Parameter hand: The hand's world rotation at the second.
   * Returns: The cylinder, its axis in the hand's frame.
   */
  export function resolved(
    freedom: IAutoMovieMotionContactFreedomPath,
    run: IAutoMovieRigidTransform,
    contact: IAutoMovieVector3,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieMotionContactFreedomCylinder {
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(run.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
    );
    const half: number = freedom.length / 2;
    const along: number = Math.min(
      half,
      Math.max(
        -half,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(contact, run.position),
          direction,
        ),
      ),
    );
    return {
      type: "cylinder",
      axis: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(hand),
        direction,
      ),
      slide: { back: along + half, ahead: half - along },
    };
  }

  /*
   * A free axis and the bounds of the turn about it.
   */
  export interface IAxis {
    /*
     * The axis, a unit vector in the hand's frame.
     */
    axis: IAutoMovieVector3;
    /*
     * The least turn, degrees.
     */
    from: number;
    /*
     * The greatest turn, degrees.
     */
    to: number;
    /*
     * The turn a fit tries first, degrees, within the bounds (a slab's
     * bias); the asked rotation's own when absent.
     */
    start?: number;
  }
}

/*
 * The asked rotation turned about an axis of the hand by the hand's twist
 * about it, clamped to bounds when given. Where the turn is a half turn across
 * the axis and has no twist, the asked rotation itself.
 */
function twisted(
  asked: IAutoMovieQuaternion,
  axis: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
  bounds: { from: number; to: number } | undefined,
): IAutoMovieQuaternion {
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(asked),
    hand,
  );
  const along: number = turn.x * axis.x + turn.y * axis.y + turn.z * axis.z;
  const size: number = Math.hypot(turn.w, along);
  if (size < 1e-12) return asked;
  if (bounds === undefined)
    return AutoMovieEngineQuaternion.multiply(asked, {
      x: (axis.x * along) / size,
      y: (axis.y * along) / size,
      z: (axis.z * along) / size,
      w: turn.w / size,
    });
  // The twist's signed angle, degrees in (-180, 180], clamped to its bounds.
  let angle: number = (2 * Math.atan2(along, turn.w) * 180) / Math.PI;
  if (angle > 180) angle -= 360;
  else if (angle <= -180) angle += 360;
  return AutoMovieEngineQuaternion.multiply(
    asked,
    AutoMovieEngineQuaternion.fromAxisAngle(
      axis,
      Math.min(bounds.to, Math.max(bounds.from, angle)),
    ),
  );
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
  const to: IAutoMovieVector3 = cone(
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
 * A unit direction turned from a centre toward another no further than a
 * bound, degrees, on the great circle through both; the centre itself where
 * the two are opposite and no circle is named.
 */
function cone(
  centre: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  bound: number,
): IAutoMovieVector3 {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(centre, toward);
  const sine: number = AutoMovieEngineVector3.length(axis);
  const angle: number =
    (Math.atan2(sine, AutoMovieEngineVector3.dot(centre, toward)) * 180) /
    Math.PI;
  if (angle <= bound) return toward;
  if (sine < 1e-12) return centre;
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.fromAxisAngle(
      AutoMovieEngineVector3.scale(axis, 1 / sine),
      bound,
    ),
    centre,
  );
}

/*
 * Two unit directions across a unit axis.
 */
function across(n: IAutoMovieVector3): [IAutoMovieVector3, IAutoMovieVector3] {
  const helper: IAutoMovieVector3 =
    Math.abs(n.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const first: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(n, helper),
  );
  return [first, AutoMovieEngineVector3.cross(n, first)];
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
      ? AutoMovieEngineQuaternion.rotateVector(asked, across(line)[0])
      : AutoMovieEngineVector3.scale(cross, 1 / sine);
  return AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.fromAxisAngle(axis, clamped),
    asked,
  );
}

/*
 * A path freedom reaching a planner: the command that writes a goal resolves
 * every path, each second, into a cylinder with a slide
 * (`motionHumanContactFreedom`) before any goal is planned, so this is an
 * invariant broken upstream, never an authored case.
 */
function unresolved(): Error {
  return new Error(
    "An unresolved path freedom reached the planner; resolve it into a cylinder at each second with motionHumanContactFreedom when the goal is written",
  );
}
