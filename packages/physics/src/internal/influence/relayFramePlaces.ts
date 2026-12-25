import type { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Place a frame whose linear and angular velocities follow linear relays from
 * member frames.
 *
 * Each relay maps a member's six-component twist into its contribution to the
 * composed frame's twist, applied both to every source Jacobian column and to
 * the frame's known velocity vector.
 */
export function relayFramePlaces(
  at: IAutoMovieRigidTransform,
  parts: readonly {
    readonly of: Rule.IFramePlace;
    readonly rule: (
      twist: Rule.IFramePlace.ITwist,
    ) => Rule.IFramePlace.ITwist;
  }[],
): Rule.IFramePlace {
  const sources: Rule.IFramePlace.ISource[] = [];
  let given: Float64Array | null = new Float64Array(6);
  for (const { of, rule } of parts) {
    const carry = (
      from: Float64Array,
      first: number,
      stride: number,
      to: Float64Array,
    ): void => {
      const read = (row: number): number => from[first + stride * row]!;
      const { linear, angular }: Rule.IFramePlace.ITwist = rule({
        linear: { x: read(0), y: read(1), z: read(2) },
        angular: { x: read(3), y: read(4), z: read(5) },
      });
      [
        linear.x,
        linear.y,
        linear.z,
        angular.x,
        angular.y,
        angular.z,
      ].forEach((value: number, row: number): void => {
        to[first + stride * row] = to[first + stride * row]! + value;
      });
    };
    for (const { body, link, matrix } of of.sources) {
      const moved: Float64Array = new Float64Array(36);
      for (let column: number = 0; column < 6; ++column)
        carry(matrix, column, 6, moved);
      sources.push({ body, link, matrix: moved });
    }
    if (given && of.given) carry(of.given, 0, 1, given);
    else given = null;
  }
  return { at, sources, given };
}
