import type {
  IAutoMovieInspectionRayError,
  IAutoMovieResult,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IInspectionRayMaterial } from "./IInspectionRayMaterial";
import type { IInspectionRaySurface } from "./IInspectionRaySurface";
import type { IInspectionSurface } from "./IInspectionSurface";
import type { InspectionSurfacesResult } from "./InspectionSurfacesResult";
import { bindInspectionRayQuery } from "./bindInspectionRayQuery";
import { drawsOpaque } from "./drawsOpaque";
import { inspectionRayOptions } from "./inspectionRayOptions";
import { snapshotInspectionSurfaces } from "./snapshotInspectionSurfaces";

/** Count the filtered draw ranges before reading any posed triangles. */
export function prepareInspectionRayQuery(
  props: AutoMovieRenderInspection.IPrepareRayQueryProps,
): IAutoMovieResult<AutoMovieRenderInspection.IRayQuery, IAutoMovieInspectionRayError, null> {
  const { triangleBudget, scene, camera, opaqueOnly } = props;
  const snapshot: InspectionSurfacesResult | null =
    Number.isSafeInteger(triangleBudget) && triangleBudget >= 0
      ? snapshotInspectionSurfaces({
          scene,
          camera,
          opaqueOnly,
          query: { type: "budget", triangleBudget },
        })
      : null;
  if (snapshot === null || !snapshot.success)
    return {
      success: false,
      value: null,
      errors: [{
        domain: "inspection",
        kind: "ray-query",
        severity: "error",
        path: "$input.triangleBudget",
        value: triangleBudget,
        cause: snapshot === null ? "invalid-budget" : "over-budget",
        expected: "A nonnegative safe integer covering the admitted triangles.",
        reason: snapshot?.reason ?? "The triangle budget is not a nonnegative safe integer.",
        fix: "Supply a valid triangle budget or reduce the selected geometry.",
      }],
    };

  const drawn: Map<THREE.Material, IInspectionRayMaterial> = new Map();
  function freezeMaterial(material: THREE.Material): IInspectionRayMaterial {
    const cached: IInspectionRayMaterial | undefined = drawn.get(material);
    if (cached !== undefined) return cached;
    const value: IInspectionRayMaterial = {
      name: material.name || null,
      type: material.type,
      side: material.side,
      opaque: drawsOpaque(material),
    };
    drawn.set(material, value);
    return value;
  }
  const surfaces: IInspectionRaySurface[] = snapshot.value.surfaces.map(
    (surface: IInspectionSurface): IInspectionRaySurface => {
      const { path, node, positions, vertices, caster, mirrored } = surface;
      const materials: IInspectionRayMaterial[] = surface.materials.map(
        freezeMaterial,
      );
      return {
        path,
        node,
        positions,
        vertices,
        caster,
        materials,
        options: inspectionRayOptions(materials, mirrored),
      };
    },
  );
  return {
    success: true,
    value: bindInspectionRayQuery(
      surfaces,
      snapshot.value.triangles,
      snapshot.value.skipped,
    ),
  };
}
