import type * as THREE from "three";

import { GUIDE_MATERIALS } from "./GUIDE_MATERIALS";
import type { IMaterialSwap } from "./IMaterialSwap";
import { restoreRenderModeState } from "./restoreRenderModeState";

/**
 * Keep the replacements of a drawn pass until the same pass has been drawn again.
 *
 * Three deletes a shader program with the last material that uses it. If the replacements
 * went with their picture, the next picture of the pass would compile the same programs
 * again. They go at the latest with an original that they stood for, so no replacement
 * outlives its scene.
 *
 * @returns The operation that lets go of the replacements of the picture before, if any.
 */
export function keepGuideMaterials(
  scene: THREE.Scene,
  mode: string,
  swaps: readonly IMaterialSwap[],
  made: Iterable<THREE.Material>,
): readonly (() => void)[] {
  const kept: Map<string, () => void> = GUIDE_MATERIALS.get(scene) ?? new Map();
  GUIDE_MATERIALS.set(scene, kept);
  const before: (() => void) | undefined = kept.get(mode);
  const originals: ReadonlySet<THREE.Material> = new Set(
    swaps.flatMap(
      ({ material }: IMaterialSwap): THREE.Material | THREE.Material[] => material,
    ),
  );
  function release(): void {
    for (const original of originals)
      original.removeEventListener("dispose", release);
    if (kept.get(mode) === release) kept.delete(mode);
    restoreRenderModeState(
      [...made].map(
        (material: THREE.Material): (() => void) => (): void =>
          material.dispose(),
      ),
    );
  }
  for (const original of originals)
    original.addEventListener("dispose", release);
  kept.set(mode, release);
  return before === undefined ? [] : [before];
}
