import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPopulationFormation,
  AutoMovieGeometryPopulationRuntime,
} from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieConstraintError,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieInstanceChunk,
  IAutoMovieInstanceSlot,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBuildInstancedInstanceSetProps } from "../../scene/formation/IAutoMovieRenderBuildInstancedInstanceSetProps";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderInstanceSetViewerObject } from "../../scene/formation/IAutoMovieRenderInstanceSetViewerObject";
import type { IAutoMovieRenderInstanceSetViewerStats } from "../../scene/formation/IAutoMovieRenderInstanceSetViewerStats";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { toThreeVector } from "../scene-assembly/toThreeVector";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IInstanceChunkObject } from "./IInstanceChunkObject";
import type { IInstancePrototypeChunkObject } from "./IInstancePrototypeChunkObject";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import { INSTANCE_PICK_SOURCES } from "./INSTANCE_PICK_SOURCES";
import { INSTANCE_SET_PREFIX } from "./INSTANCE_SET_PREFIX";
import { MIRROR_X } from "./MIRROR_X";
import { bindFormationTierCycle } from "./bindFormationTierCycle";
import { boundsRadius } from "./boundsRadius";
import { disposeFormationRepresentations } from "./disposeFormationRepresentations";
import { noneVisible } from "./noneVisible";
import { prepareInstanceSetPrototypeRepresentation } from "./prepareInstanceSetPrototypeRepresentation";
import { preparePopulationView } from "./preparePopulationView";
import { shareInstancedGeometry } from "./shareInstancedGeometry";
import { tellPopulationFaults } from "./tellPopulationFaults";
import { writeFormationCycleCadence } from "./writeFormationCycleCadence";

/**
 * Build one non-formation crowd, vegetation, prop, facade or ornament set.
 *
 * Matrices, colours, scales and numeric trait attributes are regenerated from
 * compact runtime data. No slot becomes a scene node: the set holds one batch
 * per chunk, prototype and LOD tier, and each member costs one instance
 * matrix. Mirrored members stand in a batch of their own over the same
 * buffers, whose object is mirrored in x. The renderer turns the front face
 * for such an object, and every reader that composes the object's matrix with
 * the member's gets the member's own placement.
 *
 * A prototype is a portable model the builder flattens or a host-loaded object
 * from `prototypeObjects`, such as a registered static glTF, flattened by the
 * same path. A morphed source mesh is drawn without its targets and named by
 * an error. Generated prototype materials are owned and reused as white
 * instance-only variants; loaded prototype materials are borrowed and cloned
 * before whitening.
 *
 * A model with motions in `cycles` repeats the first of them. Each member begins it at a
 * phase of its own, from the seed of the set and its slot.
 *
 * @param input The compact set, its portable prototype models and any
 *   host-loaded prototype objects.
 * @returns The set's group, its LOD and culling accounting, the per-camera
 *   visibility update and its release.
 */
export function buildInstancedInstanceSet(
  input: IAutoMovieRenderBuildInstancedInstanceSetProps,
): IAutoMovieResult<IAutoMovieRenderInstanceSetViewerObject, IAutoMovieConstraintError, IAutoMovieRenderInstanceSetViewerObject | null> {
  return constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(
        resource: Resource,
      ) => Resource,
    ): IAutoMovieResult<IAutoMovieRenderInstanceSetViewerObject, IAutoMovieConstraintError, IAutoMovieRenderInstanceSetViewerObject | null> => {
      const root: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
      // One decoded carrier per authored swatch. `setColorAt` copies its
      // components, and a block may hold a hundred thousand slots, so neither the
      // transfer function nor its temporary label belongs in the per-slot cost.
      const paletteColors: Map<string, THREE.Color> = new Map<
        string,
        THREE.Color
      >();
      root.name = `${INSTANCE_SET_PREFIX}${input.instanceSet.id}`;
      root.position.copy(toThreeVector(input.instanceSet.anchor));
      const prototypes: IAutoMovieCompiledInstancePrototype[] = [];
      const representations: Map<string, Map<IAutoMovieCompiledFormationLod["tier"], IFormationTierRepresentation>> = new Map();
      // Prototypes and tiers naming the same supplied source flatten it once.
      const prepared: Parameters<typeof prepareInstanceSetPrototypeRepresentation>[3] = new Map();
      const adjacent: Parameters<typeof prepareInstanceSetPrototypeRepresentation>[4] =
        input.models.size > 1 && (input.instanceSet.prototypes.length > 1 ||
          input.instanceSet.prototypes.some((prototype) => prototype.lod.length > 1))
          ? {} : undefined;
      const errors: IAutoMovieConstraintError[] = [];
      for (const [index, prototype] of input.instanceSet.prototypes.entries()) {
        const built: ReturnType<typeof prepareInstanceSetPrototypeRepresentation> =
          prepareInstanceSetPrototypeRepresentation(input, prototype, index, prepared, adjacent);
        if (!built.success) errors.push(...built.errors);
        if (built.value === null) continue;
        for (const representation of built.value.values()) {
          own(representation.geometry);
          for (const material of representation.materials) own(material);
          for (const { texture } of representation.cycle?.takes.values() ?? []) own(texture);
          if (representation.shadows) own(representation.shadows);
        }
        prototypes.push(prototype);
        representations.set(prototype.id, built.value);
      }
      if (errors.length !== 0 && prototypes.length === 0)
        return { success: false, value: null, errors };
      // The largest axis scale any slot of this set can reach, measured once. It is
      // read for every chunk of every frame, and an explicit block may hold a
      // hundred thousand transforms, so measuring it per frame would both cost the
      // set's own size each frame and blow the argument limit of a spread.
      const maximumScale: number = AutoMovieGeometryPopulationRuntime.maximumInstanceScale(input.instanceSet);
      // Bounds cover slot origins. The estimate must cover the prototype's
      // offsets and depth in every orientation to avoid premature culling.
      const padding: number = input.instanceSet.projectionRadius * maximumScale;
      const traitNames: string[] = input.instanceSet.variation.traits.map(
        (trait: { name: string; min: number; max: number }): string =>
          trait.name,
      );
      const slotOf: (slot: number) => IAutoMovieInstanceSlot =
        AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(input.instanceSet);
      const scratchMatrix: THREE.Matrix4 = new THREE.Matrix4();
      const scratchPos: THREE.Vector3 = new THREE.Vector3();
      const scratchQuat: THREE.Quaternion = new THREE.Quaternion();
      const scratchScale: THREE.Vector3 = new THREE.Vector3();
      const chunks: IInstanceChunkObject[] = input.instanceSet.chunks.map(
        (chunk: IAutoMovieInstanceChunk): IInstanceChunkObject => {
          // One pass admits each visible slot and assigns it to its prototype,
          // so a chunk's slots are generated once whatever the prototype count.
          const direct: Map<string, IAutoMovieInstanceSlot[]> = new Map();
          const mirrored: Map<string, IAutoMovieInstanceSlot[]> = new Map();
          for (let offset: number = 0; offset < chunk.count; ++offset) {
            const slot: IAutoMovieInstanceSlot = slotOf(chunk.start + offset);
            if (!slot.visible) continue;
            // A batch has one front-face state, so members with an odd number
            // of reversed axes are batched apart. Compare signs without
            // overflowing a determinant product.
            const { x, y, z } = slot.scale3;
            if (x !== 0 && y !== 0 && z !== 0) {
              const assigned: Map<string, IAutoMovieInstanceSlot[]> =
                ((x < 0) !== (y < 0)) !== (z < 0) ? mirrored : direct;
              const members: IAutoMovieInstanceSlot[] | undefined = assigned.get(slot.prototype);
              if (members === undefined) assigned.set(slot.prototype, [slot]);
              else members.push(slot);
              continue;
            }
            const field: string = input.instanceSet.layout.kind === "explicit"
              ? `layout.transforms[${slot.slot}].scale`
              : input.instanceSet.variation.scale3 === undefined
                ? "variation.scale"
                : "variation.scale3";
            errors.push({
              domain: "constraint",
              kind: "range",
              severity: "error",
              path: `$input.instanceSet.${field}`,
              value: slot.scale3,
              expected: "A scale that is not zero on any axis",
              reason: `Instance set "${input.instanceSet.id}" slot ${slot.slot} is flat and is not drawn.`,
              fix: "Give each axis a scale other than zero, or hide the slot.",
            });
          }
          const prototypeObjects: IInstancePrototypeChunkObject[] =
            prototypes.flatMap((prototype) =>
              [direct, mirrored].flatMap((
                assigned: Map<string, IAutoMovieInstanceSlot[]>,
              ): IInstancePrototypeChunkObject[] => {
                const selectedSlots: IAutoMovieInstanceSlot[] | undefined =
                  assigned.get(prototype.id);
                if (selectedSlots === undefined) return [];
                const count: number = selectedSlots.length;
                const { layout } = input.instanceSet;
                const transforms: readonly IAutoMovieExplicitInstanceTransform[] | undefined =
                  layout.kind === "explicit" ? layout.transforms : undefined;
                // Slot indices, explicit names and traits are read once per
                // batch group. The first tier keeps these arrays and each later
                // tier receives its own copy, so a host's edit to one tier's
                // instance data never reaches another tier.
                const slotIndices: number[] = new Array<number>(count);
                const explicit: string[] | undefined =
                  transforms === undefined ? undefined : new Array<string>(count);
                const traitValues: Float32Array[] = traitNames.map(
                  (): Float32Array => new Float32Array(count),
                );
                for (let index: number = 0; index < count; ++index) {
                  const slot: IAutoMovieInstanceSlot = selectedSlots[index]!;
                  slotIndices[index] = slot.slot;
                  if (explicit !== undefined)
                    explicit[index] = transforms![slot.slot]!.id;
                  // Every declared trait is regenerated for every slot, so a
                  // declared name always names a value on the slot it came from.
                  for (
                    let traitIndex: number = 0;
                    traitIndex < traitNames.length;
                    ++traitIndex
                  )
                    traitValues[traitIndex]![index] =
                      slot.traits[traitNames[traitIndex]!]!;
                }
                let first: THREE.InstancedMesh | undefined;
                const tiers: Map<
                  IAutoMovieCompiledFormationLod["tier"],
                  THREE.InstancedMesh<
                    THREE.BufferGeometry<
                      THREE.NormalBufferAttributes,
                      THREE.BufferGeometryEventMap
                    >,
                    | THREE.Material<THREE.MaterialEventMap>
                    | THREE.Material<THREE.MaterialEventMap>[],
                    THREE.Object3DEventMap
                  >
                > = new Map<
                  IAutoMovieCompiledFormationLod["tier"],
                  THREE.InstancedMesh
                >();
                const tierRepresentations: Map<
                  IAutoMovieCompiledFormationLod["tier"],
                  IFormationTierRepresentation
                > = representations.get(prototype.id)!;
                for (const lod of prototype.lod) {
                  const representation: IFormationTierRepresentation =
                    tierRepresentations.get(lod.tier)!;
                  const geometry: THREE.BufferGeometry<
                    THREE.NormalBufferAttributes,
                    THREE.BufferGeometryEventMap
                  > = own(shareInstancedGeometry(representation.geometry));
                  for (const [traitIndex, values] of traitValues.entries())
                    geometry.setAttribute(
                      `automovieTrait${traitIndex}`,
                      new THREE.InstancedBufferAttribute(
                        first === undefined ? values : values.slice(),
                        1,
                      ),
                    );
                  const mesh: THREE.InstancedMesh<
                    THREE.BufferGeometry<
                      THREE.NormalBufferAttributes,
                      THREE.BufferGeometryEventMap
                    >,
                    THREE.Material<THREE.MaterialEventMap>[],
                    THREE.Object3DEventMap
                  > = own(
                    new THREE.InstancedMesh(
                      geometry,
                      representation.materials,
                      count,
                    ),
                  );
                  mesh.name = `${input.instanceSet.id}:${chunk.index}:${prototype.id}:${lod.tier}${assigned === mirrored ? ":mirrored" : ""}`;
                  if (assigned === mirrored) mesh.scale.x = -1;
                  if (representation.cycle !== null)
                    geometry.setAttribute(
                      "automoviePhase",
                      new THREE.InstancedBufferAttribute(
                        Float32Array.from(slotIndices, (slot): number =>
                          AutoMovieGeometryMath.seededValue(input.instanceSet.seed, slot, 0x70686173)),
                        1,
                      ),
                    );
                  bindFormationTierCycle(mesh, representation);
                  if (representation.cycle === null && representation.parts !== undefined)
                    INSTANCE_PICK_SOURCES.set(mesh, {
                      root,
                      geometry,
                      parts: representation.parts,
                      // Builder-private and read only, so every tier reads one array.
                      ...(explicit === undefined ? {} : { explicit }),
                      tier: lod.tier,
                      runtimeModel: lod.runtimeModel,
                      prototype: prototype.id,
                    });
                  mesh.userData.automovieTraitNames = [...traitNames];
                  mesh.userData.automoviePrototype = prototype.id;
                  mesh.userData.automovieSlots =
                    first === undefined ? slotIndices : slotIndices.slice();
                  mesh.frustumCulled = false;
                  mesh.visible = false;
                  root.add(mesh);
                  tiers.set(lod.tier, mesh);
                  if (first !== undefined) {
                    // The constructor allocated this tier's matrix array, and the
                    // colour array is a copy, so the tiers share no instance data.
                    mesh.instanceMatrix.array.set(first.instanceMatrix.array);
                    mesh.instanceColor = new THREE.InstancedBufferAttribute(
                      first.instanceColor!.array.slice(),
                      3,
                    );
                    mesh.computeBoundingBox();
                    mesh.computeBoundingSphere();
                    continue;
                  }
                  first = mesh;
                  const anchor: typeof input.instanceSet.anchor =
                    input.instanceSet.anchor;
                  for (let index: number = 0; index < count; ++index) {
                    const slot: IAutoMovieInstanceSlot = selectedSlots[index]!;
                    scratchPos.set(
                      slot.position.x - anchor.x,
                      slot.position.y - anchor.y,
                      slot.position.z - anchor.z,
                    );
                    scratchQuat.set(
                      slot.rotation.x,
                      slot.rotation.y,
                      slot.rotation.z,
                      slot.rotation.w,
                    );
                    scratchScale.set(
                      slot.scale3.x,
                      slot.scale3.y,
                      slot.scale3.z,
                    );
                    scratchMatrix.compose(
                      scratchPos,
                      scratchQuat,
                      scratchScale,
                    );
                    if (assigned === mirrored)
                      scratchMatrix.premultiply(MIRROR_X);
                    mesh.setMatrixAt(index, scratchMatrix);
                    // A palette entry is an sRGB swatch, so it is decoded here by the
                    // engine's own transfer function rather than by handing the string
                    // to `THREE.Color`. Both decodes agree to every bit this attribute
                    // can hold, but three's runs only while the global
                    // `ColorManagement.enabled` is true, and a host that switches it
                    // off would silently brighten every instanced set while materials
                    // built from an `IAutoMovieColor` triple stayed where they were.
                    // Decoding explicitly is also what makes the two authoring paths
                    // one conversion: the builder decodes a model palette with this
                    // same function on its way into `baseColor`.
                    let paint: THREE.Color | undefined = paletteColors.get(
                      slot.palette,
                    );
                    if (paint === undefined) {
                      const linear: IAutoMovieColor =
                        AutoMovieGeometryMath.srgbHexToLinearColor(
                          slot.palette,
                        );
                      paint = new THREE.Color(linear.r, linear.g, linear.b);
                      paletteColors.set(slot.palette, paint);
                    }
                    mesh.setColorAt(index, paint);
                  }
                  mesh.instanceMatrix.needsUpdate = true;
                  // A batch is only built for a prototype that owns at least one slot,
                  // so `setColorAt` above has already allocated the color attribute.
                  mesh.instanceColor!.needsUpdate = true;
                  mesh.computeBoundingBox();
                  mesh.computeBoundingSphere();
                }
                return [
                  {
                    projectionRadius: prototype.projectionRadius * maximumScale,
                    count,
                    lod: prototype.lod,
                    tiers,
                    selected: null,
                  },
                ];
              }),
            );
          return {
            center: toThreeVector(chunk.centroid).sub(root.position),
            radius: boundsRadius(chunk.bounds, chunk.centroid) + padding,
            count: prototypeObjects.reduce(
              (sum: number, prototype: IInstancePrototypeChunkObject): number => sum + prototype.count,
              0,
            ),
            prototypes: prototypeObjects,
          };
        },
      );
      const drawn: number = chunks.reduce(
        (count: number, chunk: IInstanceChunkObject): number =>
          count + chunk.count,
        0,
      );
      const stats: IAutoMovieRenderInstanceSetViewerStats = {
        visible: noneVisible(chunks.flatMap(({ prototypes }) => prototypes.flatMap((
          { lod },
        ) => lod))),
        culled: 0,
        hidden: input.instanceSet.count - drawn,
      };
      const cycles: ReadonlySet<IAutoMovieRenderFormationCycle> = new Set(
        [...representations.values()].flatMap((tiers) =>
          [...tiers.values()].flatMap(({ cycle }) => cycle === null ? [] : [cycle])),
      );
      let disposed: boolean = false;
      let disposalFailure: IPrimaryFailure | undefined;
      // Per-chunk scratch for `update`, which visits every chunk every frame.
      const projection: THREE.Matrix4 = new THREE.Matrix4();
      const frustum: THREE.Frustum = new THREE.Frustum();
      const chunkSphere: THREE.Sphere = new THREE.Sphere();
      const value: IAutoMovieRenderInstanceSetViewerObject = {
        object: root,
        stats,
        dispose(): void {
          if (disposed) {
            if (disposalFailure !== undefined) throw disposalFailure.error;
            return;
          }
          disposed = true;
          const geometries: Set<THREE.BufferGeometry> =
            new Set<THREE.BufferGeometry>();
          const meshes: Set<THREE.InstancedMesh> =
            new Set<THREE.InstancedMesh>();
          for (const chunk of chunks)
            for (const prototype of chunk.prototypes)
              for (const mesh of prototype.tiers.values()) {
                geometries.add(mesh.geometry);
                meshes.add(mesh);
                // A released batch no longer certifies an instance identity.
                INSTANCE_PICK_SOURCES.delete(mesh);
              }
          const owned: readonly IFormationTierRepresentation[] =
            [...representations.values()].flatMap((tiers) => [...tiers.values()]);
          const retirements: (() => void)[] = [
            (): void => {
              root.removeFromParent();
            },
            ...[...geometries].map(
              (geometry: THREE.BufferGeometry): (() => void) =>
                (): void =>
                  geometry.dispose(),
            ),
            ...[...meshes].map(
              (mesh: THREE.InstancedMesh): (() => void) =>
                (): void =>
                  mesh.dispose(),
            ),
            (): void => disposeFormationRepresentations(owned),
            (): void => {
              root.clear();
            },
          ];
          try {
            reportSceneRetirement(retirements);
            chunks.length = 0;
            representations.clear();
            paletteColors.clear();
          } catch (error) {
            disposalFailure = { error };
            throw error;
          }
        },
        update(
          camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
          viewportHeight: number,
          time: number = 0,
        ): void {
          if (disposed)
            throw new Error(
              `Instance set "${input.instanceSet.id}" is disposed.`,
            );
          // The set goes nowhere, so each cycle turns over on its own period.
          for (const cycle of cycles)
            writeFormationCycleCadence(cycle, {
              take: cycle.fallback, advance: time / cycle.fallback.periodSeconds, turn: 0,
            });
          for (const tier of Object.keys(stats.visible))
            stats.visible[tier] = 0;
          stats.culled = 0;
          updateWorldPlacement(root, true);
          updateWorldPlacement(camera);
          const view: ReturnType<typeof preparePopulationView> =
            preparePopulationView(camera, viewportHeight);
          projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
          frustum.setFromProjectionMatrix(projection);
          for (const chunk of chunks) {
            const center: THREE.Vector3 = chunkSphere.center.copy(chunk.center).applyMatrix4(root.matrixWorld);
            chunkSphere.radius = chunk.radius;
            if (frustum.intersectsSphere(chunkSphere) === false) {
              for (const prototype of chunk.prototypes)
                for (const mesh of prototype.tiers.values())
                  mesh.visible = false;
              stats.culled += chunk.count;
              continue;
            }
            for (const prototype of chunk.prototypes) {
              const selected: IAutoMovieCompiledFormationLod =
                AutoMovieGeometryPopulationFormation.selectFormationLod({
                  lod: prototype.lod,
                  ...view(center, prototype.projectionRadius, chunk.radius),
                  previous: prototype.selected,
                }).lod;
              prototype.selected = selected.tier;
              for (const [tier, mesh] of prototype.tiers)
                mesh.visible = tier === selected.tier;
              stats.visible[selected.tier]! += prototype.count;
            }
          }
        },
      };
      if (errors.length === 0) return { success: true, value };
      tellPopulationFaults(root, errors);
      return { success: false, value, errors };
    },
  );
}
