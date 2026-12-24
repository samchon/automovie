import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { colorMaskAddresses } from "../semantic-mask/colorMaskAddresses";
import type { IMaterialSwap } from "./IMaterialSwap";
import { guardRenderModeRetirement } from "./guardRenderModeRetirement";
import { prepareGuideSlots } from "./prepareGuideSlots";
import { restoreRenderModeState } from "./restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

/**
 * Per-top-level-node flat colors on a black background.
 *
 * The colour of a child follows from its declared node or name, so another
 * object or another order leaves it alone. Children of one name are told apart
 * by their order among themselves. A semantic-palette host uses
 * applySemanticMaskMode.
 * Returned restore returns original materials/background and retires overrides.
 * Active or failed scene retirement refuses before setup; failed restore keeps
 * its original-material snapshots, owned overrides and cause reachable.
 */
export function applyMaskMode(scene: THREE.Scene): IAutoMovieRenderModeHandle {
  guardRenderModeRetirement(scene);
  const background:
    | THREE.Color
    | THREE.Texture<unknown, THREE.TextureEventMap>
    | null = scene.background;
  scene.background = new THREE.Color(0x000000);
  const originals: IMaterialSwap[] = [];
  const created: THREE.Material[] = [];
  const { addresses, colors }: IMaskPalette = paletteOf(scene);
  const materialOf: ReturnType<typeof prepareGuideSlots<string>> = prepareGuideSlots(
    created,
    (address: string): THREE.MeshBasicMaterial =>
      new THREE.MeshBasicMaterial({ color: colors.get(address)! }),
  );
  function restore(): void {
    restoreRenderModeState([
      ...originals.map(
        ({ mesh, material }: IMaterialSwap): (() => void) =>
          (): void => {
            mesh.material = material;
          },
      ),
      ...created.map((material: THREE.Material): (() => void) => (): void => {
        material.dispose();
      }),
      (): void => {
        scene.background = background;
      },
    ]);
  }
  try {
    scene.children.forEach((child: THREE.Object3D, index: number): void => {
      for (const mesh of collectSceneMeshes(child)) {
        originals.push({ mesh, material: mesh.material });
        mesh.material = materialOf(mesh, addresses[index]!);
      }
    });
  } catch (error) {
    guardRenderModeRetirement(scene, { run: restore, primary: { error } });
    throw error;
  }
  return {
    mode: "mask",
    effects: AutoMovieRenderInspectionEffect.MATERIAL,
    semantic: null,
    palette: colors,
    restore: restoreSceneRenderModeOnce((): void =>
      guardRenderModeRetirement(scene, { run: restore }),
    ),
  };
}

/** The addresses of a scene's children in their order, and the colour of each. */
interface IMaskPalette {
  readonly addresses: readonly string[];
  readonly colors: ReadonlyMap<string, THREE.Color>;
}

/** The palette of each scene, kept while its children answer to the same ids. */
const PALETTES: WeakMap<THREE.Scene, IMaskPalette> = new WeakMap();

function paletteOf(scene: THREE.Scene): IMaskPalette {
  const seen: Map<string, number> = new Map();
  const addresses: string[] = scene.children.map(
    (child: THREE.Object3D): string => {
      const id: string = SCENE_NODE_IDS.get(child) ?? child.name;
      const count: number = seen.get(id) ?? 0;
      seen.set(id, count + 1);
      return count === 0 && id !== "" ? id : `${id}#${count}`;
    },
  );
  const known: IMaskPalette | undefined = PALETTES.get(scene);
  if (
    known?.addresses.length === addresses.length &&
    addresses.every((
    address: string,
    i: number,
  ): boolean => address === known.addresses[i])
  )
    return known;
  const palette: IMaskPalette = {
    addresses,
    colors: colorMaskAddresses(addresses),
  };
  PALETTES.set(scene, palette);
  return palette;
}
