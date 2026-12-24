import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import { createFormationCycleShadowMaterials } from "./createFormationCycleShadowMaterials";
import { readFormationCycleDeformation } from "./readFormationCycleDeformation";

/** Let the materials and the shadows of a tier follow its cycle, when it has one. */
export function animateFormationTier(tier: IFormationTierRepresentation): void {
  const { cycle, materials }: IFormationTierRepresentation = tier;
  if (cycle === null) return;
  tier.shadows = createFormationCycleShadowMaterials(cycle, materials);
  for (const material of new Set(materials))
    readFormationCycleDeformation(cycle).install(material);
}