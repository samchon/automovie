import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";
import type { IFlightCase } from "./IFlightCase";
import { addPolynomials } from "./addPolynomials";
import { boundMove } from "./boundMove";
import { findRoots } from "./findRoots";
import { multiplyPolynomials } from "./multiplyPolynomials";
import { valuePolynomial } from "./valuePolynomial";

/**
 * Find the second from which on nothing in closed form keeps a ball and a solid apart.
 *
 * Against a solid that does not turn, the distance of the centre from the plane of a side is a
 * cubic of the seconds in each piece of both curves. As long as one of them is greater than the
 * radius, that plane lies between both. So they may meet only from the first second on at which
 * none is, and there the ball touches the side, or it lies beside an edge and may still be
 * apart. Against another ball the square of the distance is a polynomial of the sixth degree, and
 * its root is the touch itself.
 *
 * @param from First second. Both may meet there already.
 * @param to Last second.
 * @returns `from` where nothing of this can be told, which leaves everything to a proof, or `null`
 *   when both stay apart to the last second.
 * @reference pooltool b0d23067c9eb (Apache-2.0),
 *   pooltool/evolution/event_based/detect/ball_ball.py: the meeting of two balls as a root of the
 *   polynomial of their distance. There both ways are parabolas and a wall stands upright. Here
 *   they are cubic pieces, a side lies in any way, and all sides of a solid count together;
 *   https://github.com/ekiefl/pooltool
 */
export function findBallEntry(
  { ball, links, solids }: IFlightCase,
  move: AutoMoviePhysicsInfluencePreparing.IMove,
  solid: number,
  from: number,
  to: number,
): number | null {
  if (ball === null || move.place.repeats) return from;
  const own = solids[solid];
  const world: boolean = own.solid.kind === "terrain";
  if (!world && boundMove(own, from, to)[1] !== 0) return from;
  const centre: Float64Array = links!.cores[0][0]!.vertices;
  const beside: boolean = centre.some((value) => value !== 0);
  if (beside && boundMove(move, from, to)[1] !== 0) return from;
  const [near, far]: readonly Float64Array[] = [move, own].map((one) => {
    const frame: Float64Array = new Float64Array(FRAME);
    readMoveFrame(one, from, frame, 0);
    return frame;
  });
  const bound: IBound | null = readBound(
    own.solid,
    links!.cores[solid + 1][0],
    far,
    ball,
  );
  if (!bound) return from;

  const aside: readonly number[] = turn(near, centre[0], centre[1], centre[2]);
  const curves: readonly IAutoMovieStagedCurve[] = world
    ? [move.place]
    : [move.place, own.place];
  const knots: readonly number[] = [...new Set([from, ...curves.flatMap((
    { times },
  ) => [...times].filter((
    second,
  ) => second > from && second < to)), to])].sort(
    (a, b) => a - b,
  );
  for (let piece: number = 0; piece + 1 < knots.length; ++piece) {
    const [low, high]: [number, number] = [knots[piece], knots[piece + 1]];
    /** The centre of the ball against the place of the solid, by the seconds since the begin of the piece. */
    const way: readonly (readonly number[])[] = [0, 1, 2].map((axis) => {
      const mine: number[] = addPolynomials(
        expandCurve(move.place, axis, low),
        [aside[axis]],
        1,
      );
      return world
        ? mine
        : addPolynomials(mine, expandCurve(own.place, axis, low), -1);
    });
    const gaps: readonly (readonly number[])[] = bound.type === "centre"
      ? [
          way.reduce<number[]>(
            (sum, line, axis) => {
              const off: number[] = addPolynomials(line, [bound.at[axis]], -1);
              return addPolynomials(sum, multiplyPolynomials(off, off), 1);
            },
            [-bound.reach * bound.reach],
          ),
        ]
      : bound.sides.map(([x, y, z, offset]) =>
          [x, y, z].reduce<number[]>(
            (sum, share, axis) => addPolynomials(sum, way[axis], share),
            [-offset - ball],
          ),
        );
    const seconds: readonly number[] = [0, ...gaps.flatMap((gap) => findRoots(gap, 0, high - low))].sort(
      (a, b) => a - b,
    );
    const met: number | undefined = seconds.find((second) => gaps.every((
      gap,
    ) => {
      const value: number = valuePolynomial(gap, second);
      // The root of this side is where it is 0, whatever rounding leaves there.
      return value <= 0 || findsRoot(gap, second, high - low);
    }));
    if (met !== undefined) return Math.min(high, low + met);
  }
  return null;

  /** Whether a second is a root of this polynomial itself. */
  function findsRoot(
    gap: readonly number[],
    second: number,
    length: number,
  ): boolean {
    return findRoots(gap, 0, length).includes(second);
  }
}

/** An even side of a solid that does not turn: its outward direction in the world and its distance from the place of the solid. */
type ISide = readonly [x: number, y: number, z: number, offset: number];

/** What a ball has to pass to reach a solid: every side, or the way to a centre. */
type IBound =
  | { readonly type: "sides"; readonly sides: readonly ISide[] }
  | { readonly type: "centre"; readonly at: readonly [number, number, number]; readonly reach: number };

/** Read the planes or the centre of a solid in the axes of the world. Nothing is known of a capsule and of a surface of triangles. */
function readBound(
  solid: IAutoMovieRigSolid,
  core: AutoMovieGeometrySeparationOperations.ISeparationCore | null | undefined,
  frame: Float64Array,
  ball: number,
): IBound | null {
  if (solid.kind === "terrain") {
    const { rule } = solid.ground;
    if (rule.kind !== "constant" && rule.kind !== "plane") return null;
    const [height, x, z]: readonly number[] = rule.kind === "constant"
      ? [rule.value, 0, 0]
      : [rule.originHeight, rule.slopeX, rule.slopeZ];
    const steep: number = Math.sqrt(1 + x * x + z * z);
    return {
      type: "sides",
      sides: [[-x / steep, 1 / steep, -z / steep, height / steep]],
    };
  }
  if (!core) return null;
  if (core.count === 1)
    return { type: "centre", at: turn(frame, core.vertices[0], core.vertices[1], core.vertices[2]), reach: core.radius + ball };
  if (core.faces.length === 0) return null;
  return {
    type: "sides",
    sides: Array.from(
      { length: core.faces.length / 4 },
      (_, face): ISide => [
        ...turn(frame, core.faces[4 * face], core.faces[4 * face + 1], core.faces[4 * face + 2]),
        core.faces[4 * face + 3] + core.radius,
      ],
    ),
  };
}

/** Turn a direction out of a frame into the world. */
function turn(
  frame: Float64Array,
  x: number,
  y: number,
  z: number,
): readonly [number, number, number] {
  return [
    frame[3] * x + frame[4] * y + frame[5] * z,
    frame[6] * x + frame[7] * y + frame[8] * z,
    frame[9] * x + frame[10] * y + frame[11] * z,
  ];
}

/** Write one number of a curve as a polynomial of the seconds since a second. Outside of its seconds it stands. */
function expandCurve(
  { times, coefficients, width }: IAutoMovieStagedCurve,
  axis: number,
  second: number,
): readonly number[] {
  const last: number = times.length - 2;
  let piece: number = 0;
  while (piece < last && times[piece + 1] <= second) ++piece;
  const [a, b, c, d]: Float64Array = coefficients.subarray(
    4 * (width * piece + axis),
    4 * (width * piece + axis) + 4,
  );
  const since: number = Math.min(times[piece + 1], Math.max(times[piece], second)) -
    times[piece];
  const value: number = a + since * (b + since * (c + since * d));
  if (second < times[0] || second >= times[last + 1]) return [value];
  return [value, b + since * (2 * c + 3 * since * d), c + 3 * since * d, d];
}
