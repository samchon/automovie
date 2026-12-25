import type * as THREE from "three";

import { SCENE_NODE_IDS } from "./SCENE_NODE_IDS";
import { colorMaskAddresses } from "./colorMaskAddresses";

/** The addresses of a scene's children in their order, and the colour of each. */
interface ISceneMaskColors {
  readonly addresses: readonly string[];
  readonly colors: ReadonlyMap<string, THREE.Color>;
}

/**
 * Give each child of a scene its address and its colour in a mask without a palette.
 *
 * The address is the declared node or the name. Children of one name are told
 * apart by their order among themselves.
 */
export function readSceneMaskColors(scene: THREE.Scene): ISceneMaskColors {
  const seen: Map<string, number> = new Map();
  const addresses: string[] = scene.children.map(
    (child: THREE.Object3D): string => {
      const id: string = SCENE_NODE_IDS.get(child) ?? child.name;
      const count: number = seen.get(id) ?? 0;
      seen.set(id, count + 1);
      return count === 0 && id !== "" ? id : `${id}#${count}`;
    },
  );
  return { addresses, colors: colorMaskAddresses(addresses) };
}
