import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import { SCENE_NODE_IDS } from "./SCENE_NODE_IDS";
import { colorMaskAddresses } from "./colorMaskAddresses";

/** The addresses of a scene's children in their order, and the colour of each. */
interface ISceneMaskColors {
  readonly addresses: readonly string[];
  readonly colors: ReadonlyMap<string, THREE.Color>;
}

/** The colours that a scene got last. They depend on the addresses of its children alone. */
const LAST: ISymbolSlot<THREE.Scene, ISceneMaskColors> = createSymbolSlot(
  "automovieSceneMaskColors",
);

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
  const last: ISceneMaskColors | undefined = LAST.get(scene);
  if (
    last?.addresses.length === addresses.length &&
    last.addresses.every((
    address,
    i,
  ) => address === addresses[i])
  )
    return last;
  const read: ISceneMaskColors = {
    addresses,
    colors: colorMaskAddresses(addresses),
  };
  LAST.set(scene, read);
  return read;
}
