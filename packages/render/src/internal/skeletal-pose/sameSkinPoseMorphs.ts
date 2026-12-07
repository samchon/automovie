import type { ISkinPoseMorph } from "./ISkinPoseMorph";
import { readSkinAttributeVersion } from "./readSkinAttributeVersion";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";

/**
 * Whether the cached morphs still describe the live ones: the same count and
 * influences, and for every live influence the same attribute at the same
 * version. A target at zero influence may change freely.
 */
export function sameSkinPoseMorphs(
  cached: readonly ISkinPoseMorph[],
  targets: readonly SkinPoseAttribute[],
  influences: readonly number[],
): boolean {
  if (cached.length !== targets.length) return false;
  for (let i: number = 0; i < cached.length; ++i) {
    const { attribute, version, weight }: ISkinPoseMorph = cached[i]!;
    if (
      weight !== influences[i] ||
      (weight !== 0 &&
        (attribute !== targets[i] ||
          version !== readSkinAttributeVersion(attribute)))
    )
      return false;
  }
  return true;
}
