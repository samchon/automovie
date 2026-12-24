import type * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";
import { readFormationCycleMatrix } from "./readFormationCycleMatrix";

/**
 * Read and linearly mix two neighboring canonical baked samples into a CPU
 * rest-to-posed matrix, closing the last sample back into the first, or staying
 * at the last where the take is played once. Valid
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
  const { samples, once }: IAutoMovieRenderFormationCycleTake = take;
  const scaled: number = once
    ? Math.min(Math.max(position, 0), 1) * (samples - 1)
    : (position - Math.floor(position)) * samples;
  const first: number = Math.floor(scaled);
  const blend: number = scaled - first;
  const second: number = once
    ? Math.min(first + 1, samples - 1)
    : (first + 1) % samples;
  return readFormationCycleMatrix({
    matrices: take.matrices,
    part,
    samples,
    sample: first,
    blend: { second, share: blend },
  });
}
