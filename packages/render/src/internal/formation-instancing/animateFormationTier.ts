import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import { createFormationClipShadowMaterials } from "./createFormationClipShadowMaterials";
import { readFormationClipDeformation } from "./readFormationClipDeformation";

/** Let the materials and the shadows of a tier follow its cycle, when it has one. */
export function animateFormationTier(tier: IFormationTierRepresentation): void {
  const { cycle, materials }: IFormationTierRepresentation = tier;
  if (cycle === null) return;
  tier.shadows = createFormationClipShadowMaterials(cycle, materials);
  for (const material of new Set(materials))
    readFormationClipDeformation(cycle).install(material);
}
