import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanWireFlight,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A wire flight's route by arc length: straight between its points, or one
 * centripetal Catmull-Rom curve through every point. The centripetal knots
 * (alpha 1/2) keep the curve free of cusps and self-intersections within a
 * segment (Yuksel, Schaefer and Keyser 2011, Computer-Aided Design 43:747),
 * and the Barry-Goldman pyramid evaluates it (Barry and Goldman 1988,
 * SIGGRAPH 22:199). The curve passes each authored point exactly, so a
 * mandatory waypoint stays authoritative; it bows between them and declares
 * no other bound.
 */
export function wireFlightRoute(
  points: readonly IAutoMovieVector3[],
  route: IAutoMovieMotionHumanWireFlight.Route,
): wireFlightRoute.IRoute {
  return route === "curve" ? curve(points) : polyline(points);
}

export namespace wireFlightRoute {
  /*
   * A route sampled by arc length.
   */
  export interface IRoute {
    /*
     * Each authored point's distance along the route, metres.
     */
    lengths: number[];

    /*
     * The route's whole length, metres.
     */
    total: number;

    /*
     * The point at a distance along the route, world metres.
     */
    at(distance: number): IAutoMovieVector3;
  }

  /*
   * Chord samples per curve segment for its arc-length table.
   */
  export const SAMPLES: number = 48;
}

function polyline(
  points: readonly IAutoMovieVector3[],
): wireFlightRoute.IRoute {
  const lengths: number[] = [0];
  for (let k: number = 1; k < points.length; ++k)
    lengths.push(
      lengths[k - 1]! +
        AutoMovieEngineVector3.distance(points[k - 1]!, points[k]!),
    );
  return {
    lengths,
    total: lengths.at(-1)!,
    at(distance: number): IAutoMovieVector3 {
      let k: number = 1;
      while (k < lengths.length - 1 && lengths[k]! < distance) ++k;
      const span: number = lengths[k]! - lengths[k - 1]!;
      const u: number = span > 0 ? (distance - lengths[k - 1]!) / span : 0;
      return AutoMovieEngineVector3.lerp(points[k - 1]!, points[k]!, u);
    },
  };
}

function curve(points: readonly IAutoMovieVector3[]): wireFlightRoute.IRoute {
  // A repeated point adds no segment; every authored point is still passed.
  const distinct: IAutoMovieVector3[] = [points[0]!];
  const owner: number[] = [0];
  for (let k: number = 1; k < points.length; ++k)
    if (AutoMovieEngineVector3.distance(points[k]!, distinct.at(-1)!) > 0) {
      distinct.push(points[k]!);
      owner.push(k);
    }
  if (distinct.length < 3) {
    const line: wireFlightRoute.IRoute = polyline(distinct);
    return { ...line, lengths: spread(line.lengths) };
  }
  // Reflected end points give the end segments a tangent along their chord.
  const n: number = distinct.length;
  const padded: IAutoMovieVector3[] = [
    reflect(distinct[0]!, distinct[1]!),
    ...distinct,
    reflect(distinct[n - 1]!, distinct[n - 2]!),
  ];
  // The arc-length table: segment, parameter and distance at each sample.
  const table: ISample[] = [{ segment: 0, u: 0, distance: 0 }];
  const ends: number[] = [0];
  let previous: IAutoMovieVector3 = distinct[0]!;
  for (let segment: number = 0; segment < n - 1; ++segment) {
    for (let i: number = 1; i <= wireFlightRoute.SAMPLES; ++i) {
      const u: number = i / wireFlightRoute.SAMPLES;
      const point: IAutoMovieVector3 = evaluate(padded, segment, u);
      table.push({
        segment,
        u,
        distance:
          table.at(-1)!.distance +
          AutoMovieEngineVector3.distance(previous, point),
      });
      previous = point;
    }
    ends.push(table.at(-1)!.distance);
  }
  return {
    lengths: spread(ends),
    total: ends.at(-1)!,
    at(distance: number): IAutoMovieVector3 {
      let low: number = 0;
      let high: number = table.length - 1;
      while (high - low > 1) {
        const middle: number = (low + high) >> 1;
        if (table[middle]!.distance < distance) low = middle;
        else high = middle;
      }
      const a: ISample = table[low]!;
      const b: ISample = table[high]!;
      const span: number = b.distance - a.distance;
      const share: number =
        span > 0 ? Math.min(1, Math.max(0, (distance - a.distance) / span)) : 0;
      // Adjacent samples share a segment unless b opens the next one.
      const from: number = a.segment === b.segment ? a.u : 0;
      return evaluate(padded, b.segment, from + (b.u - from) * share);
    },
  };

  // Each authored point's distance, a repeated point at its first copy's.
  function spread(distances: readonly number[]): number[] {
    const out: number[] = [];
    let k: number = 0;
    for (let i: number = 0; i < points.length; ++i) {
      while (k + 1 < owner.length && owner[k + 1]! <= i) ++k;
      out.push(distances[k]!);
    }
    return out;
  }
}

/*
 * One centripetal Catmull-Rom segment between padded points segment + 1 and
 * segment + 2, at its own parameter u in [0, 1].
 */
function evaluate(
  padded: readonly IAutoMovieVector3[],
  segment: number,
  u: number,
): IAutoMovieVector3 {
  const p0: IAutoMovieVector3 = padded[segment]!;
  const p1: IAutoMovieVector3 = padded[segment + 1]!;
  const p2: IAutoMovieVector3 = padded[segment + 2]!;
  const p3: IAutoMovieVector3 = padded[segment + 3]!;
  const t0: number = 0;
  const t1: number = t0 + knot(p0, p1);
  const t2: number = t1 + knot(p1, p2);
  const t3: number = t2 + knot(p2, p3);
  const t: number = t1 + (t2 - t1) * u;
  const a1: IAutoMovieVector3 = blend(p0, p1, t0, t1, t);
  const a2: IAutoMovieVector3 = blend(p1, p2, t1, t2, t);
  const a3: IAutoMovieVector3 = blend(p2, p3, t2, t3, t);
  const b1: IAutoMovieVector3 = blend(a1, a2, t0, t2, t);
  const b2: IAutoMovieVector3 = blend(a2, a3, t1, t3, t);
  return blend(b1, b2, t1, t2, t);
}

// The centripetal knot interval: the square root of the chord.
function knot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.sqrt(AutoMovieEngineVector3.distance(a, b));
}

function blend(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  ta: number,
  tb: number,
  t: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.lerp(a, b, (t - ta) / (tb - ta));
}

function reflect(
  end: IAutoMovieVector3,
  next: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.scale(end, 2),
    next,
  );
}

interface ISample {
  segment: number;
  u: number;
  distance: number;
}
