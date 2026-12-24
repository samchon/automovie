import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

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
  // Half of the angle over which the arc goes: sin(x) / x is the distance over the length.
  let [low, high]: [number, number] = [0, Math.PI];
  for (let turn: number = 0; turn < HALVINGS; ++turn) {
    const middle: number = (low + high) / 2;
    if (Math3.sin(middle) * whole > apart * middle) low = middle;
    else high = middle;
  }
  const radius: number = whole / (2 * high);
  // So flat an arc is its chord.
  if (!(radius * (1 -
    Math3.cos(high)) >
    0))
    return (way) => [(way * apart) / whole, 0];
  return (way) => {
    const angle: number = high - way / radius;
    return [
      radius * (Math3.sin(high) - Math3.sin(angle)),
      radius * (Math3.cos(angle) - Math3.cos(high)),
    ];
  };
}

/** Halvings after which the angle of the arc is known to the last bit. */
const HALVINGS: number = 60;
