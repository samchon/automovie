import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmShapeBox } from "./HumanArmShapeBox";
import { HumanArmTrajectoryHalfStep } from "./HumanArmTrajectoryHalfStep";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { HumanArmTrajectorySweep } from "./HumanArmTrajectorySweep";
import type { IHumanArmTrajectoryLinksLink } from "./IHumanArmTrajectoryLinksLink";

/*
 * A part's deepest probe past its allowance over one frame step, as a sweep
 * (`HumanArmTrajectorySweep.links`); none where no probe passes it. The step is
 * TrajOpt's: each probe's chord between the step's two poses, carried into the
 * shape's frame, as the hull of consecutive poses is (Schulman et al. 2014,
 * section IV-B and IV-C), with no correction for the trajectory between them. Each
 * chord is bounded first by the shape's bounding sphere and, for a hull, by the
 * box of its points (`HumanArmShapeBox`), and read exactly only where those
 * bounds could pass its allowance and the deepest so far (branch and bound).
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The interval's first waypoint, whose frame of the shape the probes
 * are carried into.
 * Parameter placed: The arm placed at every waypoint, with its collider probes.
 * Parameter link: The part.
 * Parameter shape: The shape, by its index in the frame at `k`.
 * Parameter g0: The step's first waypoint.
 * Parameter g1: The step's last waypoint.
 * Returns: The deepest probe's sweep past its allowance, or none.
 */
export function HumanArmTrajectoryDeepestStep(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
  link: IHumanArmTrajectoryLinksLink,
  shape: number,
  g0: number,
  g1: number,
): HumanArmTrajectorySweep.ISwept | undefined {
  const s: IAutoMovieMotionHumanArmGeometry.IShape =
    c.frames[a]![k]!.shapes[shape]!;
  function carried(
    g: number,
    probe: number,
  ): ReturnType<typeof HumanArmTrajectoryHalfStep.carry> {
    return HumanArmTrajectoryHalfStep.carry(
      c,
      a,
      k,
      g,
      shape,
      HumanArmTrajectoryHalfStep.point(c.frames[a]![g]!, placed[g]!, probe),
    );
  }
  let best: HumanArmTrajectorySweep.ISwept | undefined;
  let deepest: number = 0;
  for (const probe of link.probes) {
    const r: number = placed[k]!.probes[probe]![1];
    const lower: number = Math.min(
      c.allowed(a, g0, probe, shape),
      c.allowed(a, g1, probe, shape),
    );
    const start: ReturnType<typeof HumanArmTrajectoryHalfStep.carry> = carried(
      g0,
      probe,
    );
    const end: ReturnType<typeof HumanArmTrajectoryHalfStep.carry> = carried(
      g1,
      probe,
    );

    // The chord's least distance the bounding sphere allows: a probe it shows
    // within its allowance, or no deeper than the deepest so far, is not read
    // exactly.
    const bound: number =
      HumanArmTrajectoryHalfStep.sphere(s, start.point, end.point) - r;
    if (bound >= lower || lower - bound <= deepest) continue;

    // The same for a hull's box, tighter on a long hull than its sphere. The
    // box's signed distance moves no faster than its point, so along a chord
    // of length L with end values b0 and b1 it is nowhere below
    // (b0 + b1 - L) / 2, and the hull lies inside the box. The exact reading
    // is the distance at a point of the chord, never below that least, so a
    // chord the box clears would read clear.
    if (s.shape.kind === "hull") {
      const boxed: number =
        (HumanArmShapeBox(s, start.point) +
          HumanArmShapeBox(s, end.point) -
          AutoMovieEngineVector3.distance(start.point, end.point)) /
          2 -
        r;
      if (boxed >= lower || lower - boxed <= deepest) continue;
      if (s.shape.hull !== undefined) {
        const faced: number =
          planes(s, s.shape.hull, start.point, end.point) - r;
        if (faced >= lower || lower - faced <= deepest) continue;
      }
    }
    const reading: IAutoMoviePhysicalShapeNearest.IResult =
      AutoMovieEnginePhysics.physicalShapeNearest(
        s.pose,
        s.shape,
        start.point,
        end.point,
      );

    const clear: number = reading.distance - r;
    if (clear >= lower || lower - clear <= deepest) continue;
    deepest = lower - clear;
    best = {
      probe,
      shape,
      from: g0,
      start: start.point,
      first: start.turn,
      other: g1,
      to: end.point,
      turn: end.turn,
      clear,
      lower,
      near: reading,
    };
  }
  return best;
}

/*
 * A lower bound on a chord's signed distance from a hull, metres: the greatest,
 * over the hull's faces, of the nearer end's height above the face's plane. A
 * convex hull's signed distance is at least its greatest face height (equal
 * inside it), and a height is linear along the chord, so its least there is at
 * an end. The ends are carried into the hull's own frame as the exact reading
 * carries them (`physicalShapeNearest`): through the segment's pose, then the
 * shape's transform.
 */
function planes(
  s: IAutoMovieMotionHumanArmGeometry.IShape,
  hull: IAutoMoviePhysicalHullFaces.IHull,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    s.pose.position,
    AutoMovieEngineQuaternion.rotateVector(
      s.pose.rotation,
      s.shape.transform.position,
    ),
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    AutoMovieEngineQuaternion.multiply(
      s.pose.rotation,
      s.shape.transform.rotation,
    ),
  );
  const p: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(a, centre),
  );
  const q: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(b, centre),
  );
  let most: number = -Infinity;
  for (const { normal: n, offset } of hull.faces) {
    const nearer: number = Math.min(
      n.x * p.x + n.y * p.y + n.z * p.z - offset,
      n.x * q.x + n.y * q.y + n.z * q.z - offset,
    );
    if (nearer > most) most = nearer;
  }
  return most - ROUNDING;
}

/*
 * Metres taken off the face bound: far more than the rounding of two rotations
 * and a plane's height at points a few metres from the origin (about 1e-15 m),
 * as `HumanArmShapeBox` takes off its own.
 */
const ROUNDING: number = 1e-12;
