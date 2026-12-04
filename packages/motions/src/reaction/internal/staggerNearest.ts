import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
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
    const edges: readonly EdgeReader[] = fixed.map(
      (a: IAutoMovieVector3, i: number): EdgeReader =>
        prepareEdge(a, fixed[(i + 1) % fixed.length]!),
    );
    const contains: ((point: IAutoMovieVector3) => boolean) | undefined =
      fixed.length >= 3
        ? AutoMovieEngineMath.preparePointInHull(fixed)
        : undefined;
    return (point: IAutoMovieVector3): IAutoMovieVector3 => {
      if (contains?.(point) === true) return point;
      let best: IAutoMovieVector3 = fixed[0]!;
      let gap: number = Infinity;
      for (const edge of edges) {
        const q: IAutoMovieVector3 = edge(point);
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
function prepareEdge(a: IAutoMovieVector3, b: IAutoMovieVector3): EdgeReader {
  const ab: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const span: number = AutoMovieEngineVector3.dot(ab, ab);
  if (!(span > 0)) {
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      a,
      AutoMovieEngineVector3.scale(ab, 0),
    );
    return (): IAutoMovieVector3 => ({ ...at });
  }
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const u: number = Math.min(
      1,
      Math.max(
        0,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(point, a),
          ab,
        ) / span,
      ),
    );
    return AutoMovieEngineVector3.add(a, AutoMovieEngineVector3.scale(ab, u));
  };
}

type EdgeReader = (point: IAutoMovieVector3) => IAutoMovieVector3;
