import type {
  IAutoMovieScene,
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskBinding,
  IAutoMovieSemanticMaskCoverage,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderDualQuaternionSkinning } from "./AutoMovieRenderDualQuaternionSkinning";
import { AutoMovieRenderFormationCycle } from "./AutoMovieRenderFormationCycle";
import { AutoMovieRenderSceneRenderMode } from "./AutoMovieRenderSceneRenderMode";
import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderFormationCycle } from "./IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderSemanticMaskHandle } from "./IAutoMovieRenderSemanticMaskHandle";
import { restoreRenderModeState } from "../internal/render-modes/restoreRenderModeState";
import { SCENE_MASK_KEY } from "./semanticMask/SCENE_MASK_KEY";
import { maskRoots } from "../internal/semantic-mask/maskRoots";
import { nearest } from "../internal/semantic-mask/nearest";
import { unresolvedOf } from "../internal/semantic-mask/unresolvedOf";

/*
 * Prefix of the viewer group name a compiled instance set is built under.
 */
const INSTANCE_SET_PREFIX: string = "instance-set:";

/** Public operations for Auto Movie Render Semantic Mask. */
export namespace AutoMovieRenderSemanticMask {
  /** Props for auditing a palette against its built scene. */
  export interface IAuditSceneProps {
    /** The built scene. */
    scene: THREE.Scene;
    /** The design the scene was built from, in its own declaration order. */
    design: IAutoMovieScene;
    /** Palette derived from the same production. */
    mask: IAutoMovieSemanticMask;
  }

  /** Props for painting a built scene with its stable semantic palette. */
  export interface IApplyProps {
    /** The built scene. */
    scene: THREE.Scene;
    /** The design the scene was built from, in its own declaration order. */
    design: IAutoMovieScene;
    /** Palette derived from the same production. */
    mask: IAutoMovieSemanticMask;
  }

  /**
   * Join a supplied palette to assembled scene roots in both directions without
   * painting or mutating the scene. Unresolved lists drawable entries with no
   * claimed object root; unaddressed counts Mesh objects lacking a nearest
   * semantic owner, including hidden geometry. Ownership-only room/opening/slot
   * entries do not require their own drawable. Empty unresolved establishes root
   * membership, while actual visibility, submission and pixels remain separate
   * observations; a cached build audit needs renewal after relevant graph
   * changes.
   */
  export function auditScene(props: AutoMovieRenderSemanticMask.IAuditSceneProps): IAutoMovieSemanticMaskCoverage {
    const roots: ReturnType<typeof maskRoots> = maskRoots(props);
    let unaddressed: number = 0;
    props.scene.traverse((object: THREE.Object3D): void => {
      if (!AutoMovieRenderThreeKind.isMesh(object)) return;
      if (nearest(object, roots) === undefined) ++unaddressed;
    });
    return { unresolved: unresolvedOf(props.mask, roots), unaddressed };
  }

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
  export function apply(
    props: AutoMovieRenderSemanticMask.IApplyProps,
  ): IAutoMovieRenderSemanticMaskHandle {
    const { scene, mask }: AutoMovieRenderSemanticMask.IApplyProps = props;
    AutoMovieRenderSceneRenderMode.guardRetirement(scene);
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
    const swaps: Array<IApplySemanticMaskImplementationSwap> = [];
    const colors: Array<IApplySemanticMaskImplementationColor> = [];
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
    ): THREE.Material {
      // a dual-quaternion skin deforms in its own vertex stage, so it keys apart
      const key: string = `${dual}:${color}`;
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
        AutoMovieRenderFormationCycle.applyFormationCycleMaterial(
          material,
          cycle,
        );
      if (dual) AutoMovieRenderDualQuaternionSkinning.apply(material);
      byCycle.set(cycle, material);
      return material;
    }

    function restoreState(): void {
      restoreRenderModeState([
        ...swaps.map(
          (swap: {
            mesh: THREE.Mesh;
            material: THREE.Material | THREE.Material[];
          }): (() => void) =>
            (): void => {
              swap.mesh.material = swap.material;
            },
        ),
        ...colors.map(
          (entry: {
            mesh: THREE.InstancedMesh;
            values: Float32Array | null;
            attribute: THREE.InstancedBufferAttribute | null;
          }): (() => void) =>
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
    const restore: () => void = AutoMovieRenderSceneRenderMode.restoreOnce(
      (): void =>
        AutoMovieRenderSceneRenderMode.guardRetirement(scene, {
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
        if (
          AutoMovieRenderThreeKind.isLine(object) ||
          AutoMovieRenderThreeKind.isPoints(object) ||
          AutoMovieRenderThreeKind.isSprite(object)
        ) {
          hidden.push(object);
          object.visible = false;
        }
      });
      scene.background = new THREE.Color(0x000000);
      scene.traverse((object: THREE.Object3D): void => {
        if (!AutoMovieRenderThreeKind.isMesh(object)) return;
        const mesh: THREE.Mesh = object;
        const entry: IAutoMovieSemanticMaskEntry | undefined = nearest(
          mesh,
          roots,
        );
        swaps.push({ mesh, material: mesh.material });
        const dual: boolean = AutoMovieRenderDualQuaternionSkinning.of(mesh);
        if (entry === undefined) {
          ++unaddressed;
          mesh.material = materialOf(
            mask.background,
            AutoMovieRenderFormationCycle.formationCycleOf(mesh),
            dual,
          );
          return;
        }
        ++painted;
        const cycle: IAutoMovieRenderFormationCycle | null =
          AutoMovieRenderFormationCycle.formationCycleOf(mesh);
        if (entry.kind !== "instance-set") {
          mesh.material = materialOf(entry.color, cycle, dual);
          return;
        }
        if (!AutoMovieRenderThreeKind.isInstancedMesh(mesh)) {
          mesh.material = materialOf(entry.color, cycle, dual);
          return;
        }
        const instanced: THREE.InstancedMesh = mesh;
        const slots: number[] | undefined = instanced.userData.automovieSlots;
        if (slots === undefined || slots.length === 0) {
          mesh.material = materialOf(entry.color, cycle, dual);
          return;
        }
        // Three multiplies the base material by instanceColor, so white preserves each slot's assigned color under that composition rule.
        mesh.material = materialOf("#FFFFFF", cycle, dual);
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
      AutoMovieRenderSceneRenderMode.guardRetirement(scene, {
        run: restoreState,
        primary: { error },
      });
      throw error;
    }
  }
  /**
   * Hand a built scene the palette its `mask` pass must paint it with.
   *
   * The scene carries it, rather than every caller passing it down, for the same
   * reason a formation's baked cycle rides on its own mesh: the pass boundary
   * that needs it is several calls below whoever knows it. A compiled shot's
   * runtime hands `applyRenderMode` a pass name and nothing else, so a mask that
   * had to arrive as an argument could only arrive by widening every signature
   * between the page and the pass. A scene given no palette keeps the legacy
   * index ramp, which is what an asset turntable and any host without a compiled
   * design draw.
   */
  export function attach(
    scene: THREE.Scene,
    binding: IAutoMovieSemanticMaskBinding,
  ): void {
    scene.userData[SCENE_MASK_KEY] = binding;
  }

  /** The palette a scene was given, or `null` when it was given none. */
  export function of(
    scene: THREE.Scene,
  ): IAutoMovieSemanticMaskBinding | null {
    const binding: IAutoMovieSemanticMaskBinding | undefined =
      scene.userData[SCENE_MASK_KEY];
    return binding ?? null;
  }
  /**
   * The deterministic flat color of mask index `i`: golden-angle hue stepping,
   * full saturation, mid lightness. Adjacent nodes land far apart on the hue
   * wheel, and the same scene always gets the same colors.
   */
  export function colorForIndex(index: number): THREE.Color {
    return new THREE.Color().setHSL(((index * 137.508) % 360) / 360, 1, 0.5);
  }
}

interface IApplySemanticMaskImplementationSwap {
  mesh: THREE.Mesh;
  material: THREE.Material | THREE.Material[];
}

interface IApplySemanticMaskImplementationColor {
  mesh: THREE.InstancedMesh;
  values: Float32Array | null;
  attribute: THREE.InstancedBufferAttribute | null;
}
