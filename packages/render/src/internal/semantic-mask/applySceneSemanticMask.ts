import type { IAutoMovieSemanticMaskEntry } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderSemanticMask } from "../../scene/viewer/AutoMovieRenderSemanticMask";
import type { IAutoMovieRenderSemanticMaskHandle } from "../../scene/viewer/IAutoMovieRenderSemanticMaskHandle";
import type { IHiddenSceneHelpers } from "../render-modes/IHiddenSceneHelpers";
import type { IMaterialSwap } from "../render-modes/IMaterialSwap";
import { guardRenderModeRetirement } from "../render-modes/guardRenderModeRetirement";
import { hideSceneHelpers } from "../render-modes/hideSceneHelpers";
import { keepGuideMaterials } from "../render-modes/keepGuideMaterials";
import { prepareGuideSlots } from "../render-modes/prepareGuideSlots";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IInstanceColorSnapshot } from "./IInstanceColorSnapshot";
import { maskRoots } from "./maskRoots";
import { nearestSemanticMaskRoot } from "./nearestSemanticMaskRoot";
import { unresolvedOf } from "./unresolvedOf";

/**
 * Paint a built scene with its stable semantic palette.
 *
 * An attached palette gives each entity the colour of its semantic id. The nearest claimed root determines each mesh's identity; a
 * correctly rebuilt design can preserve those palette colours despite changed
 * traversal order. A mesh no entry claims is painted the reserved background
 * colour so a segmentation consumer never reads a lit beauty surface as a
 * class. Compiled slots use instanceColor to keep member identities; a supplied
 * baked formation cycle is carried onto replacement materials through the
 * beauty hook. Compilation and delivered pixels remain rendering observations.
 */
export function applySceneSemanticMask(
  props: AutoMovieRenderSemanticMask.IApplyProps,
): IAutoMovieRenderSemanticMaskHandle {
  const { scene, mask }: AutoMovieRenderSemanticMask.IApplyProps = props;
  guardRenderModeRetirement(scene);
  const roots: Map<THREE.Object3D, IAutoMovieSemanticMaskEntry> =
    maskRoots(props);
  const unresolved: string[] = unresolvedOf(mask, roots);
  // The members of each set by slot, under the id of the entry that owns them.
  const members: Map<string, Map<number, IAutoMovieSemanticMaskEntry>> = new Map<
    string,
    Map<number, IAutoMovieSemanticMaskEntry>
  >();
  for (const entry of mask.entries) {
    if (entry.slot === null || entry.owner === null) continue;
    const slots: Map<number, IAutoMovieSemanticMaskEntry> = members.get(entry.owner) ??
      new Map();
    slots.set(entry.slot.index, entry);
    members.set(entry.owner, slots);
  }

  // Fog, image lighting/background and visible helpers can overwrite a palette identity. Suspend their borrowed fields during installation and restore their actual original state for both direct and outer-pass callers.
  const fog: THREE.Scene["fog"] = scene.fog;
  const environment: THREE.Scene["environment"] = scene.environment;
  const background: THREE.Scene["background"] = scene.background;
  const helpers: IHiddenSceneHelpers = hideSceneHelpers(scene);
  const swaps: IMaterialSwap[] = [];
  const colors: IInstanceColorSnapshot[] = [];
  const created: THREE.Material[] = [];
  const materialOf: ReturnType<typeof prepareGuideSlots<string>> = prepareGuideSlots(
    created,
    (color: string): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({
      color,
    }),
  );

  function restoreState(retire: readonly (() => void)[]): void {
    restoreRenderModeState([
      ...swaps.map(
        (swap: IMaterialSwap): (() => void) =>
          (): void => {
            swap.mesh.material = swap.material;
          },
      ),
      ...colors.map(
        (entry: IInstanceColorSnapshot): (() => void) =>
          (): void => {
            entry.mesh.instanceColor = entry.attribute;
            if (entry.values !== null && entry.attribute !== null) {
              entry.attribute.copyArray(entry.values);
              entry.attribute.needsUpdate = true;
            }
          },
      ),
      ...retire,
      helpers.restore,
      (): void => {
        scene.background = background;
      },
      (): void => {
        scene.environment = environment;
      },
      (): void => {
        scene.fog = fog;
      },
    ]);
  }
  const restore: () => void = restoreSceneRenderModeOnce((): void =>
    guardRenderModeRetirement(scene, {
      run: (): void =>
        restoreState(keepGuideMaterials(scene, "mask", swaps, created)),
    }),
  );
  let painted: number = 0;
  let unaddressed: number = 0;
  try {
    scene.fog = null;
    scene.environment = null;
    scene.background = new THREE.Color(0x000000);
    scene.traverse((object: THREE.Object3D): void => {
      if (!isMesh(object)) return;
      const mesh: THREE.Mesh = object;
      const entry: IAutoMovieSemanticMaskEntry | undefined = nearestSemanticMaskRoot(
        mesh,
        roots,
      );
      swaps.push({ mesh, material: mesh.material });
      if (entry === undefined) {
        ++unaddressed;
        mesh.material = materialOf(mesh, mask.background);
        return;
      }
      ++painted;
      const owned: Map<number, IAutoMovieSemanticMaskEntry> | undefined = members.get(entry.id);
      if (owned === undefined || !isInstancedMesh(mesh)) {
        mesh.material = materialOf(mesh, entry.color);
        return;
      }
      const instanced: THREE.InstancedMesh = mesh;
      const slots: number[] | undefined = instanced.userData.automovieSlots;
      if (slots === undefined || slots.length === 0) {
        mesh.material = materialOf(mesh, entry.color);
        return;
      }
      // Three multiplies the base material by instanceColor, so white preserves each slot's assigned color under that composition rule.
      mesh.material = materialOf(mesh, "#FFFFFF");
      const previous: THREE.InstancedBufferAttribute | null =
        instanced.instanceColor;
      // The levels of a crowd share one buffer over the same members.
      if (
        previous !== null &&
        colors.some(({ attribute }): boolean => attribute === previous)
      )
        return;
      colors.push({
        mesh: instanced,
        attribute: previous,
        values: previous === null ? null : Float32Array.from(previous.array),
      });
      const paint: THREE.Color = new THREE.Color();
      slots.forEach((slot: number, index: number): void => {
        paint.set(owned.get(slot)?.color ?? entry.color);
        instanced.setColorAt(index, paint);
      });
      instanced.instanceColor!.needsUpdate = true;
    });

    return {
      painted,
      unaddressed,
      unresolved,
      omitted: helpers.omitted,
      restore,
    };
  } catch (error) {
    guardRenderModeRetirement(scene, {
      run: (): void =>
        restoreState(
          created.map(
            (material: THREE.Material): (() => void) => (): void =>
              material.dispose(),
          ),
        ),
      primary: { error },
    });
    throw error;
  }
}
