import type { IAutoMovieStagedLoose } from "@automovie/interface";

import type { ISheetAttribute } from "./ISheetAttribute";
import type { ISheetPattern } from "./ISheetPattern";

/**
 * Trace each new face to the old triangle that contains all its origins.
 *
 * One point on a shared edge takes paint from a different piece on either
 * side. Unused origins say nothing about the face.
 * An untraceable face leaves the cut without a known pattern.
 */
export function cutSheetPattern(
  previous: ISheetPattern,
  cells: Uint32Array,
  { from, points }: IAutoMovieStagedLoose,
): ISheetPattern | undefined {
  const width: number = from ? from.points.length / points : 0;
  const old: Uint32Array = previous.cells;
  const incident: Map<number, number[]> = new Map();
  for (let first: number = 0; first < old.length; first += 3)
    for (let corner: number = first; corner < first + 3; ++corner) {
      const point: number = old[corner]!;
      const faces: number[] | undefined = incident.get(point);
      if (faces) faces.push(first);
      else incident.set(point, [first]);
    }
  const thickness: Float64Array | undefined = previous.thickness
    ? new Float64Array(cells.length / 3)
    : undefined;
  const attributes: ISheetAttribute[] = previous.attributes.map((
    { name, size }: ISheetAttribute,
  ): ISheetAttribute =>
    ({ name, size, values: new Float32Array(size * cells.length) }),
  );
  const origins: number[] = [];
  const weights: number[] = [];
  const corners: number[] = [];
  for (let first: number = 0; first < cells.length; first += 3) {
    origins.length = 0;
    weights.length = 0;
    corners.length = 0;
    for (let corner: number = first; corner < first + 3; ++corner) {
      const point: number = cells[corner]!;
      if (from) {
        for (let at: number = width * point; at < width * (point + 1); ++at) {
          if (from.weights[at] === 0) continue;
          origins.push(from.points[at]!);
          weights.push(from.weights[at]!);
          corners.push(corner);
        }
      } else {
        origins.push(point);
        weights.push(1);
        corners.push(corner);
      }
    }
    const face: number | undefined = incident.get(origins[0]!)?.find(
      (at: number): boolean =>
        origins.every(
          (point: number): boolean => old[at] === point || old[at + 1] === point || old[at + 2] === point,
        ),
    );
    if (face === undefined) return undefined;
    if (thickness) thickness[first / 3] = previous.thickness![face / 3]!;
    for (const [channel, { size, values }] of attributes.entries()) {
      const source: Float32Array = previous.attributes[channel]!.values;
      for (const [i, origin] of origins.entries()) {
        const at: number = face +
          (old[face] === origin ? 0 : old[face + 1] === origin ? 1 : 2);
        for (let part: number = 0; part < size; ++part)
          values[size * corners[i]! +
            part]! +=
            weights[i]! * source[size * at +
            part]!;
      }
    }
  }
  return { cells, attributes, thickness };
}
