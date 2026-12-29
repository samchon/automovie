import type {
  IAutoMovieMaterial,
  IAutoMovieModel,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderDrawingGroup } from "../../scene/mesh/IAutoMovieRenderDrawingGroup";
import type { IAutoMovieRenderLookUpdate } from "../../scene/mesh/IAutoMovieRenderLookUpdate";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { createDefaultRenderMaterial } from "../material-textures/createDefaultRenderMaterial";
import { applyBandClippingShading } from "../surface-shaders/applyBandClippingShading";
import { applyReliefWeightShading } from "../surface-shaders/applyReliefWeightShading";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import { isMesh } from "../three-kinds/isMesh";
import type { IModelPartTemplate } from "./IModelPartTemplate";
import type { IModelTemplate } from "./IModelTemplate";
import { samePlainValue } from "./samePlainValue";

/**
 * Bind an in-place look updater for one mounted model instance (#8822).
 *
 * Updates materials, metric texture transforms, and provenance band clipping
 * directly on existing mounted meshes without rebuilding geometries, creating
 * redundant meshes, or uploading vertex position buffers. Unchanged parts and
 * caps reuse their existing materials with zero rebuilds; sibling instances
 * keep their shared template materials untouched; retired instance-owned
 * materials are disposed cleanly.
 */
export function prepareApplyLook(
  initialModel: IAutoMovieModel,
  template: IModelTemplate,
  built: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  drivenMaterials: ReadonlyMap<string, THREE.MeshStandardMaterial[]>,
  defaultResolveTexture: AutoMovieRenderTextureResolver | undefined,
  ownedMaterials: Set<THREE.MeshStandardMaterial>,
): (update: IAutoMovieRenderLookUpdate) => void {
  const initialDefs: Map<string, IAutoMovieMaterial> = new Map(
    initialModel.materials.map((m): [string, IAutoMovieMaterial] => [m.id, m]),
  );
  const templateByPartId: Map<string, IModelPartTemplate> = new Map();
  const appliedByPartId: Map<string, IAppliedPartLook> = new Map();

  for (const entry of template.parts) {
    if (entry.geometry === null) continue;
    templateByPartId.set(entry.part.id, entry);
    const def: IAutoMovieMaterial | null =
      entry.part.material === null
        ? null
        : (initialDefs.get(entry.part.material) ?? null);
    appliedByPartId.set(entry.part.id, {
      materialId: entry.part.material,
      definition: def,
      band: entry.band,
      templateMaterial: entry.material,
    });
  }

  return (update: IAutoMovieRenderLookUpdate): void => {
    const {
      model,
      resolveTexture = defaultResolveTexture,
      drawingGroups,
      onDiagnostics,
    }: IAutoMovieRenderLookUpdate = update;
    clearDrawFaults(built.object, "look-part-missing");

    const defs: Map<string, IAutoMovieMaterial> = new Map(
      model.materials.map((m): [string, IAutoMovieMaterial] => [m.id, m]),
    );
    const effectiveGroups: readonly IAutoMovieRenderDrawingGroup[] | undefined =
      drawingGroups ?? model.drawingGroups;
    const groupByPartId: Map<string, IAutoMovieRenderDrawingGroup> | undefined =
      effectiveGroups === undefined
        ? undefined
        : new Map(
            effectiveGroups.map((g): [string, IAutoMovieRenderDrawingGroup] => [
              g.partId,
              g,
            ]),
          );

    const builtCache: Map<string, THREE.MeshStandardMaterial> = new Map();
    const candidatesForDisposal: Set<THREE.MeshStandardMaterial> = new Set();
    let partsInspected: number = 0;
    let meshesUpdated: number = 0;
    let materialsBuilt: number = 0;
    let materialsReused: number = 0;
    let bandClippedParts: number = 0;

    for (const part of model.parts) {
      ++partsInspected;
      const node: THREE.Object3D | undefined = built.parts.get(part.id);
      const tpl: IModelPartTemplate | undefined = templateByPartId.get(part.id);
      const prev: IAppliedPartLook | undefined = appliedByPartId.get(part.id);
      if (node === undefined || !isMesh(node) || tpl === undefined || prev === undefined) {
        setDrawFault(built.object, {
          code: "look-part-missing",
          about: part.id,
          message: `The look update for "${model.id}" names part "${part.id}", which is not mounted on this instance.`,
          category: "warning",
        });
        continue;
      }

      const nextDef: IAutoMovieMaterial | null =
        part.material === null ? null : (defs.get(part.material) ?? null);
      const nextGroup: IAutoMovieRenderDrawingGroup | undefined =
        groupByPartId !== undefined ? groupByPartId.get(part.id) : undefined;
      const nextBand: readonly [number, number] | undefined =
        groupByPartId !== undefined ? nextGroup?.band : prev.band;
      if (nextGroup !== undefined)
        node.userData.automovieDrawingGroup = nextGroup;

      if (nextBand !== undefined) ++bandClippedParts;

      const sameMaterial: boolean =
        prev.materialId === part.material &&
        samePlainValue(prev.definition, nextDef) &&
        sameBand(prev.band, nextBand) &&
        update.resolveTexture === undefined;
      if (sameMaterial) {
        ++materialsReused;
        continue;
      }

      const cacheKey: string = `${nextDef === null ? "none" : `id:${nextDef.id}`}|c=${tpl.colored ? 1 : 0}|w=${tpl.weighted ? 1 : 0}|dq=${tpl.dualQuaternion ? 1 : 0}|rest=${tpl.skinRest ? 1 : 0}|slope=${tpl.skinSlopes ? 1 : 0}|sm=${tpl.sparseMorph ? 1 : 0}|b=${nextBand ? `${nextBand[0]},${nextBand[1]}` : ""}`;
      let nextMat: THREE.MeshStandardMaterial | undefined = builtCache.get(cacheKey);
      if (nextMat === undefined) {
        if (nextDef === null) {
          nextMat = createDefaultRenderMaterial();
          nextMat.vertexColors = tpl.colored;
          installVertexDeformations(nextMat, tpl.vertexDeformations);
        } else {
          nextMat = buildRenderMaterial(nextDef, resolveTexture);
          nextMat.vertexColors = tpl.colored;
          if (tpl.weighted && nextMat.normalMap !== null)
            applyReliefWeightShading(nextMat);
          installVertexDeformations(nextMat, tpl.vertexDeformations);
        }
        if (nextBand !== undefined) applyBandClippingShading(nextMat, nextBand);
        builtCache.set(cacheKey, nextMat);
        ownedMaterials.add(nextMat);
        ++materialsBuilt;
      }

      const prevMat = node.material;
      if (
        prevMat instanceof THREE.MeshStandardMaterial &&
        prevMat !== nextMat &&
        ownedMaterials.has(prevMat)
      ) {
        candidatesForDisposal.add(prevMat);
      }

      node.material = nextMat;
      const isDriven: boolean =
        part.material !== null && drivenMaterials.has(part.material);
      node.visible = nextMat.visible || isDriven;
      for (const child of node.children) {
        if (isMesh(child) && child.material === prevMat) {
          child.material = nextMat;
          child.visible = node.visible;
        }
      }
      if (isDriven && part.material !== null) {
        const drawn: THREE.MeshStandardMaterial[] | undefined =
          drivenMaterials.get(part.material);
        if (drawn !== undefined) {
          const idx: number =
            prevMat instanceof THREE.MeshStandardMaterial
              ? drawn.indexOf(prevMat)
              : -1;
          if (idx >= 0) drawn[idx] = nextMat;
          else if (!drawn.includes(nextMat)) drawn.push(nextMat);
        }
      }

      appliedByPartId.set(part.id, {
        materialId: part.material,
        definition: nextDef,
        band: nextBand,
        templateMaterial: prev.templateMaterial,
      });
      ++meshesUpdated;
    }

    // Dispose retired instance-owned materials no longer referenced by any mounted mesh.
    let materialsDisposed: number = 0;
    if (candidatesForDisposal.size > 0) {
      const stillInUse: Set<THREE.Material> = new Set();
      for (const node of built.parts.values()) {
        if (!isMesh(node)) continue;
        if (Array.isArray(node.material)) {
          for (const m of node.material) stillInUse.add(m);
        } else {
          stillInUse.add(node.material);
        }
      }
      for (const candidate of candidatesForDisposal) {
        if (stillInUse.has(candidate)) continue;
        ownedMaterials.delete(candidate);
        candidate.dispose();
        ++materialsDisposed;
      }
    }

    onDiagnostics?.({
      partsInspected,
      meshesUpdated,
      materialsBuilt,
      materialsReused,
      materialsDisposed,
      bandClippedParts,
      positionUploads: 0,
    });
  };
}

interface IAppliedPartLook {
  readonly materialId: string | null;
  readonly definition: IAutoMovieMaterial | null;
  readonly band: readonly [number, number] | undefined;
  readonly templateMaterial: THREE.MeshStandardMaterial;
}

function sameBand(
  a: readonly [number, number] | undefined,
  b: readonly [number, number] | undefined,
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  return a[0] === b[0] && a[1] === b[1];
}
