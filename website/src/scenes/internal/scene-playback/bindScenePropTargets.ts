import type * as THREE from "three";

import { SceneTrack } from "@automovie/gallery";
import type { IScenePropBinding } from "./IScenePropBinding";

/**
 * Bind a prop group's packed entries to the objects they place, once at mount.
 *
 * The frame entry places the prop's group. Each `part:` entry places the model
 * part of that name; an entry whose part the model does not draw gets no
 * binding, so a seek never decodes it.
 *
 * After three.js `src/animation/PropertyBinding.js`: `PropertyBinding.bind`
 * resolves a track's node by name once, through `PropertyBinding.findNode`,
 * and every later `setValue` writes the bound node.
 *
 * @param order The group's entry order: `frame`, then its parts.
 * @param offset The group's first packed value within a frame.
 * @param frame The object the frame entry places.
 * @param parts The model's parts by name.
 * @returns The bindings, the frame's first.
 */
export function bindScenePropTargets(
  order: readonly string[],
  offset: number,
  frame: THREE.Object3D,
  parts: ReadonlyMap<string, THREE.Object3D>,
): IScenePropBinding[] {
  const bindings: IScenePropBinding[] = [{ target: frame, offset }];
  for (let entry: number = 1; entry < order.length; entry++) {
    const target: THREE.Object3D | undefined = parts.get(
      order[entry]!.slice(SceneTrack.PROP_PART.length),
    );
    if (target !== undefined)
      bindings.push({ target, offset: offset + entry * SceneTrack.STRIDE });
  }
  return bindings;
}
