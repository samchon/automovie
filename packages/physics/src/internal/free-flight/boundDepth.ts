import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightChord } from "./IFlightChord";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { SPARE } from "./SPARE";
import { listChords } from "./listChords";
import { placeMove } from "./placeMove";

/** Share of the error by which each straight way may miss the movement. */
const BESIDE: number = 1 / 8;

/**
 * Bound how deep a ball goes into a convex solid between the ends of a step along it.
 *
 * Two walks are compared at the ends of their steps alone, so they do not show what lies between. A step around an edge or a
 * round side cuts the solid there.
 *
 * A convex solid lies behind the plane of each of its touches. So the centre is at least as far from it as from the
 * farther one of the planes at both ends. In the frame of the solid both planes stand. Along each straight way the distance from
 * them is least at an end, or where both are equally far. The movement leaves that way by a known length, which is added.
 *
 * It counts the normals as they were read. On a round side it is up to twice the depth that a straight way would have there,
 * even where the step itself follows the curve.
 *
 * @param solid Number of the solid, which is convex.
 * @param way The step, whose end lies on the plane of the touch there.
 * @param begin The gap and the normal at its begin.
 * @param normal At its end.
 * @returns Metres, 0 at least. Infinity where nothing bounds how the solid turns.
 */
export function boundDepth(
  { solids, ball, near }: Pick<IFlightCase, "solids" | "ball" | "near">,
  solid: number,
  way: IFlightWay,
  begin: Pick<IFlightTouch, "gap" | "lower" | "normal">,
  normal: IFlightTouch["normal"],
): number {
  const other: AutoMoviePhysicsFlight.ISolid = solids[solid]!;
  const isGround: boolean = other.solid.kind === "terrain";
  const chords: readonly IFlightChord[] = listChords({ isGround }, other, way, BESIDE * Math.min(near, ball! / 2));
  const [start, end]: [IAutoMovieVector3, IAutoMovieVector3] = [chords[0]!.from, chords[chords.length - 1]!.to];
  /** Turn a normal of the world into the frame of the solid. */
  const turn = ([x, y, z]: IFlightTouch["normal"], second: number, side: "left" | "right"): IAutoMovieVector3 => {
    if (isGround) return { x, y, z };
    const placed: Float64Array = new Float64Array(7);
    placeMove(other, second, placed, 0, side);
    const attitude: IAutoMovieQuaternion = { x: placed[3]!, y: placed[4]!, z: placed[5]!, w: placed[6]! };
    return AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(attitude), { x, y, z });
  };
  const [first, last]: [IAutoMovieVector3, IAutoMovieVector3] = [
    turn(begin.normal, way.start, "right"),
    turn(normal, way.end, "left"),
  ];
  const gap: number = begin.lower ?? begin.gap;
  /** The gaps between the ball and the planes at the begin and at the end. */
  const over = (point: IAutoMovieVector3): readonly [number, number] => [
    gap + AutoMovieGeometryVector3.dot(first, AutoMovieGeometryVector3.subtract(point, start)),
    AutoMovieGeometryVector3.dot(last, AutoMovieGeometryVector3.subtract(point, end)),
  ];
  let depth: number = 0;
  for (const { from, to, off } of chords) {
    const [a, b]: readonly [number, number] = over(from);
    const [c, d]: readonly [number, number] = over(to);
    const [before, after]: [number, number] = [a - b, c - d];
    let least: number = Math.min(Math.max(a, b), Math.max(c, d));
    // The farther plane changes on the way, and both are equally far there.
    if ((before < 0 && after > 0) || (before > 0 && after < 0))
      least = Math.min(least, a + (before / (before - after)) * (c - a));
    const blur: number = SPARE * (Math.abs(gap) + AutoMovieGeometryVector3.distance(from, start) + AutoMovieGeometryVector3.distance(to, start) +
      AutoMovieGeometryVector3.distance(from, end) + AutoMovieGeometryVector3.distance(to, end));
    depth = Math.max(depth, upperSum(upperSum(off, blur), -least));
  }
  return depth;
}
