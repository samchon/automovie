import type * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import { mountHumanCartoonMark } from "./mountHumanCartoonMark";

/**
 * Bind one cartoon mark to the numbers its shape follows from.
 *
 * The writer shapes and mounts the mark only when a number differs from the
 * last mounted ones. A write that throws forgets them, so the next call writes
 * again.
 */
export function prepareCartoonMarkWriter(
  part: THREE.Mesh,
  head: AutoMovieRenderHumanCartoon.IHeadBounds,
): (inputs: readonly number[], shape: () => void) => void {
  let mounted: readonly number[] | undefined;
  return (inputs: readonly number[], shape: () => void): void => {
    if (
      mounted?.every(
        (value: number, index: number): boolean => value === inputs[index],
      )
    )
      return;
    mounted = undefined;
    shape();
    mountHumanCartoonMark(part, head);
    mounted = inputs;
  };
}
