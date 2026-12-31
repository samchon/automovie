import {
  AutoMovieGeometryRenderInventoryOperations,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinKeys,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometry,
  IAutoMovieGeometryError,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderDrawingGroup } from "../../scene/mesh/IAutoMovieRenderDrawingGroup";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { createDefaultRenderMaterial } from "../material-textures/createDefaultRenderMaterial";
import type { ISkinCopies } from "../skeletal-pose/ISkinCopies";
import { listSkinCopies } from "../skeletal-pose/listSkinCopies";
import { listSkinDeformations } from "../skeletal-pose/listSkinDeformations";
import type { IApplyMaterialWearResult } from "../surface-shaders/IApplyMaterialWearResult";
import { applyBandClippingShading } from "../surface-shaders/applyBandClippingShading";
import { applyReliefWeightShading } from "../surface-shaders/applyReliefWeightShading";
import { applyWearShading } from "../surface-shaders/applyWearShading";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import type { IModelPartTemplate } from "./IModelPartTemplate";
import type { IModelTemplate } from "./IModelTemplate";
import type { IMorphRegionTemplate } from "./IMorphRegionTemplate";
import type { IOwnedResource } from "./IOwnedResource";
import type { IPartSkinBinding } from "./IPartSkinBinding";
import type { IRigRest } from "./IRigRest";
import type { ISkinSlopes } from "./ISkinSlopes";
import type { IUndrawnPartTemplate } from "./IUndrawnPartTemplate";
import { bindSkinSlopes } from "./bindSkinSlopes";
import { buildGeometry } from "./buildGeometry";
import { createSkinSlopes } from "./createSkinSlopes";
import { listDrivenMorphTargets } from "./listDrivenMorphTargets";
import { listRigOverlaps } from "./listRigOverlaps";
import { normalizeGeometrySkinWeights } from "./normalizeGeometrySkinWeights";
import { readModelBody } from "./readModelBody";
import { readModelFits } from "./readModelFits";
import { readRigRest } from "./readRigRest";
import { readSkinRest } from "./readSkinRest";
import { readSparseMorphLayout } from "./readSparseMorphLayout";
import { splitMeshMorphRegions } from "./splitMeshMorphRegions";

/**
 * Build what every copy of a model shares: the geometry, morph data and
 * material of each part, with its skin and its regional morph pieces. Nothing of it knows a place, a pose or a time.
 *
 * A mesh with skin data and no rigid attachment is a skin, and one whose skin has
 * binds is bound to its model's own joint parts. An `attachedBone` wins over
 * either, so such a part is a rigid prop. A skinned part without a worn
 * material draws its targets on the pieces of {@link splitMeshMorphRegions}, so
 * `three.js` packs one morph texture for each region. A part whose material
 * declares `wear` gets its own material and is drawn non-indexed with its
 * bind-pose feature edges; every other part shares the material of its
 * declaration with the parts of the same vertex attributes and blend. A part that
 * repeats an earlier one takes everything drawn from it.
 *
 * Every geometry and material is given to `own` as soon as it exists, so the
 * caller releases them if a later part fails.
 */
export function buildModelTemplate(
  model: IAutoMovieModel,
  resolveTexture: AutoMovieRenderTextureResolver | undefined,
  own: <Resource extends IOwnedResource>(resource: Resource) => Resource,
  drawingGroups?: readonly IAutoMovieRenderDrawingGroup[],
): IModelTemplate {
  // A declaration can be edited and submitted again under the same identity.
  // Share the numbering and poses only during this template's construction.
  const poser = model.rig && AutoMovieGeometryRigPoseOperations.prepareRigPoser(model.rig);
  const rest: IRigRest | null = poser ? readRigRest(poser) : null;
  const definitions: Map<string, IAutoMovieMaterial> = new Map(
    model.materials.map(
      (m: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [m.id, m],
    ),
  );
  const effectiveGroups: readonly IAutoMovieRenderDrawingGroup[] | undefined =
    drawingGroups ?? model.drawingGroups;
  const groupByPartId: ReadonlyMap<string, IAutoMovieRenderDrawingGroup> | undefined =
    effectiveGroups !== undefined && effectiveGroups.length > 0
      ? new Map(
          effectiveGroups.map((g): [string, IAutoMovieRenderDrawingGroup] => [
            g.partId,
            g,
          ]),
        )
      : undefined;
  const materialCache: Map<string, THREE.MeshStandardMaterial> = new Map();
  const parts: (IModelPartTemplate | IUndrawnPartTemplate)[] = [];
  const geometryFindings: Map<string, readonly IAutoMovieGeometryError[]> =
    new Map();
  let morphBytes: number = 0;
  const repeats: Int32Array =
    AutoMovieGeometryRenderInventoryOperations.listRepeatedParts(model);
  const scaleTargets: ReturnType<typeof AutoMovieGeometrySkinKeys.prepareScaleTargets> =
    AutoMovieGeometrySkinKeys.prepareScaleTargets(model.outputs ?? []);
  for (const [at, declared] of model.parts.entries()) {
    const declaredGroup: IAutoMovieRenderDrawingGroup | undefined =
      groupByPartId?.get(declared.id);
    const declaredBand: readonly [number, number] | undefined =
      declaredGroup?.band;
    if (repeats[at] !== at) {
      const first: IModelPartTemplate | IUndrawnPartTemplate =
        parts[repeats[at]!]!;
      const firstBand: readonly [number, number] | undefined =
        first.geometry === null ? undefined : first.band;
      if (sameBand(declaredBand, firstBand)) {
        parts.push(
          first.geometry === null
            ? { ...first, part: declared }
            : {
                ...first,
                part: declared,
                ...(declaredGroup !== undefined ? { drawingGroup: declaredGroup } : {}),
              },
        );
        const known: readonly IAutoMovieGeometryError[] | undefined =
          geometryFindings.get(first.part.id);
        if (known !== undefined)
          geometryFindings.set(
            declared.id,
            known.map((finding): IAutoMovieGeometryError => ({
              ...finding,
              path: finding.path.replace(
                `parts.${first.part.id}.`,
                (): string => `parts.${declared.id}.`,
              ),
            })),
          );
        continue;
      }
    }
    const part: IAutoMovieModelPart = scaleTargets(declared);
    const bound: IAutoMovieMeshSkin | null =
      part.attachedBone === null && part.geometry.type === "mesh"
        ? part.geometry.mesh.skin
        : null;
    const skin: IAutoMovieMeshSkin | null = bound?.binds ? null : bound;
    const partSkin: IPartSkinBinding["skin"] | undefined = bound?.binds
      ? { ...bound, binds: bound.binds }
      : undefined;
    const definition: IAutoMovieMaterial | undefined =
      part.material === null ? undefined : definitions.get(part.material);
    // A skin draws its morph targets on regional pieces, the first of which
    // is the part's own mesh. A worn material keeps one geometry, whose
    // feature edges would otherwise trace the piece borders.
    const pieces: IAutoMovieMesh[] =
      skin !== null &&
      part.geometry.type === "mesh" &&
      definition?.wear === undefined
        ? splitMeshMorphRegions(part.geometry.mesh)
        : [];
    const drawnGeometry: IAutoMovieGeometry =
      pieces.length > 1 ? { type: "mesh", mesh: pieces[0]! } : part.geometry;
    const built: ReturnType<typeof buildGeometry> =
      buildGeometry(drawnGeometry);
    const findings: IAutoMovieGeometryError[] = [
      ...(built.success ? [] : built.errors),
      ...(built.warnings ?? []),
    ];
    if (
      (definition?.anisotropy?.strength ?? 0) > 0 &&
      built.value !== null &&
      !built.value.hasAttribute("uv")
    )
      findings.push({
        domain: "geometry",
        kind: "mesh",
        severity: "warning",
        path: `parts.${part.id}.geometry.mesh.uvs`,
        value: null,
        expected: "texture coordinates on a part with an anisotropic material",
        reason:
          "the direction of the highlight is given along the texture coordinates",
        fix: "give the mesh texture coordinates, or the material no anisotropy",
      });
    if (findings.length !== 0) geometryFindings.set(part.id, findings);
    if (built.value === null) {
      parts.push({ part, geometry: null });
      continue;
    }
    let geo: THREE.BufferGeometry = own(built.value);
    if (bound !== null)
      normalizeGeometrySkinWeights(
        geo,
        drawnGeometry.type === "mesh"
          ? drawnGeometry.mesh.skin?.weights
          : null,
      );
    const regions: IMorphRegionTemplate[] = pieces
      .slice(1)
      .map((piece: IAutoMovieMesh): IMorphRegionTemplate => {
        const geometry: THREE.BufferGeometry = own(
          buildGeometry({ type: "mesh", mesh: piece }).value!,
        );
        normalizeGeometrySkinWeights(geometry, piece.skin?.weights);
        morphBytes += readSparseMorphLayout(geometry)?.bytes ?? 0;
        return { geometry, joints: { geometry }, driven: listDrivenMorphTargets(piece.targets) };
      });
    // The whole mesh gives the slopes, so its pieces meet without a seam.
    let slopes: AutoMovieGeometrySkinning.ISkinSlopeLayout | undefined;
    if (bound !== null && part.geometry.type === "mesh") {
      slopes = AutoMovieGeometrySkinning.prepareSkinSlopes(part.geometry.mesh);
      if (slopes !== undefined) {
        const table: ISkinSlopes = own(
          createSkinSlopes(slopes, part.geometry.mesh.positions),
        );
        for (const { geometry } of [{ geometry: geo }, ...regions])
          bindSkinSlopes(geometry, slopes, table);
      }
    }
    // What a solved surface adds to a normal is read by the same program.
    const skinSlopes: boolean = slopes !== undefined || skin !== null;
    const colored: boolean = geo.hasAttribute("color");
    const weighted: boolean = geo.hasAttribute("reliefWeight");
    const dualQuaternion: boolean =
      bound?.method === "dual-quaternion";
    const skinRest: boolean =
      readSkinRest(geo) !== undefined ||
      regions.some(
        (region: IMorphRegionTemplate): boolean =>
          readSkinRest(region.geometry) !== undefined,
      );
    const sparseMorph: boolean =
      readSparseMorphLayout(geo) !== undefined ||
      regions.some(
        (region: IMorphRegionTemplate): boolean =>
          readSparseMorphLayout(region.geometry) !== undefined,
      );
    const vertexDeformations: readonly IVertexDeformation[] =
      listSkinDeformations({
        dualQuaternion,
        skinRest,
        skinSlopes,
        sparseMorph,
      });
    let mat: THREE.MeshStandardMaterial;
    if (definition?.wear !== undefined) {
      // A worn material reads this geometry's own feature edges, so each
      // part gets its own material and its non-indexed geometry.
      mat = own(buildRenderMaterial(definition, resolveTexture));
      mat.vertexColors = colored;
      if (weighted && mat.normalMap !== null) applyReliefWeightShading(mat);
      installVertexDeformations(mat, vertexDeformations);
      if (declaredBand !== undefined) applyBandClippingShading(mat, declaredBand);
      const sourceGeo: THREE.BufferGeometry = geo;
      const worn: IApplyMaterialWearResult = applyWearShading(
        sourceGeo,
        mat,
        definition.wear,
      );
      // Only the material's compiled program reads the edge texture, so
      // whoever disposes the part's material releases it too.
      mat.addEventListener("dispose", (): void => worn.texture.dispose());
      geo = own(worn.geometry);
      // The worn geometry owns its expanded layout, so the indexed one goes.
      sourceGeo.dispose();
      if (part.geometry.type === "mesh") {
        const rawIndices:
          | Uint16Array
          | Uint32Array
          | readonly number[]
          | null =
          part.geometry.mesh.indices;
        if (rawIndices !== null)
          geo.userData.automovieSourceVertices = Int32Array.from(rawIndices);
      }
    } else {
      const cacheKey: string = `${definition === undefined ? "none" : `id:${definition.id}`}|c=${colored ? 1 : 0}|w=${weighted ? 1 : 0}|dq=${dualQuaternion ? 1 : 0}|rest=${skinRest ? 1 : 0}|slope=${skinSlopes ? 1 : 0}|sm=${sparseMorph ? 1 : 0}|b=${declaredBand ? `${declaredBand[0]},${declaredBand[1]}` : ""}`;
      const cached: THREE.MeshStandardMaterial | undefined =
        materialCache.get(cacheKey);
      if (cached === undefined) {
        if (definition === undefined) {
          mat = own(createDefaultRenderMaterial());
          mat.vertexColors = colored;
          installVertexDeformations(mat, vertexDeformations);
        } else {
          mat = own(buildRenderMaterial(definition, resolveTexture));
          mat.vertexColors = colored;
          if (weighted && mat.normalMap !== null) applyReliefWeightShading(mat);
          installVertexDeformations(mat, vertexDeformations);
        }
        if (declaredBand !== undefined) applyBandClippingShading(mat, declaredBand);
        materialCache.set(cacheKey, mat);
      } else mat = cached;
    }
    morphBytes += readSparseMorphLayout(geo)?.bytes ?? 0;
    parts.push({
      part,
      copies:
        skin !== null &&
        rest !== null &&
        part.geometry.type === "mesh"
          ? prepareCopies(part.geometry.mesh, [
              geo,
              ...regions.map(({ geometry }): THREE.BufferGeometry => geometry),
            ])
          : undefined,
      geometry: geo,
      joints: bound !== null ? { geometry: geo } : undefined,
      material: mat,
      skin,
      partSkin,
      dualQuaternion,
      skinRest,
      skinSlopes,
      colored,
      weighted,
      sparseMorph,
      vertexDeformations,
      ...(declaredBand !== undefined ? { band: declaredBand } : {}),
      ...(declaredGroup !== undefined ? { drawingGroup: declaredGroup } : {}),
      slopes,
      driven: listDrivenMorphTargets(
        drawnGeometry.type === "mesh"
          ? drawnGeometry.mesh.targets
          : undefined,
      ),
      regions,
    });
  }
  let overlaps: IModelTemplate["overlaps"] = [];
  let body: IModelTemplate["body"];
  if (poser && rest) {
    const depthOf = readModelFits(model, effectiveGroups);
    overlaps = listRigOverlaps(model.id, parts, poser, depthOf);
    body = readModelBody(model, rest, parts, depthOf);
  }
  return {
    rest,
    parts,
    geometryFindings,
    morphBytes,
    overlaps,
    body,
    skins: prepareSkins(model),
    ...(effectiveGroups !== undefined && effectiveGroups.length > 0
      ? { drawingGroups: effectiveGroups }
      : {}),
  };
}

function sameBand(
  a: readonly [number, number] | undefined,
  b: readonly [number, number] | undefined,
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  return a[0] === b[0] && a[1] === b[1];
}

/** Prepare the solving of the skins once, when a copy is first posed by itself. */
function prepareSkins(
  model: IAutoMovieModel,
): () => AutoMovieGeometrySkinKeys.IModel {
  let skins: AutoMovieGeometrySkinKeys.IModel | undefined;
  return () => (skins ??= AutoMovieGeometrySkinKeys.prepareModel(model));
}

/** List the drawn copies of the vertices once, when a surface is first laid. */
function prepareCopies(
  { positions }: IAutoMovieMesh,
  pieces: readonly THREE.BufferGeometry[],
): () => ISkinCopies {
  let copies: ISkinCopies | undefined;
  return () => (copies ??= listSkinCopies(positions.length / 3, pieces));
}
