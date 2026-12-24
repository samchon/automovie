import type { ITake } from "@automovie/gallery";
import type * as THREE from "three";

/**
 * Hide the rigid parts of a prop that the take draws as simulated surfaces.
 *
 * @param take The take, whose surfaces name what they replace.
 * @param subject The prop.
 * @param parts The prop's drawn parts by id.
 *
 * @todo Waits for `render` to hide what a simulated surface replaces, once the
 *   compiler's record of each surface lists it. Then this function goes.
 */
export function hideReplacedParts(
  take: Pick<ITake, "textiles">,
  subject: string,
  parts: ReadonlyMap<string, THREE.Object3D>,
): void {
  for (const { replaces } of take.textiles ?? [])
    for (const replaced of replaces)
      if (replaced.subject === subject)
        parts.get(replaced.part)?.traverse((node: THREE.Object3D): void => {
          node.visible = false;
        });
}
