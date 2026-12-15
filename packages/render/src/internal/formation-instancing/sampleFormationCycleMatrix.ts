import type * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";
import { readFormationCycleMatrix } from "./readFormationCycleMatrix";

/**
 * Read and linearly mix two neighboring canonical baked samples into a CPU
 * rest-to-posed matrix, closing the last sample back into the first. Valid
 * finite position, positive sample count and complete selected take are
 * producer premises. JavaScript arithmetic over Float32 table data follows the
 * shader law without claiming bit-identical native GLSL or observed
 * appearance.
 */
export function sampleFormationCycleMatrix(
  cycle: IAutoMovieRenderFormationCycle,
  part: number,
  position: number,
  take: IAutoMovieRenderFormationCycleTake = cycle.active,
): THREE.Matrix4 {
  if (part < 0 || part >= cycle.names.length)
    throw new RangeError(
      `Formation cycle part ${part} is outside 0..${cycle.names.length - 1}.`,
    );
  const wrapped: number = position - Math.floor(position);
  const scaled: number = wrapped * cycle.samples;
  const first: number = Math.floor(scaled);
  const blend: number = scaled - first;
  const second: number = (first + 1) % cycle.samples;
  return readFormationCycleMatrix({
    matrices: take.matrices,
    part,
    samples: cycle.samples,
    sample: first,
    blend: { second, share: blend },
  });
}
