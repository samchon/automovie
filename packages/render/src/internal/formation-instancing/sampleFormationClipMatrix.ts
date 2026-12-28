import type * as THREE from "three";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IAutoMovieRenderFormationClipTake } from "../../scene/formation/IAutoMovieRenderFormationClipTake";
import { readFormationClipMatrix } from "./readFormationClipMatrix";

/**
 * Read and linearly mix two neighboring canonical baked samples into a CPU
 * rest-to-posed matrix, closing the last sample back into the first, or staying
 * at the last where the take is played once. Valid
 * finite position, positive sample count and complete selected take are
 * producer premises. JavaScript arithmetic over Float32 table data follows the
 * shader law without claiming bit-identical native GLSL or observed
 * appearance.
 */
export function sampleFormationClipMatrix(
  cycle: IAutoMovieRenderFormationClip,
  part: number,
  position: number,
  take: IAutoMovieRenderFormationClipTake = cycle.active,
): THREE.Matrix4 {
  if (part < 0 || part >= cycle.names.length)
    throw new RangeError(
      `Formation cycle part ${part} is outside 0..${cycle.names.length - 1}.`,
    );
  const { samples, once }: IAutoMovieRenderFormationClipTake = take;
  let first: number;
  let blend: number;
  if (once) {
    const scaled: number = Math.min(Math.max(position, 0), 1) * (samples - 1);
    first = Math.min(Math.floor(scaled), samples - 1);
    blend = scaled - first;
  } else {
    // `position - Math.floor(position)` can round to `1` for tiny negative
    // values such as `-Number.EPSILON / 4`; wrap `scaled >= samples` back to 0.
    const wrapped: number = position - Math.floor(position);
    const scaled: number = wrapped * samples;
    if (scaled >= samples) {
      first = 0;
      blend = 0;
    } else {
      first = Math.floor(scaled);
      blend = scaled - first;
    }
  }
  const second: number = once
    ? Math.min(first + 1, samples - 1)
    : (first + 1) % samples;
  return readFormationClipMatrix({
    matrices: take.matrices,
    part,
    samples,
    sample: first,
    blend: { second, share: blend },
  });
}
