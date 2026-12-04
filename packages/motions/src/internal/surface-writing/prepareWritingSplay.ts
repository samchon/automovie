import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IWritingSplay } from "./IWritingSplay";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_DEPTH";

/*
 * The turns about the surface's normal that set two held tools' grips a hand
 * apart: the stroking tool's and the steadying one's, each through its
 * working point, its handle swung toward its own hand's side.
 *
 * Two tools taken up as they lay (a knife and a fork side by side) point the
 * same way, so with their working points a short way apart on the food the
 * two hands holding them meet. Held as diners hold them, each handle leaves
 * the plate toward its own hand. The grips are the working points less the
 * levers, so turning each lever about the normal through its point moves its
 * grip on a circle; the least equal turn of both that keeps the grips'
 * centres a hand's length and the arm planner's clearance
 * (`HUMAN_ARM_TRAJECTORY_DEPTH` for each hand) apart over the whole stroke
 * is found by bisection on that separation, which grows with the turn up to a
 * right angle. A hand closed on a handle lies within half its length of the
 * grip's centre, the palm's middle, so two hands whose grips stand a hand's
 * length apart lie in disjoint spheres and cannot meet, the sphere bound the
 * arm planner's own clearance reads; a hand's breadth apart, measured at the
 * stroke's first point alone, left the stroking hand 16 mm inside the
 * steadying one across a knife's saw (measured on the dining cut). The
 * stroking grip moves along the stroke's segments with its lever fixed, so
 * its least distance from the steadying grip is the least over those
 * segments, each a closed-form point-to-segment distance. Grips already that
 * far apart are left as held.
 * Parameter body: The body.
 * Parameter facing: The surface's attitude, world.
 * Parameter stroke: The stroking tool's working point at the stroke's start and
 * its lever, world metres.
 * Parameter steady: The steadying tool's working point and lever, world metres.
 * Parameter path: The stroking working point's vertices in order, world metres;
 * the start alone when absent.
 * Returns: The stroking tool's turn and the steadying tool's, world.
 */
export function prepareWritingSplay(
  body: IAutoMovieMotionHumanActionContext<object>["body"],
  facing: IAutoMovieQuaternion,
  stroke: IStrokeLever,
  steady: IStrokeLever,
  path: readonly IAutoMovieVector3[] = [stroke.point],
): IWritingSplay {
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    facing,
    {
      x: 0,
      y: 1,
      z: 0,
    },
  );
  function flat(v: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(up, AutoMovieEngineVector3.dot(v, up)),
    );
  }
  const need: number = body.measure.hand + 2 * HUMAN_ARM_TRAJECTORY_DEPTH;
  function grip(
    l: IStrokeLever,
    q: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      l.point,
      AutoMovieEngineQuaternion.rotateVector(q, l.lever),
    );
  }
  // The least flat distance of the stroking grip, carried along the path
  // with its lever fixed, from the steadying grip.
  function apart(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
    const fixed: IAutoMovieVector3 = grip(steady, b);
    const lever: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      a,
      stroke.lever,
    );
    function at(point: IAutoMovieVector3): IAutoMovieVector3 {
      return flat(
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.subtract(point, lever),
          fixed,
        ),
      );
    }
    let least: number = Infinity;
    let next: IAutoMovieVector3 | undefined;
    for (let i: number = 0; i < path.length; ++i) {
      const p: IAutoMovieVector3 = next ?? at(path[i]!);
      least = Math.min(least, AutoMovieEngineVector3.length(p));
      if (i + 1 === path.length) break;
      next = at(path[i + 1]!);
      const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(next, p);
      const dd: number = AutoMovieEngineVector3.dot(d, d);
      if (dd <= 0) continue;
      const u: number = Math.max(
        0,
        Math.min(1, -AutoMovieEngineVector3.dot(p, d) / dd),
      );
      least = Math.min(
        least,
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.add(p, AutoMovieEngineVector3.scale(d, u)),
        ),
      );
    }
    return least;
  }
  const none: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  if (apart(none, none) >= need) return { stroke: none, steady: none };
  // Each grip swings toward its own side of the other's: the sense whose
  // first motion of the grip, -(up x lever), points away from the other.
  const away: IAutoMovieVector3 = flat(
    AutoMovieEngineVector3.subtract(grip(stroke, none), grip(steady, none)),
  );
  function sense(l: IStrokeLever, outward: IAutoMovieVector3): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.cross(up, l.lever),
        -1,
      ),
      outward,
    ) >= 0
      ? 1
      : -1;
  }
  const s: number = sense(stroke, away);
  const f: number = sense(steady, AutoMovieEngineVector3.scale(away, -1));
  const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(up);
  function turns(degrees: number): IWritingSplay {
    return {
      stroke: about(s * degrees),
      steady: about(f * degrees),
    };
  }
  let lo: number = 0;
  let hi: number = 90;
  for (let i: number = 0; i < 24; ++i) {
    const mid: number = (lo + hi) / 2;
    const t: IWritingSplay = turns(mid);
    if (apart(t.stroke, t.steady) >= need) hi = mid;
    else lo = mid;
  }
  return turns(hi);
}

/*
 * A held tool's working point and its lever from the wrist.
 */
interface IStrokeLever {
  /*
   * The working point's target, world metres.
   */
  point: IAutoMovieVector3;

  /*
   * The working point from the wrist, world-turned, metres.
   */
  lever: IAutoMovieVector3;
}
