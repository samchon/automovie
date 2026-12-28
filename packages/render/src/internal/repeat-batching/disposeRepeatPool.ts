import type * as THREE from "three";

import type { IRepeatPool } from "./IRepeatPool";
import { REPEAT_POOLS } from "./REPEAT_POOLS";

/** Release what a renderer keeps to draw repeated meshes; a later draw makes it again. */
export function disposeRepeatPool(
  renderer: Pick<THREE.WebGLRenderer, "render">,
): void {
  const pool: IRepeatPool | undefined = REPEAT_POOLS.get(renderer);
  if (pool === undefined) return;
  REPEAT_POOLS.delete(renderer);
  for (const batch of pool.batches) batch.dispose();
  pool.batches.length = 0;
  pool.states.length = 0;
  pool.geometry.dispose();
  pool.material.dispose();
}
