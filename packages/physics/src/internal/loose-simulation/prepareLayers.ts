import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { ILooseLayer } from "./ILooseLayer";

/**
 * Read measured layers as depths over the pressure that all of them carry alike.
 *
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: an elastic foundation, whose
 *   pressure at a place follows from the depth there alone.
 */
export function prepareLayers(layers: readonly ILooseLayer[]): ILayers {
  const all: readonly { readonly side: 0 | 1; readonly knots: IKnots }[] = layers.map(
    ({ side, pressed }) => ({ side, knots: listKnots(pressed) }),
  );
  return {
    pressures: [...new Set(all.flatMap(({ knots }) => knots.map(([pressure]) => pressure)))].sort(
      (a, b) => a - b,
    ),
    reach: (pressure, last) => {
      const depths: [number, number] = [0, 0];
      for (const { side, knots } of all)
        depths[side] += readDepth(knots, pressure, last);
      return depths;
    },
  };
}

/** Pressure and depth at the ends of the straight parts of a measured layer. */
type IKnots = readonly (readonly [pressure: number, depth: number])[];

/** What layers that are pressed one behind the other do together. */
interface ILayers {
  /** Every pressure at which one of them changes, rising. */
  readonly pressures: readonly number[];

  /**
   * Metres by which the layers of the first and those of the second side give way under a
   * pressure. A layer may give way at one pressure from one depth to another, so the least or
   * the greatest ones are asked for.
   */
  readonly reach: (
    pressure: number,
    last: boolean,
  ) => readonly [first: number, second: number];
}

/** From nothing through the rows to the depth that no force passes. */
function listKnots(
  { area, rows, greatest }: IAutoMovieRigMaterial.IPressed,
): IKnots {
  const knots: [number, number][] = [
    [0, 0],
    ...rows.map(({ force, depth }): [number, number] => [force / area, depth]),
  ];
  const [[before, near], [last, far]] = [
    knots[knots.length - 2],
    knots[knots.length - 1],
  ];
  if (greatest > far)
    knots.push([last + ((last - before) / (far - near)) * (greatest - far), greatest]);
  return knots;
}

/** Depth of a layer under a pressure: the least or the greatest one that it has there. */
function readDepth(knots: IKnots, pressure: number, last: boolean): number {
  let depth: number = 0;
  for (let k: number = 1; k < knots.length; ++k) {
    const [[from, near], [to, far]] = [knots[k - 1], knots[k]];
    if (pressure >= to) {
      if (pressure > to || last || to > from) depth = far;
    } else if (pressure > from)
      return near +
      ((far -
      near) *
      (pressure -
      from)) / (to -
      from);
  }
  return depth;
}
