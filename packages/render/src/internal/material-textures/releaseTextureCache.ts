import type * as THREE from "three";

import type { ITextureCache } from "./ITextureCache";

/**
 * Attempt every distinct issued wrapper and decoded original exactly once.
 *
 * In-flight decodes are awaited first, so a teardown mid-load frees what it
 * started. A failed wrapper stays in `uncertainRetirements`. A single failure
 * keeps its identity; several are aggregated in attempt order.
 */
export async function releaseTextureCache(cache: ITextureCache): Promise<void> {
  const settled: PromiseSettledResult<THREE.Texture>[] =
    await Promise.allSettled(cache.pending.values());
  const textures: Set<THREE.Texture> = new Set(cache.issued);
  for (const result of settled)
    if (result.status === "fulfilled") textures.add(result.value);
  cache.issued.length = 0;
  cache.shared.clear();
  cache.pending.clear();
  cache.sources.clear();
  cache.bytes.clear();
  cache.origins.clear();
  const failures: unknown[] = [];
  for (const texture of textures) {
    cache.uncertainRetirements.add(texture);
    let failed: boolean = false;
    try {
      texture.dispose();
    } catch (error) {
      failed = true;
      failures.push(error);
    }
    if (!failed) cache.uncertainRetirements.delete(texture);
  }
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1)
    throw new AggregateError(failures, "Texture cache retirement failed.");
}
