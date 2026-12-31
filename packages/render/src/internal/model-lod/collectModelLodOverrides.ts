import * as THREE from "three";

import { explainUnreadMesh } from "../displayed-geometry/explainUnreadMesh";
import type { IConservativeVisibilityPlan } from "../visibility/IConservativeVisibilityPlan";
import type { ICertifiedModelLod } from "./ICertifiedModelLod";
import { selectCertifiedModelLod } from "./selectCertifiedModelLod";

/**
 * Traverse a scene for meshes carrying certified automatic model LOD
 * metadata, certify each mesh against `camera`, `viewport` and `pass`, and
 * return scoped geometry overrides plus exact triangle and fallback counts
 * (#8763).
 *
 * Non-beauty passes (`structural`, `shadow`, `probe`, `reflection`) and
 * unproved views return zero geometry overrides so exact full geometry stays
 * intact. So do an instanced mesh and a mesh whose drawn surface is not its stored
 * triangles, such as one that the wind bends in its vertex program.
 */
export function collectModelLodOverrides(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  viewport: ICertifiedModelLod.IViewport | null,
  pass: IConservativeVisibilityPlan.PassKind,
  maxPromotions?: number,
  options?: {
    readonly shadowsActive?: boolean;
    readonly panorama?: boolean;
  },
): ICertifiedModelLod.ISceneSelection {
  const overrides: ICertifiedModelLod.IGeometryOverride[] = [];
  const findings: ICertifiedModelLod.IFinding[] = [];
  let evaluatedMeshes: number = 0;
  let reducedMeshes: number = 0;
  let fallbackMeshes: number = 0;
  let fullTriangles: number = 0;
  let drawnTriangles: number = 0;
  const promotionBudget: ICertifiedModelLod.IPromotionBudget | undefined =
    maxPromotions === undefined ? undefined : { remaining: maxPromotions };

  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const attached = object.userData.automovieCertifiedLod as
      | {
          readonly lod: ICertifiedModelLod;
          readonly options?: ICertifiedModelLod.IAttachOptions;
        }
      | undefined;
    if (attached === undefined) return;
    ++evaluatedMeshes;
    fullTriangles += attached.lod.sourceTriangles;

    const selection: ICertifiedModelLod.ISelection = selectCertifiedModelLod({
      lod: attached.lod,
      mesh: object,
      camera,
      viewport,
      pass,
      ...(options?.shadowsActive === undefined
        ? {}
        : { shadowsActive: options.shadowsActive }),
      ...(options?.panorama === undefined
        ? {}
        : { panorama: options.panorama }),
      ...(attached.options === undefined ? {} : { options: attached.options }),
      ...(promotionBudget === undefined ? {} : { promotionBudget }),
    });
    // The certificate covers the triangles as they are stored, at one place.
    const unread: string | undefined =
      selection.tierIndex === 0
        ? undefined
        : object instanceof THREE.InstancedMesh
          ? "instanced-mesh"
          : explainUnreadMesh(object);
    if (unread !== undefined) {
      ++fallbackMeshes;
      drawnTriangles += attached.lod.sourceTriangles;
      findings.push({
        code: "lod-unproved-view",
        mesh: object.name || "unnamed-mesh",
        reason: unread,
      });
      return;
    }
    drawnTriangles += selection.triangles;
    if (selection.findings.length > 0) findings.push(...selection.findings);
    if (selection.tierIndex > 0) {
      ++reducedMeshes;
      overrides.push({ mesh: object, geometry: selection.geometry });
    } else if (selection.fallbackToFull) {
      ++fallbackMeshes;
    }
  });

  return {
    overrides,
    evaluatedMeshes,
    reducedMeshes,
    fallbackMeshes,
    fullTriangles,
    drawnTriangles,
    findings,
  };
}
