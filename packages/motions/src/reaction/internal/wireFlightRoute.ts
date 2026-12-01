import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
export function prepareWireFlightRoute(
  points: readonly IAutoMovieVector3[],
  route: IAutoMovieMotionHumanWireFlight.Route,
): wireFlightRoute.IRoute {
  return route === "curve" ? prepareCurve(points) : preparePolyline(points);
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

function preparePolyline(
  points: readonly IAutoMovieVector3[],
): wireFlightRoute.IRoute {
  const lengths: number[] = [0];
  for (let k: number = 1; k < points.length; ++k)
    lengths.push(
      lengths[k - 1]! +
        AutoMovieEngineVector3.distance(points[k - 1]!, points[k]!),
    );
  const locate: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      lengths.length,
      (index: number): number => lengths[index]!,
      "previous",
    );
  const spans: readonly number[] = lengths
    .slice(1)
    .map((length: number, k: number): number => length - lengths[k]!);
  return {
    lengths,
    total: lengths.at(-1)!,
    at(distance: number): IAutoMovieVector3 {
      const k: number = locate(distance);
      const span: number = spans[k]!;
      return AutoMovieEngineVector3.lerp(
        points[k]!,
        points[k + 1]!,
        span > 0 ? (distance - lengths[k]!) / span : 0,
      );
    },
  };
}

function prepareCurve(
  points: readonly IAutoMovieVector3[],
): wireFlightRoute.IRoute {
  // A repeated point adds no segment; every authored point is still passed, at
  // its first copy's place.
  const distinct: IAutoMovieVector3[] = [points[0]!];
  const places: number[] = [0];
  for (let k: number = 1; k < points.length; ++k) {
    if (AutoMovieEngineVector3.distance(points[k]!, distinct.at(-1)!) > 0)
      distinct.push(points[k]!);
    places.push(distinct.length - 1);
  }
  if (distinct.length < 3) {
    const line: wireFlightRoute.IRoute = preparePolyline(distinct);
    return {
      ...line,
      lengths: places.map((place: number): number => line.lengths[place]!),
    };
  }
  // Reflected end points give the end segments a tangent along their chord.
  const n: number = distinct.length;
  const padded: IAutoMovieVector3[] = [
    reflect(distinct[0]!, distinct[1]!),
    ...distinct,
    reflect(distinct[n - 1]!, distinct[n - 2]!),
  ];
  // The pieces between samples and each segment's end by arc length.
  const pieces: IPiece[] = [];
  const ends: number[] = [0];
  let distance: number = 0;
  let previous: IAutoMovieVector3 = distinct[0]!;
  for (let segment: number = 0; segment < n - 1; ++segment) {
    const point: (u: number) => IAutoMovieVector3 = prepareSegment(
      padded[segment]!,
      padded[segment + 1]!,
      padded[segment + 2]!,
      padded[segment + 3]!,
    );
    for (let i: number = 1; i <= wireFlightRoute.SAMPLES; ++i) {
      const from: number = (i - 1) / wireFlightRoute.SAMPLES;
      const u: number = i / wireFlightRoute.SAMPLES;
      const next: IAutoMovieVector3 = point(u);
      const end: number =
        distance + AutoMovieEngineVector3.distance(previous, next);
      pieces.push({
        point,
        start: distance,
        span: end - distance,
        from,
        rise: u - from,
      });
      distance = end;
      previous = next;
    }
    ends.push(distance);
  }
  // The last key is only the last piece's end.
  const locate: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      pieces.length + 1,
      (index: number): number => pieces[index]!.start,
      "previous",
    );
  return {
    lengths: places.map((place: number): number => ends[place]!),
    total: distance,
    at(distance: number): IAutoMovieVector3 {
      const { point, start, span, from, rise }: IPiece =
        pieces[locate(distance)]!;
      const ratio: number =
        span > 0 ? Math.min(1, Math.max(0, (distance - start) / span)) : 0;
      return point(from + rise * ratio);
    },
  };
}

/*
 * A reader of one centripetal Catmull-Rom segment between p1 and p2, at its own
 * parameter u in [0, 1].
 */
function prepareSegment(
  p0: IAutoMovieVector3,
  p1: IAutoMovieVector3,
  p2: IAutoMovieVector3,
  p3: IAutoMovieVector3,
): (u: number) => IAutoMovieVector3 {
  const t0: number = 0;
  const t1: number = t0 + knot(p0, p1);
  const t2: number = t1 + knot(p1, p2);
  const t3: number = t2 + knot(p2, p3);
  const span: number = t2 - t1;
  const early: IBlend = prepareBlend(t0, t1);
  const own: IBlend = prepareBlend(t1, t2);
  const late: IBlend = prepareBlend(t2, t3);
  const entering: IBlend = prepareBlend(t0, t2);
  const leaving: IBlend = prepareBlend(t1, t3);
  return (u: number): IAutoMovieVector3 => {
    const t: number = t1 + span * u;
    const a1: IAutoMovieVector3 = early(p0, p1, t);
    const a2: IAutoMovieVector3 = own(p1, p2, t);
    const a3: IAutoMovieVector3 = late(p2, p3, t);
    const b1: IAutoMovieVector3 = entering(a1, a2, t);
    const b2: IAutoMovieVector3 = leaving(a2, a3, t);
    return own(b1, b2, t);
  };
}

// The centripetal knot interval: the square root of the chord.
function knot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.sqrt(AutoMovieEngineVector3.distance(a, b));
}

/*
 * Two points blended between two knots.
 */
interface IBlend {
  (a: IAutoMovieVector3, b: IAutoMovieVector3, t: number): IAutoMovieVector3;
}

function prepareBlend(ta: number, tb: number): IBlend {
  const span: number = tb - ta;
  return (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 => AutoMovieEngineVector3.lerp(a, b, (t - ta) / span);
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

/*
 * One piece of the arc-length table: its segment's reader, the distance it
 * starts at and spans, and the segment's u it starts at and rises by.
 */
interface IPiece {
  point: (u: number) => IAutoMovieVector3;
  start: number;
  span: number;
  from: number;
  rise: number;
}
