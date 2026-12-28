import {
  AutoMovieGeometryRenderMaterial,
  AutoMovieGeometryRenderMaterialOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieImage,
  IAutoMovieMaterial,
} from "@automovie/interface";

import type { IAutoMovieRenderBuildMaterialLibraryProps } from "../../scene/material/IAutoMovieRenderBuildMaterialLibraryProps";
import type { IAutoMovieRenderMaterialLibrary } from "../../scene/material/IAutoMovieRenderMaterialLibrary";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { materialTextureBindings } from "../material-textures/materialTextureBindings";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import type { IOwnedResource } from "./IOwnedResource";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";
import { reportSceneRetirement } from "./reportSceneRetirement";

/**
 * Build the exact model material identities requested by simulated surfaces.
 *
 * Model parts cite materials inside one model, but water, soft furnishing,
 * and planting records cite only a material id. Such a citation therefore
 * resolves across the compiled model population. Repeated declarations are one
 * definition only when their complete records are structurally equal. Of
 * conflicting ones the model that sorts first is drawn, whatever the order of the
 * models, and a material that no model declares is drawn as the default surface.
 * Either carries the fault `material-conflicting` or `material-missing`.
 *
 * Each admitted id is built once and shared by every borrowing surface.
 * Texture assets are primed through the shot cache before synchronous
 * material construction, together with the images carried by the models that
 * declare the requested materials; that cache owns binding-private texture
 * clones and decoded sources, while the returned library owns only the
 * `THREE.Material` objects. Without that cache the materials are drawn without
 * their textures, each named. A failed construction retires already-built
 * materials independently. Disposal attempts every material once, retains
 * failed ownership and preserves the same failure for repeated callers.
 */
export async function buildMaterialLibrary(
  props: IAutoMovieRenderBuildMaterialLibraryProps,
): Promise<IAutoMovieRenderMaterialLibrary> {
  const requested: Set<string> = new Set<string>();
  for (const id of props.materialIds) if (id !== null) requested.add(id);

  const declarations: Map<
    string,
    AutoMovieGeometryRenderMaterialOperations.IRenderMaterialCandidate[]
  > = new Map();
  const images: IAutoMovieImage[] = [];
  if (requested.size > 0)
    for (const model of props.models) {
      let used: boolean = false;
      for (const material of model.materials) {
        const id: string = material.id;
        if (!requested.has(id)) continue;
        const candidate = { model: model.id, material };
        const group = declarations.get(id);
        if (group === undefined) declarations.set(id, [candidate]);
        else group.push(candidate);
        used = true;
      }
      if (used && props.textures !== undefined)
        for (const image of model.images ?? []) images.push(image);
    }

  const definitions: Map<string, IAutoMovieMaterial> = new Map();
  const faults: Map<string, IDrawFault> = new Map();
  for (const id of requested) {
    const group = declarations.get(id) ?? [];
    const resolved: AutoMovieGeometryRenderMaterialOperations.IRenderMaterialResolution =
      AutoMovieGeometryRenderMaterialOperations.resolveRenderMaterialCandidates(id, group);
    if (resolved.success) definitions.set(id, resolved.material);
    else {
      let first = group[0];
      for (const candidate of group)
        if (first === undefined || candidate.model < first.model) first = candidate;
      const reason: string = resolved.message;
      definitions.set(id, first?.material ?? {
        id, name: null, emissive: null, opacity: 1, baseColorTexture: null,
        ...AutoMovieGeometryRenderMaterial.defaultMaterial(),
      });
      faults.set(
        id,
        first === undefined
          ? {
              code: "material-missing",
              about: id,
              message: `The default surface is drawn: ${reason}`,
            }
          : {
              code: "material-conflicting",
              about: id,
              message: `The material of the model "${first.model}" is drawn: ${reason}`,
            },
      );
    }
  }

  const bindings: ReturnType<typeof materialTextureBindings> = [
    ...definitions.values(),
  ].flatMap(materialTextureBindings);
  // A binding resolves against the images of the models that declare it.
  await props.textures?.prime(bindings, images);

  const materials: Map<
    string,
    ReturnType<typeof buildRenderMaterial>
  > = constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(
        resource: Resource,
      ) => Resource,
    ): Map<string, ReturnType<typeof buildRenderMaterial>> =>
      new Map(
        [...definitions].map(
          ([id, material]: [string, IAutoMovieMaterial]): readonly [
            string,
            ReturnType<typeof buildRenderMaterial>,
          ] => {
            const built: ReturnType<typeof buildRenderMaterial> = own(
              buildRenderMaterial(material, props.textures?.resolve),
            );
            const fault: IDrawFault | undefined = faults.get(id);
            if (fault !== undefined) setDrawFault(built, fault);
            return [id, built] as const;
          },
        ),
      ),
  );
  let disposed: boolean = false;
  let disposalFailure: IPrimaryFailure | undefined;
  return {
    resolve: (
      id: string | null,
    ): ReturnType<typeof buildRenderMaterial> | undefined => {
      if (disposed)
        throw new Error(
          "This shot material library has already been disposed.",
        );
      if (id === null) return undefined;
      const material:
        | ReturnType<typeof buildRenderMaterial>
        | undefined = materials.get(id);
      if (material === undefined)
        throw new Error(`Material "${id}" was not requested by this library.`);
      return material;
    },
    dispose: (): void => {
      if (disposed) {
        if (disposalFailure !== undefined) throw disposalFailure.error;
        return;
      }
      disposed = true;
      try {
        reportSceneRetirement(
          [...materials].map(
            ([id, material]: [
              string,
              ReturnType<typeof buildRenderMaterial>,
            ]): (() => void) =>
              (): void => {
                material.dispose();
                materials.delete(id);
              },
          ),
        );
      } catch (error) {
        disposalFailure = { error };
        throw error;
      }
    },
  };
}
