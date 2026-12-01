import { AutoMovieEngineVector3, AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The point of a convex support outline on the floor nearest a point, where a
 * stagger's centre of pressure is held (`StaggerPendulum`, `staggerClose`): the
 * point itself when it lies inside, else its projection onto the nearest closed
 * edge; the first strictly nearer edge wins a tie.
 */
export namespace staggerNearest {
  /*
   * Prepare one fixed outline for many queries.
   * Parameter outline: The nonempty convex floor outline, copied, metres.
   * Returns: The projection of each queried point onto the copied outline: the
   * point itself inside, else the nearest edge point.
   */
  export function prepare(
    outline: readonly IAutoMovieVector3[],
  ): (point: IAutoMovieVector3) => IAutoMovieVector3 {
    const fixed: readonly IAutoMovieVector3[] = outline.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: point.x,
        y: point.y,
        z: point.z,
      }),
    );
    const edges: readonly IEdge[] = fixed.map(
      (a: IAutoMovieVector3, i: number): IEdge => {
        const ab: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          fixed[(i + 1) % fixed.length]!,
          a,
        );
        return { a, ab, span: AutoMovieEngineVector3.dot(ab, ab) };
      },
    );
    return (point: IAutoMovieVector3): IAutoMovieVector3 => {
      if (fixed.length >= 3 && AutoMovieEngineMath.pointInHull(point, fixed))
        return point;
      let best: IAutoMovieVector3 = fixed[0]!;
      let gap: number = Infinity;
      for (const { a, ab, span } of edges) {
        const u: number =
          span > 0
            ? Math.min(
                1,
                Math.max(
                  0,
                  AutoMovieEngineVector3.dot(
                    AutoMovieEngineVector3.subtract(point, a),
                    ab,
                  ) / span,
                ),
              )
            : 0;
        const q: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          a,
          AutoMovieEngineVector3.scale(ab, u),
        );
        const d: number = AutoMovieEngineVector3.distance(point, q);
        if (d < gap) {
          gap = d;
          best = q;
        }
      }

      // The prepared outline's own corner is copied out, so no caller holds it.
      return best === fixed[0] ? { ...best } : best;
    };
  }
}

/*
 * One fixed edge's prerequisites.
 */
interface IEdge {
  /*
   * The edge's first point, metres in the outline frame.
   */
  readonly a: IAutoMovieVector3;
  /*
   * Its second point less its first, metres.
   */
  readonly ab: IAutoMovieVector3;
  /*
   * Dot(ab, ab), square metres.
   */
  readonly span: number;
}
