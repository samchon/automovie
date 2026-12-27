import type { IAutoMovieMaskColor } from "@automovie/interface";
import type * as THREE from "three";

import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { readSceneMaskColors } from "./readSceneMaskColors";

/** List the colour of each child of a scene that a mask without a palette draws. */
export function listSceneMaskColors(scene: THREE.Scene): IAutoMovieMaskColor[] {
  const { addresses, colors } = readSceneMaskColors(scene);
  return addresses.flatMap(
    (address: string, index: number): IAutoMovieMaskColor[] =>
      collectSceneMeshes(scene.children[index]!).length === 0
        ? []
        : [
            {
              address,
              color: `#${colors.get(address)!.getHexString().toUpperCase()}`,
            },
          ],
  );
}
