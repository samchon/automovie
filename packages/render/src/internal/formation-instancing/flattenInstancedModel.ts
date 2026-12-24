import type {
  IAutoMovieConstraintError,
  IAutoMovieModel,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBakeFormationCycleProps } from "../../scene/formation/IAutoMovieRenderBakeFormationCycleProps";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFormationCycleTake } from "../../scene/formation/IAutoMovieRenderFormationCycleTake";
import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { collectOwnedResources } from "../scene-assembly/collectOwnedResources";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { isMesh } from "../three-kinds/isMesh";
import { isMeshStandardMaterial } from "../three-kinds/isMeshStandardMaterial";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IInstancedGeometry } from "./IInstancedGeometry";
import type { IInstancedModelRepresentation } from "./IInstancedModelRepresentation";
import { bakeFormationCycle } from "./bakeFormationCycle";
import { flattenRigidParts } from "./flattenRigidParts";

/**
 * Flatten one runtime model for a chunked instancing consumer.
 *
 * BuildModel creates this entry's materials; the returned representation hands
 * them to the consumer along with the owned merged geometry. Lower-level
 * flattening retains those objects rather than allocating a second material.
 *
 * The merge produces one geometry per LOD tier with a group and retained
 * material for each source part, so one chunk can require several renderer
 * submissions. Every vertex also carries a Float32 rigid-part index for the
 * cycle shader, costing four bytes per vertex of shared geometry rather than
 * per member; actual submission counts belong to renderer observation.
 *
 * Passing `bake` additionally bakes the model's whole repertoire
 * (bakeFormationCycle); a model without a motion, and without a skeleton
 * and a gait, returns a null cycle and renders exactly as before. The
 * generated model's original geometries/skeletons are temporary extraction
 * inputs and retire after successful merge/bake; materials and emitted tables
 * transfer to the returned representation. Refusal independently rolls back all
 * acquisitions that this child completed before its parent receives a result.
 *
 * `resolveTexture` gives the materials their bound textures, as
 * `buildSceneModel` takes it; without it a bound slot stays empty.
 */
export function flattenInstancedModel(
  model: IAutoMovieModel,
  owner: string = `Instanced runtime model "${model.id}"`,
  bake?: Pick<IAutoMovieRenderBakeFormationCycleProps, "samples" | "takes" | "motions">,
  path?: string,
  resolveTexture?: AutoMovieRenderTextureResolver,
): IAutoMovieResult<IInstancedModelRepresentation, IAutoMovieConstraintError, IInstancedModelRepresentation | null> {
  const built: ReturnType<typeof buildSceneModel> = buildSceneModel(model, resolveTexture);
  const sourceResources: readonly IOwnedResource[] =
    collectOwnedResources(built.object);
  const temporary: Set<THREE.BufferGeometry | THREE.Skeleton> = new Set();
  built.object.traverse((object: THREE.Object3D): void => {
    if (!isMesh(object)) return;
    temporary.add(object.geometry);
    if (isSkinnedMesh(object)) temporary.add(object.skeleton);
  });
  let representation: IInstancedGeometry | undefined;
  let refusal: IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> | undefined;
  let bakeErrors: readonly IAutoMovieConstraintError[] | undefined;
  let cycle: IAutoMovieRenderFormationCycle | null = null;
  try {
    built.object.updateMatrixWorld(true);
    const parts: ReturnType<typeof collectSceneMeshes> = collectSceneMeshes(
      built.object,
    );
    // Generated assemblies mix mapped hulls with unmapped primitives. Pad
    // only owned standard surfaces with no texture that reads the set.
    // Borrowed objects and custom materials retain the strict layout check.
    if (model.origin === "generated")
      for (const [channel, name] of ["uv", "uv1", "uv2", "uv3"].entries()) {
        if (!parts.some((part) => part.geometry.hasAttribute(name))) continue;
        for (const { geometry, material } of parts)
          if (!geometry.hasAttribute(name) && geometry.hasAttribute("position") &&
            !Array.isArray(material) && isMeshStandardMaterial(material) &&
            !Object.hasOwn(material, "onBeforeCompile") &&
            !Object.values(material).some((value) => value instanceof THREE.Texture && value.channel === channel))
            geometry.setAttribute(name, new THREE.BufferAttribute(
              new Float32Array(2 * geometry.getAttribute("position").count), 2,
            ));
      }
    const flattened: ReturnType<typeof flattenRigidParts> = flattenRigidParts(
      parts,
      owner,
      path,
      built.parts,
    );
    if (flattened.success) representation = flattened.value;
    else refusal = flattened;
    // Geometry first, then the bake: baking poses the built object, and the
    // flattened vertices above are the rest-space ones the bake's matrices are
    // measured against.
    if (bake !== undefined && refusal === undefined) {
      const baked: ReturnType<typeof bakeFormationCycle> = bakeFormationCycle({
        model,
        built,
        parts,
        samples: bake.samples,
        ...(bake.takes === undefined ? {} : { takes: bake.takes }),
        ...(bake.motions === undefined ? {} : { motions: bake.motions }),
      });
      cycle = baked.value;
      if (!baked.success) bakeErrors = baked.errors;
    }
  } catch (error) {
    // The source collection already holds the skinned meshes' skeletons.
    reportSceneRetirement(
      [
        ...sourceResources.map(
          (resource: IOwnedResource): (() => void) =>
            (): void =>
              resource.dispose(),
        ),
        ...(representation === undefined
          ? []
          : [(): void => representation!.geometry.dispose()]),
      ],
      { error },
    );
    throw error;
  }
  if (refusal !== undefined) {
    reportSceneRetirement(
      sourceResources.map(
        (resource: IOwnedResource): (() => void) => (): void =>
          resource.dispose(),
      ),
    );
    return refusal;
  }
  try {
    reportSceneRetirement(
      [...temporary].map(
        (resource: THREE.BufferGeometry | THREE.Skeleton): (() => void) =>
          (): void =>
            resource.dispose(),
      ),
    );
  } catch (error) {
    const transferred: Set<IOwnedResource> = new Set<IOwnedResource>([
      representation!.geometry,
      ...representation!.materials,
      ...(cycle === null
        ? []
        : [...cycle.takes.values()].map(
            (take: IAutoMovieRenderFormationCycleTake): THREE.Texture =>
              take.texture,
          )),
    ]);
    reportSceneRetirement(
      [
        ...[...transferred].map(
          (resource: IOwnedResource): (() => void) =>
            (): void =>
              resource.dispose(),
        ),
      ],
      { error },
    );
    throw error;
  }
  const value: IInstancedModelRepresentation = { ...representation!, cycle };
  return bakeErrors === undefined
    ? { success: true, value }
    : { success: false, value, errors: bakeErrors };
}
