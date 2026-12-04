import type { IHumanKnotTimingExcessExcess } from "./IHumanKnotTimingExcessExcess";
import type { IHumanQuinticSegmentSegment } from "../../posture/internal/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "../../posture/internal/IHumanQuinticSegmentState";
import { prepareHumanQuinticSegmentState } from "../../posture/internal/prepareHumanQuinticSegmentState";

/*
 * The method's own bound on how far a TOPP-RA grid interval's acceleration and
 * squared speed pass the larger of their values at its two gridpoints (Pham and
 * Pham 2018; `parametrizeHumanKnots`).
 *
 * Over an interval of length Δ the path acceleration u is constant
 * (`ConstAccel`), so x = ṡ² runs linearly in s and the coordinate's
 * acceleration is f = q' u + q'' x and its squared speed h = q'² x, smooth
 * functions of s whose departure from the chord of their end values is at most
 * Δ² / 8 times their greatest second derivative: f'' = 5 q''' u + q'''' x and
 * h'' = 2 (q''² + q' q''') x + 8 q' q'' u. Each derivative's greatest magnitude
 * over the interval is bounded the same way from its own ends, the quintic's
 * fifth derivative constant, so the bound is closed-form and never below the
 * true excess.
 * Parameter segment: The path's quintic over the interval, its duration in s.
 * Returns: The stage of an interval, its start and end in the quintic's own s,
 * giving the reader of the acceleration's and the squared speed's greatest
 * excess over the coordinates from the squared path velocity at its start and
 * at its end and the constant path acceleration over it.
 */
export function prepareHumanKnotTimingExcess(
  segment: IHumanQuinticSegmentSegment,
): (
  a: number,
  b: number,
) => (xa: number, xb: number, u: number) => IHumanKnotTimingExcessExcess {
  const T: number = segment.end;
  const coordinates: readonly ICoordinate[] = segment.coefficients.map(
    (c: readonly number[]): ICoordinate => ({
      snap: prepareSnap(c, T),
      fifth: Math.abs((120 * c[5]!) / T ** 5),
    }),
  );
  const stateAt: ReturnType<typeof prepareHumanQuinticSegmentState> =
    prepareHumanQuinticSegmentState(segment);
  return (a: number, b: number) => {
    const delta: number = b - a;
    const chord: number = (delta * delta) / 8;
    const start: IHumanQuinticSegmentState = stateAt(a);
    const end: IHumanQuinticSegmentState = stateAt(b);
    const bounds: readonly IBound[] = coordinates.map(
      ({ snap, fifth }: ICoordinate, k: number): IBound => {
        const m4: number = Math.max(snap(a), snap(b));
        const m3: number =
          Math.max(Math.abs(start.jerk[k]!), Math.abs(end.jerk[k]!)) +
          chord * fifth;
        const m2: number =
          Math.max(
            Math.abs(start.acceleration[k]!),
            Math.abs(end.acceleration[k]!),
          ) +
          chord * m4;
        const m1: number =
          Math.max(Math.abs(start.velocity[k]!), Math.abs(end.velocity[k]!)) +
          chord * m3;
        return {
          snap: m4,
          jerk: 5 * m3,
          speed: 2 * (m2 * m2 + m1 * m3),
          cross: 8 * m1 * m2,
        };
      },
    );
    return (
      xa: number,
      xb: number,
      u: number,
    ): IHumanKnotTimingExcessExcess => {
      const x: number = Math.max(xa, xb);
      let acceleration: number = 0;
      let speed: number = 0;
      for (const bound of bounds) {
        acceleration = Math.max(
          acceleration,
          chord * (bound.jerk * Math.abs(u) + bound.snap * x),
        );
        speed = Math.max(
          speed,
          chord * (bound.speed * x + bound.cross * Math.abs(u)),
        );
      }
      return { acceleration, speed };
    };
  };
}

/*
 * A coordinate's fourth derivative's magnitude.
 * Parameter c: Its coefficients.
 * Parameter T: The quintic's duration.
 * Returns: The reader at the quintic's own s.
 */
function prepareSnap(c: readonly number[], T: number): (s: number) => number {
  const constant: number = 24 * c[4]!;
  const linear: number = 120 * c[5]!;
  const fourth: number = T ** 4;
  return (s: number): number =>
    Math.abs((constant + linear * (s / T)) / fourth);
}

/*
 * A coordinate's fourth derivative and its constant fifth's magnitude.
 */
interface ICoordinate {
  snap: (s: number) => number;
  fifth: number;
}

/*
 * A coordinate's bounds over an interval: the factors of the path's
 * acceleration and squared velocity.
 */
interface IBound {
  snap: number;
  jerk: number;
  speed: number;
  cross: number;
}
