import type {
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";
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
import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IInstanceColorSnapshot } from "./IInstanceColorSnapshot";
import { maskRoots } from "./maskRoots";
import { nearestSemanticMaskRoot } from "./nearestSemanticMaskRoot";
import { readMaskIndex } from "./readMaskIndex";
import { unresolvedOf } from "./unresolvedOf";

interface ICachedMaskColors {
  readonly mask: IAutoMovieSemanticMask;
  readonly ownerColor: string;
  readonly slots: Int32Array;
  readonly capacity: number;
  readonly attribute: THREE.InstancedBufferAttribute;
  readonly originals: readonly THREE.Material[];
  readonly release: () => void;
}

const MASK_INSTANCE_COLORS: ISymbolSlot<
  THREE.Scene,
  Map<THREE.InstancedMesh, ICachedMaskColors>
> = createSymbolSlot("maskInstanceColors");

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
  const { members } = readMaskIndex(mask);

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
      const owned: ReadonlyMap<number, IAutoMovieSemanticMaskEntry> | undefined =
        members.get(entry.id);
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
      const originalMaterial: THREE.Material | THREE.Material[] = mesh.material;
      mesh.material = materialOf(mesh, "#FFFFFF");
      const previous: THREE.InstancedBufferAttribute | null =
        instanced.instanceColor;
      colors.push({
        mesh: instanced,
        attribute: previous,
        values: null,
      });
      instanced.instanceColor = cachedMaskColors(
        scene,
        instanced,
        originalMaterial,
        mask,
        entry.color,
        slots,
        owned,
      );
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

function cachedMaskColors(
  scene: THREE.Scene,
  instanced: THREE.InstancedMesh,
  originalMaterial: THREE.Material | THREE.Material[],
  mask: IAutoMovieSemanticMask,
  ownerColor: string,
  slots: readonly number[],
  owned: ReadonlyMap<number, IAutoMovieSemanticMaskEntry>,
): THREE.InstancedBufferAttribute {
  let byMesh: Map<THREE.InstancedMesh, ICachedMaskColors> | undefined =
    MASK_INSTANCE_COLORS.get(scene);
  if (byMesh === undefined) {
    byMesh = new Map();
    MASK_INSTANCE_COLORS.set(scene, byMesh);
  }
  const capacity: number = Math.max(instanced.instanceMatrix.count, slots.length);
  const existing: ICachedMaskColors | undefined = byMesh.get(instanced);
  if (
    existing !== undefined &&
    existing.mask === mask &&
    existing.ownerColor === ownerColor &&
    existing.capacity === capacity &&
    (Array.isArray(originalMaterial)
      ? originalMaterial.length === existing.originals.length &&
        originalMaterial.every((material, i) => material === existing.originals[i])
      : existing.originals.length === 1 && existing.originals[0] === originalMaterial) &&
    sameSlots(existing.slots, slots)
  )
    return existing.attribute;
  if (existing !== undefined) existing.release();

  const array: Float32Array = new Float32Array(capacity * 3);
  const paint: THREE.Color = new THREE.Color();
  for (let i: number = 0; i < slots.length; ++i) {
    paint.set(owned.get(slots[i]!)?.color ?? ownerColor);
    paint.toArray(array, i * 3);
  }
  const attribute: THREE.InstancedBufferAttribute =
    new THREE.InstancedBufferAttribute(array, 3);
  attribute.needsUpdate = true;
  const originals: readonly THREE.Material[] = Array.isArray(originalMaterial)
    ? originalMaterial.slice()
    : [originalMaterial];
  const savedSlots: Int32Array = Int32Array.from(slots);
  const entry: ICachedMaskColors = {
    mask,
    ownerColor,
    slots: savedSlots,
    capacity,
    attribute,
    originals,
    release: (): void => {
      if (byMesh?.get(instanced) !== entry) return;
      byMesh.delete(instanced);
      instanced.removeEventListener("dispose", entry.release);
      for (const material of originals)
        material.removeEventListener("dispose", entry.release);
      attribute.dispose();
    },
  };
  instanced.addEventListener("dispose", entry.release);
  for (const material of originals)
    material.addEventListener("dispose", entry.release);
  byMesh.set(instanced, entry);
  return attribute;
}

function sameSlots(saved: Int32Array, current: readonly number[]): boolean {
  if (saved.length !== current.length) return false;
  for (let i: number = 0; i < saved.length; ++i)
    if (saved[i] !== current[i]) return false;
  return true;
}
