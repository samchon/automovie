import { DEFAULT_MORPH_LIMITS } from "./DEFAULT_MORPH_LIMITS";
import type { IMorphCounts } from "./IMorphCounts";
import type { IMorphLimits } from "./IMorphLimits";
import type { IMorphTexture } from "./IMorphTexture";
import { morphTextureSize } from "./morphTextureSize";

/**
 * Plan the textures that hold the morph targets of one drawn piece.
 *
 * Each vertex has an offset into a list of entries, and one more offset ends
 * the last vertex. An entry is a change and the number of its target: four
 * 32-bit numbers for a position, four 16-bit numbers for a normal. A piece
 * whose normals never change has no texture for them. The renderer allocates
 * this plan and the inventory prices it.
 */
export function planMorphTextures(
  counts: IMorphCounts,
  limits: IMorphLimits = DEFAULT_MORPH_LIMITS,
): IMorphTexture[] {
  if (counts.targets > limits.targets)
    throw new RangeError(`Sparse morph layout supports at most ${limits.targets} targets per region, received ${counts.targets}.`);
  const plan = (
    role: IMorphTexture["role"],
    entries: number,
    texelBytes: number,
  ): IMorphTexture => {
    const [width, height, layers] = morphTextureSize(entries, limits);
    return { role, width, height, layers, texelBytes };
  };
  const textures: IMorphTexture[] = [
    plan("positionOffsets", counts.vertices + 1, 4),
    plan("positionEntries", counts.positions, 16),
  ];
  if (counts.normals > 0)
    textures.push(plan("normalOffsets", counts.vertices + 1, 4), plan("normalEntries", counts.normals, 8));
  return textures;
}
