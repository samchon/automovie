import * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";
import { createDefaultRenderMaterial } from "./createDefaultRenderMaterial";

/**
 * The neutral default for matter whose material nobody states, with the fault
 * `material-missing` that names it. The caller owns it.
 *
 * No matter has a colour of its own here: a liquid, a leaf and a sheet all look
 * alike until somebody states what they are made of. Both sides are drawn,
 * because nobody says whether the surface is closed.
 */
export function createUnstatedMaterial(
  subject: string,
): THREE.MeshStandardMaterial {
  const material: THREE.MeshStandardMaterial = createDefaultRenderMaterial();
  material.side = THREE.DoubleSide;
  setDrawFault(material, {
    code: "material-missing",
    message: `${subject} has no material, so it is drawn in the neutral default.`,
  });
  return material;
}
