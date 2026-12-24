import type { IFlowSolid } from "./IFlowSolid";
import type { IFlowSunk } from "./IFlowSunk";
import type { IFlowSurface } from "./IFlowSurface";
import { measureSubmerged } from "./measureSubmerged";
import { shareTriangle } from "./shareTriangle";

/**
 * Read which part of a solid a fluid surrounds.
 *
 * @param inside Whether the fluid lies below the surfaces. Otherwise it fills all space
 *   except there, since another fluid has that place.
 * @param width Metres of depth over which a level face of an open surface comes in at least.
 */
export function readSunk(
  solid: IFlowSolid,
  surfaces: readonly IFlowSurface[],
  inside: boolean,
  width: number,
): IFlowSunk {
  let [volume, share, change]: [number, number, number] = [0, 0, 0];
  const sum: [number, number, number] = [0, 0, 0];
  for (const { normal, height, speed, turning } of surfaces) {
    if (solid.volume === 0) {
      let [wet, whole]: [number, number] = [0, 0];
      const { faces } = solid;
      for (let at: number = 0; at < faces.length; at += 13) {
        const [a, b, c] = [0, 3, 6].map((k) =>
          height + normal[0] * faces[at + k] + normal[1] * faces[at + k + 1] + normal[2] * faces[at + k + 2]);
        wet += faces[at + 12] * shareTriangle(a, b, c, width);
        whole += faces[at + 12];
      }
      share += whole === 0 ? 0 : wet / whole;
      continue;
    }
    const part = measureSubmerged(solid, normal, height);
    volume += part.volume;
    share += part.volume / solid.volume;
    for (let axis: number = 0; axis < 3; ++axis)
      sum[axis] += part.volume * part.centre[axis];
    const [x, y, z] = part.middle;
    const sinks: number = normal[0] * (speed[0] + turning[1] * z -
      turning[2] * y)
      + normal[1] * (speed[1] + turning[2] * x -
        turning[0] * z) + normal[2] * (speed[2] + turning[0] * y -
        turning[1] * x);
    change -= (part.area * sinks) / solid.volume;
  }
  if (!inside) {
    volume = solid.volume - volume;
    for (let axis: number = 0; axis < 3; ++axis)
      sum[axis] = solid.volume * solid.centre[axis] - sum[axis];
    share = 1 - share;
    change = -change;
  }
  return {
    volume,
    share,
    change,
    centre: volume > 0
      ? [sum[0] / volume, sum[1] / volume, sum[2] / volume]
      : solid.centre,
  };
}
