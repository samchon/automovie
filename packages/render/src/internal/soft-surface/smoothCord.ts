import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ICordCurve } from "./ICordCurve";

/**
 * Draw a smooth curve through the particles of a cord and divide it until no
 * chord leaves it by more than `error`, metres. The particles stay on it, and
 * the radius and the twist change evenly between two of them.
 *
 * Every span is a cubic of the centripetal Catmull-Rom curve, which has no loop
 * or cusp within a span, and takes the number of chords that Wang's formula
 * gives for its control points.
 *
 * @reference C. Yuksel, S. Schaefer, J. Keyser, "Parameterization and
 *   Applications of Catmull-Rom Curves", Computer-Aided Design 43(7), 2011.
 * @reference G. Wang, "The Subdivision Method for Finding the Intersection
 *   between Two Bezier Curves or Surfaces", Zhejiang University Journal, 1984.
 */
export function smoothCord(curve: ICordCurve, error: number): ICordCurve {
  const { points, radii, twists, closed }: ICordCurve = curve;
  const last: number = radii.length - 1;
  function at(index: number): IPoint {
    const i: number = closed ? (index + last) % last : index;
    return [points[i * 3]!, points[i * 3 + 1]!, points[i * 3 + 2]!];
  }
  const smooth: number[] = points.slice(0, 3);
  const widths: number[] = [radii[0]!];
  const turns: number[] = [twists[0]!];
  for (let i: number = 0; i < last; ++i) {
    const p1: IPoint = at(i);
    const p2: IPoint = at(i + 1);
    // The inner control points of the span as a cubic Bezier curve. An open end
    // has no neighbour, so its span bends evenly as a parabola.
    const from: IPoint | null = closed || i > 0
      ? handle(at(i - 1), p1, p2)
      : null;
    const to: IPoint | null = closed || i + 1 < last
      ? handle(at(i + 2), p2, p1)
      : null;
    const b1: IPoint = from ?? level(p1, to ?? third(p2, p1), p2);
    const b2: IPoint = to ?? level(p2, from ?? third(p1, p2), p1);
    const bend: number = Math.max(
      AutoMovieGeometryMath.hypot(
        ...map((k: number): number => p1[k]! - 2 * b1[k]! + b2[k]!),
      ),
      AutoMovieGeometryMath.hypot(
        ...map((k: number): number => b1[k]! - 2 * b2[k]! + p2[k]!),
      ),
    );
    const chords: number = Math.max(
      1,
      Math.ceil(Math.sqrt((0.75 * bend) / error)),
    );
    for (let chord: number = 1; chord <= chords; ++chord) {
      const t: number = chord / chords;
      const s: number = 1 - t;
      smooth.push(...(chord === chords
        ? p2
        : map((k: number): number =>
            s * s * s * p1[k]! + 3 * s * s * t * b1[k]! +
            3 * s * t * t * b2[k]! + t * t * t * p2[k]!)));
      widths.push(s * radii[i]! + t * radii[i + 1]!);
      turns.push(s * twists[i]! + t * twists[i + 1]!);
    }
  }
  return { points: smooth, radii: widths, twists: turns, closed };
}

/** A point as its three coordinates. */
type IPoint = readonly [number, number, number];

function map(read: (axis: number) => number): IPoint {
  return [read(0), read(1), read(2)];
}

/** The control point beside `here` on the way to `next`, coming from `before`. */
function handle(before: IPoint, here: IPoint, next: IPoint): IPoint {
  const a: number = span(before, here);
  const b: number = span(here, next);
  return map((k: number): number =>
    (a * a * next[k]! - b * b * before[k]! + (2 * a * a + 3 * a * b + b * b) * here[k]!) /
    (3 * a * (a + b)));
}

/** The point a third of the way from `here` to `next`. */
function third(here: IPoint, next: IPoint): IPoint {
  return map((k: number): number => (2 * here[k]! + next[k]!) / 3);
}

/** The control point beside `end` that makes the span with `other` a parabola. */
function level(end: IPoint, other: IPoint, far: IPoint): IPoint {
  return map((k: number): number => (end[k]! + 3 * other[k]! - far[k]!) / 3);
}

/** The centripetal knot span, the square root of the distance. */
function span(a: IPoint, b: IPoint): number {
  return Math.sqrt(
    AutoMovieGeometryMath.hypot(...map((k: number): number => a[k]! - b[k]!)),
  );
}
