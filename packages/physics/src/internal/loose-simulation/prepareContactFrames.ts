import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import { readMoveFrame } from "../influence/readMoveFrame";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseJoint } from "./ILooseJoint";
import { readMover } from "./readMover";
import { readPoseFrame } from "./readPoseFrame";
import { readRigidFrame } from "./readRigidFrame";
import { upperLooseTravel } from "./upperLooseTravel";

/**
 * Compare a fitted solid with the incoming solver pose at a contact.
 *
 * Compose the stored joint chain before measuring the miss. A parent's
 * angular error can move a distant child even when its own angles agree.
 * A detached link starts a new chain at its world curve.
 */
export function prepareContactFrames(
  pieces: readonly IAutoMovieResolvedPieces[],
): (one: ILooseCase, states: Float64Array, second: number, solid: number) => number {
  let joints: readonly ILooseJoint[] | undefined;
  const parents: (ILooseJoint | undefined)[] = [];
  const roots: (Float64Array | null)[] = [];
  const misses: number[] = [];
  let read: Float64Array | undefined;
  let at: number | undefined;
  const value: Float64Array = new Float64Array(1);
  return (one, states, second, solid) => {
    const { rigid, shift } = one.solids[solid];
    if (rigid < 0) return 0;
    if (joints !== one.joints) {
      joints = one.joints;
      parents.length = 0;
      for (const joint of joints) parents[joint.child] = joint;
      read = undefined;
    }
    if (read !== states || at !== second) {
      roots.length = 0;
      misses.length = 0;
      read = states;
      at = second;
    }
    if (misses[solid] !== undefined) return misses[solid];
    const fitted: Float64Array | null = linkFrame(rigid, shift);
    if (!fitted || !one.links || one.links.faults[solid] !== null) return Infinity;
    const actual: Float64Array = readRigidFrame(one, states, rigid, second, shift, "left");
    const balls: Float64Array = one.links.balls;
    const i: number = 4 * solid;
    const arm: number = upperSum(upperHypot3(balls[i], balls[i + 1], balls[i + 2]), balls[i + 3]);
    // The Frobenius norm of the rotation difference bounds its operator norm.
    const spin: number = upperHypot3(
      upperLooseTravel(actual, 3, fitted, 3),
      upperLooseTravel(actual, 6, fitted, 6),
      upperLooseTravel(actual, 9, fitted, 9),
    );
    const bound: number = upperSum(upperLooseTravel(actual, 0, fitted, 0), upperProduct(arm, spin));
    misses[solid] = bound < Infinity ? bound : Infinity;
    return misses[solid];

    function linkFrame(number: number, moved: number): Float64Array | null {
      if (roots[number] === undefined) roots[number] = rootFrame(number);
      const root: Float64Array | null = roots[number];
      if (!root || moved < 0) return root;
      const offset: Float64Array = new Float64Array(FRAME);
      readMoveFrame(one.shifts[moved].move, second, offset, 0, "left");
      return compose(root, offset);
    }

    function rootFrame(number: number): Float64Array | null {
      const { index, link } = one.rigids[number];
      const body = pieces[index];
      if (!body) return null;
      const joint: ILooseJoint | undefined = parents[number];
      if (!joint || joint.off) {
        const motion = link === 0 ? body : body.parted?.find((part) => part.link === link);
        if (!motion?.place || !motion.attitude || motion.place.times[0] > second) return null;
        const root: Float64Array = new Float64Array(FRAME);
        readMoveFrame({ place: motion.place, attitude: motion.attitude }, second, root, 0, "left");
        return root;
      }
      const carrier: Float64Array | null = joint.parent < 0
        ? readMover(one.movers[joint.mover], null, second, "left")
        : linkFrame(joint.parent, joint.shift);
      if (!carrier) return null;
      const angles: number[] = [];
      for (const { coordinate, turns } of joint.freedoms) {
        const curve = body.coordinates[coordinate];
        if (!curve) return null;
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", value);
        angles.push(turns ? AutoMovieGeometryMath.radians(value[0]) : value[0]);
      }
      return compose(compose(carrier, joint.frame), readPoseFrame(joint.motion, angles));
    }
  };
}

function compose(parent: Float64Array, child: Float64Array): Float64Array {
  const out: Float64Array = new Float64Array(FRAME);
  carryFrame(parent, 0, child, 0, out, 0);
  return out;
}
