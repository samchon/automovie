import type { IAutoMovieSemanticMaskEntry } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderSemanticMask } from "../../scene/viewer/AutoMovieRenderSemanticMask";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderSemanticMaskHandle } from "../../scene/viewer/IAutoMovieRenderSemanticMaskHandle";
import { INSTANCE_SET_PREFIX } from "../formation-instancing/INSTANCE_SET_PREFIX";
import { applyFormationCycleMaterial } from "../formation-instancing/applyFormationCycleMaterial";
import { readBoundFormationCycle } from "../formation-instancing/readBoundFormationCycle";
import type { IMaterialSwap } from "../render-modes/IMaterialSwap";
import { guardRenderModeRetirement } from "../render-modes/guardRenderModeRetirement";
import { isNonMeshRenderable } from "../render-modes/isNonMeshRenderable";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applyEightSlotSkinning } from "../skeletal-pose/applyEightSlotSkinning";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import { readDualQuaternionSkinning } from "../skeletal-pose/readDualQuaternionSkinning";
import { readEightSlotSkinning } from "../skeletal-pose/readEightSlotSkinning";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IInstanceColorSnapshot } from "./IInstanceColorSnapshot";
import { maskRoots } from "./maskRoots";
import { nearestSemanticMaskRoot } from "./nearestSemanticMaskRoot";
import { unresolvedOf } from "./unresolvedOf";

/**
 * Paint a built scene with its stable semantic palette.
 *
 * An attached palette assigns stable semantic colours instead of a top-level
 * traversal ramp. The nearest claimed root determines each mesh's identity; a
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
  const bySlot: Map<string, IAutoMovieSemanticMaskEntry> = new Map<
    string,
    IAutoMovieSemanticMaskEntry
  >();
  for (const entry of mask.entries)
    if (entry.slot !== null)
      bySlot.set(`${entry.slot.instanceSet}#${entry.slot.index}`, entry);

  // Fog, image lighting/background and visible nonmesh helpers can overwrite a palette identity. Suspend their borrowed fields during installation and restore their actual original state for both direct and outer-pass callers.
  const fog: THREE.Scene["fog"] = scene.fog;
  const environment: THREE.Scene["environment"] = scene.environment;
  const background: THREE.Scene["background"] = scene.background;
  const hidden: THREE.Object3D[] = [];
  const swaps: IMaterialSwap[] = [];
  const colors: IInstanceColorSnapshot[] = [];
  const created: THREE.Material[] = [];
  // One material per colour/cycle identity shares the same configured hook within this installation; native program compilation remains the renderer's responsibility.
  const materials: Map<
    string,
    Map<IAutoMovieRenderFormationCycle | null, THREE.Material>
  > = new Map<
    string,
    Map<IAutoMovieRenderFormationCycle | null, THREE.Material>
  >();
  function materialOf(
    color: string,
    cycle: IAutoMovieRenderFormationCycle | null,
    dual: boolean,
    eight: boolean,
    sparse: boolean,
  ): THREE.Material {
    // skinning mode changes the vertex stage, so each variant keys apart
    const key: string = `${dual}:${eight}:${sparse}:${color}`;
    let byCycle:
      | Map<IAutoMovieRenderFormationCycle | null, THREE.Material>
      | undefined = materials.get(key);
    if (byCycle === undefined) {
      byCycle = new Map();
      materials.set(key, byCycle);
    }
    const cached: THREE.Material | undefined = byCycle.get(cycle);
    if (cached !== undefined) return cached;
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
      color,
    });
    created.push(material);
    if (cycle !== null)
      applyFormationCycleMaterial(
        material,
        cycle,
      );
    if (eight) applyEightSlotSkinning(material, dual);
    else if (dual) applyDualQuaternionSkinning(material);
    if (sparse) applySparseMorphMaterial(material);
    byCycle.set(cycle, material);
    return material;
  }

  function restoreState(): void {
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
      ...created.map((material: THREE.Material): (() => void) => (): void => {
        material.dispose();
      }),
      ...hidden.map((object: THREE.Object3D): (() => void) => (): void => {
        object.visible = true;
      }),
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
      run: restoreState,
    }),
  );
  let painted: number = 0;
  let unaddressed: number = 0;
  try {
    scene.fog = null;
    scene.environment = null;
    scene.traverse((object: THREE.Object3D): void => {
      if (!object.visible) return;
      if (isNonMeshRenderable(object)) {
        hidden.push(object);
        object.visible = false;
      }
    });
    scene.background = new THREE.Color(0x000000);
    scene.traverse((object: THREE.Object3D): void => {
      if (!isMesh(object)) return;
      const mesh: THREE.Mesh = object;
      const entry: IAutoMovieSemanticMaskEntry | undefined = nearestSemanticMaskRoot(
        mesh,
        roots,
      );
      swaps.push({ mesh, material: mesh.material });
      const dual: boolean = readDualQuaternionSkinning(mesh);
      const eight: boolean = readEightSlotSkinning(mesh);
      const sparse: boolean = readSparseMorphMesh(mesh);
      if (entry === undefined) {
        ++unaddressed;
        mesh.material = materialOf(
          mask.background,
          readBoundFormationCycle(mesh),
          dual,
          eight,
          sparse,
        );
        return;
      }
      ++painted;
      const cycle: IAutoMovieRenderFormationCycle | null =
        readBoundFormationCycle(mesh);
      if (entry.kind !== "instance-set") {
        mesh.material = materialOf(entry.color, cycle, dual, eight, sparse);
        return;
      }
      if (!isInstancedMesh(mesh)) {
        mesh.material = materialOf(entry.color, cycle, dual, eight, sparse);
        return;
      }
      const instanced: THREE.InstancedMesh = mesh;
      const slots: number[] | undefined = instanced.userData.automovieSlots;
      if (slots === undefined || slots.length === 0) {
        mesh.material = materialOf(entry.color, cycle, dual, eight, sparse);
        return;
      }
      // Three multiplies the base material by instanceColor, so white preserves each slot's assigned color under that composition rule.
      mesh.material = materialOf("#FFFFFF", cycle, dual, eight, sparse);
      const previous: THREE.InstancedBufferAttribute | null =
        instanced.instanceColor;
      colors.push({
        mesh: instanced,
        attribute: previous,
        values: previous === null ? null : Float32Array.from(previous.array),
      });
      const set: string = entry.id.slice(INSTANCE_SET_PREFIX.length);
      const paint: THREE.Color = new THREE.Color();
      slots.forEach((slot: number, index: number): void => {
        const owned: IAutoMovieSemanticMaskEntry | undefined = bySlot.get(
          `${set}#${slot}`,
        );
        paint.set(owned === undefined ? entry.color : owned.color);
        instanced.setColorAt(index, paint);
      });
      instanced.instanceColor!.needsUpdate = true;
    });

    return { painted, unaddressed, unresolved, restore };
  } catch (error) {
    guardRenderModeRetirement(scene, {
      run: restoreState,
      primary: { error },
    });
    throw error;
  }
}
