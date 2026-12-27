import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

const { writeSineCosine } = AutoMovieGeometryBinary64Operations;

/**
 * Place a point on the arc of a circle with a given length between two ends.
 *
 * @param whole Length of the arc.
 * @param apart Distance of both ends, at most `whole`.
 * @returns For the way along the arc its share of the chord and how far it lies beside it, metres
 *   both.
 */
export function layArc(
  whole: number,
  apart: number,
): (
  way: number,
) => readonly [along: number, deep: number] {
  if (apart >= whole) return (way) => [(way * apart) / whole, 0];
  // Half of the angle over which the arc goes: sin(x) / x is the distance over the length.
  const trig: Float64Array = new Float64Array(2);
  let high: number;
  let sinHigh: number = 0;
  let cosHigh: number = 1;
  let hasTrig: boolean = false;
  if (apart <= 0) {
    high = Math.PI;
  } else {
    const ratio: number = apart / whole;
    const deficit: number = (whole - apart) / whole;
    if (deficit < SHALLOW_DEFICIT) {
      // For x < 0.078 rad, the 5-term even series for sin(x)/x - 1 has truncation error < 8e-24,
      // avoiding sin(x) - x cancellation in binary64.
      let angle: number = Math.sqrt(
        6 * deficit * (1 + deficit * (0.3 + (18 / 175) * deficit)),
      );
      for (let turn: number = 0; turn < 4; ++turn) {
        const x2: number = angle * angle;
        const value: number = x2 * (
          -1 / 6 + x2 * (
            1 / 120 + x2 * (
              -1 / 5040 + x2 * (1 / 362_880 - x2 / 39_916_800)
            )
          )
        ) + deficit;
        const slope: number = angle * (
          -1 / 3 + x2 * (
            1 / 30 + x2 * (
              -1 / 840 + x2 * (1 / 45_360 - x2 / 3_991_680)
            )
          )
        );
        const step: number = slope < 0 ? value / slope : 0;
        angle -= step;
        if (Math.abs(step) <= Number.EPSILON * angle) break;
      }
      high = angle;
    } else {
      let low: number = 0;
      high = Math.PI;
      let angle: number;
      if (ratio >= 0.5) {
        angle = Math.sqrt(
          6 * deficit * (1 + deficit * (0.3 + (18 / 175) * deficit)),
        );
      } else {
        const y1: number = (Math.PI * ratio) / (1 + ratio);
        angle = Math.PI - (Math.PI * ratio + (y1 * y1 * y1) / 6) / (1 + ratio);
      }
      if (angle <= low || angle >= high) angle = 0.5 * (low + high);
      for (let turn: number = 0; turn < HALVINGS; ++turn) {
        writeSineCosine(angle, trig, 0);
        const sinA: number = trig[0]!;
        const cosA: number = trig[1]!;
        const value: number = sinA * whole - apart * angle;
        if (value > 0) low = angle;
        else high = angle;
        const tol: number = 2 * Number.EPSILON * Math.max(1, angle);
        if (value === 0 || high - low <= tol) {
          high = angle;
          sinHigh = sinA;
          cosHigh = cosA;
          hasTrig = true;
          break;
        }
        const slope: number = cosA * whole - apart;
        const step: number = slope < 0 ? value / slope : 0;
        const next: number = angle - step;
        if (slope < 0 && Math.abs(step) <= tol && next >= low && next <= high) {
          high = next;
          break;
        }
        angle = slope < 0 && next > low && next < high
          ? next
          : 0.5 * (low + high);
      }
    }
  }
  const radius: number = whole / (2 * high);
  if (!hasTrig) {
    writeSineCosine(high, trig, 0);
    sinHigh = trig[0]!;
    cosHigh = trig[1]!;
  }
  const oneMinusCosHigh: number = cosHigh >= 0
    ? (sinHigh * sinHigh) / (1 + cosHigh)
    : 1 - cosHigh;
  // So flat an arc is its chord.
  if (radius * oneMinusCosHigh <= 0)
    return (way) => [(way * apart) / whole, 0];
  return (way) => {
    const angle: number = high - way / radius;
    writeSineCosine(angle, trig, 0);
    const sinA: number = trig[0]!;
    const cosA: number = trig[1]!;
    const oneMinusCosA: number = cosA >= 0
      ? (sinA * sinA) / (1 + cosA)
      : 1 - cosA;
    return [
      radius * (sinHigh - sinA),
      radius * (oneMinusCosHigh - oneMinusCosA),
    ];
  };
}

/**
 * Dimensionless deficit threshold `1 - apart / whole < 1e-3` (`high < 0.078 rad`),
 * below which the 5-term even series for `sin(x)/x - 1` avoids binary64 cancellation
 * with truncation error below `8e-24`.
 */
const SHALLOW_DEFICIT: number = 1e-3;

/** Halvings after which the angle of the arc is known to the last bit. */
const HALVINGS: number = 60;
