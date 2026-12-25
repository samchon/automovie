import * as THREE from "three";

import { drawsMorphTargets } from "../collision-inspection/drawsMorphTargets";
import { fixShadowRole } from "../environment-lighting/fixShadowRole";
import { copyRenderMaterial } from "../material-textures/copyRenderMaterial";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import type { ISurfaceCarrierAnchor } from "../surface-overlay/ISurfaceCarrierAnchor";
import { bindOverlayToCarrier } from "../surface-overlay/bindOverlayToCarrier";
import { isGpuCarriedMesh } from "../surface-overlay/isGpuCarriedMesh";
import { prototypeWorldMatrix } from "../surface-overlay/prototypeWorldMatrix";
import { transferCarrierAttributes } from "../surface-overlay/transferCarrierAttributes";
import { isMeshLambertMaterial } from "../three-kinds/isMeshLambertMaterial";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ISurfaceGraphicAnchor } from "./ISurfaceGraphicAnchor";
import type { ISurfaceGraphicMesh } from "./ISurfaceGraphicMesh";
import type { ISurfaceGraphicResource } from "./ISurfaceGraphicResource";
import type { ISurfaceGraphicSheet } from "./ISurfaceGraphicSheet";
import { SURFACE_GRAPHIC_OFFSET } from "./SURFACE_GRAPHIC_OFFSET";
import { SURFACE_GRAPHIC_SEAL_ALPHA } from "./SURFACE_GRAPHIC_SEAL_ALPHA";

/**
 * Turn one clipped graphic layer into carrier-bound meshes when any triangle
 * underneath it is drawn by a skeleton, an instanced crowd or a GPU vertex
 * program. Returns `null` when every triangle lies on a plain CPU mesh.
 */
export function buildCarriedSurfaceMeshes(props: {
  readonly clipped: THREE.BufferGeometry;
  readonly anchors: readonly ISurfaceGraphicAnchor[];
  readonly material: THREE.MeshBasicMaterial | THREE.MeshLambertMaterial;
  readonly renderOrder: number;
  readonly sealOrder: number;
  readonly isFeed: boolean;
  readonly rootWorld: THREE.Matrix4;
  readonly owned: ISurfaceGraphicResource[];
  readonly sheets?: ISurfaceGraphicSheet[];
  readonly reuseMaterial: boolean;
}): {
  readonly layers: readonly THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
  readonly seals: readonly THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
} | null {
  const { clipped, anchors, rootWorld, owned, sheets } = props;
  if (anchors.length === 0) return null;

  const groups: Map<THREE.Mesh, number[]> = new Map();
  let hasGpuCarrier: boolean = false;
  for (let t: number = 0; t + 2 < anchors.length; t += 3) {
    const carrier: THREE.Mesh | undefined = anchors[t]!.cell.relief?.body?.mesh;
    if (carrier === undefined) continue;
    if (isGpuCarriedMesh(carrier)) hasGpuCarrier = true;
    const list: number[] | undefined = groups.get(carrier);
    if (list === undefined) groups.set(carrier, [t]);
    else list.push(t);
  }
  if (!hasGpuCarrier) return null;

  const own = (resource: ISurfaceGraphicResource): void => {
    owned.push(resource);
  };
  const single: boolean = groups.size === 1;
  const layers: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [];
  const seals: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  let materialUsed: boolean = !props.reuseMaterial;

  for (const [carrier, starts] of groups) {
    const sliceGeometry: THREE.BufferGeometry = single
      ? clipped
      : extractTriangles(clipped, starts);
    if (!single) owned.push(sliceGeometry);
    const sliceAnchors: ISurfaceGraphicAnchor[] = single
      ? [...anchors]
      : starts.flatMap((start: number): readonly ISurfaceGraphicAnchor[] => [
          anchors[start]!,
          anchors[start + 1]!,
          anchors[start + 2]!,
        ]);
    const layerMaterial: THREE.MeshBasicMaterial | THREE.MeshLambertMaterial =
      materialUsed
        ? (copyRenderMaterial(props.material) as
            | THREE.MeshBasicMaterial
            | THREE.MeshLambertMaterial)
        : props.material;
    if (materialUsed) owned.push(layerMaterial);
    materialUsed = true;

    const sealMaterial: THREE.MeshBasicMaterial | null = layerMaterial.colorWrite
      ? new THREE.MeshBasicMaterial({
          colorWrite: false,
          depthWrite: true,
          transparent: true,
          map: props.isFeed ? null : layerMaterial.map,
          opacity: layerMaterial.opacity,
          alphaTest: SURFACE_GRAPHIC_SEAL_ALPHA,
          side: layerMaterial.side,
          ...SURFACE_GRAPHIC_OFFSET,
        })
      : null;
    if (sealMaterial !== null) owned.push(sealMaterial);

    if (isGpuCarriedMesh(carrier)) {
      const toCarrier: THREE.Matrix4 = prototypeWorldMatrix(carrier)
        .invert()
        .multiply(rootWorld);
      sliceGeometry.applyMatrix4(toCarrier);
      if (toCarrier.determinant() < 0)
        reverseUnindexedTriangles(sliceGeometry, sliceAnchors);
      const carrierAnchors: readonly ISurfaceCarrierAnchor[] = sliceAnchors.map(
        ({ cell, shares }): ISurfaceCarrierAnchor => ({
          corners: cell.relief!.body!.vertices,
          shares,
        }),
      );
      transferCarrierAttributes(carrier, sliceGeometry, carrierAnchors, own);
      const layerMesh: THREE.Mesh<
        THREE.BufferGeometry,
        THREE.MeshBasicMaterial | THREE.MeshLambertMaterial
      > = bindOverlayToCarrier(
        carrier,
        sliceGeometry,
        layerMaterial,
        {
          castShadow: false,
          receiveShadow: isMeshLambertMaterial(layerMaterial),
          fixShadow: true,
        },
        own,
      );
      layerMesh.renderOrder = props.renderOrder;
      layers.push(layerMesh);
      if (sealMaterial !== null) {
        const sealMesh: THREE.Mesh<
          THREE.BufferGeometry,
          THREE.MeshBasicMaterial
        > = bindOverlayToCarrier(
          carrier,
          sliceGeometry,
          sealMaterial,
          { castShadow: false, receiveShadow: false, fixShadow: true },
          own,
        );
        if (!props.isFeed)
          sealMesh.onBeforeRender = (): void => {
            sealMaterial.map = layerMaterial.map;
          };
        sealMesh.renderOrder = props.sealOrder;
        seals.push(sealMesh);
      }
      if (
        isSkinnedMesh(carrier) &&
        isSkinnedMesh(layerMesh) &&
        (drawsMorphTargets(carrier) || readSparseMorphMesh(carrier))
      )
        sheets?.push({
          geometry: sliceGeometry,
          anchors: sliceAnchors,
          carrier,
          overlay: layerMesh,
        });
    } else {
      const layerMesh: ISurfaceGraphicMesh = new THREE.Mesh(
        sliceGeometry,
        layerMaterial,
      );
      fixShadowRole(layerMesh, {
        cast: false,
        receive: isMeshLambertMaterial(layerMaterial),
      });
      layerMesh.renderOrder = props.renderOrder;
      layers.push(layerMesh);
      sheets?.push({ geometry: sliceGeometry, anchors: sliceAnchors });
      if (sealMaterial !== null) {
        const sealMesh: THREE.Mesh<
          THREE.BufferGeometry,
          THREE.MeshBasicMaterial
        > = new THREE.Mesh(sliceGeometry, sealMaterial);
        if (!props.isFeed)
          sealMesh.onBeforeRender = (): void => {
            sealMaterial.map = layerMaterial.map;
          };
        fixShadowRole(sealMesh, { cast: false, receive: false });
        sealMesh.renderOrder = props.sealOrder;
        seals.push(sealMesh);
      }
    }
  }

  if (!single) clipped.dispose();
  return { layers, seals };
}

function extractTriangles(
  source: THREE.BufferGeometry,
  starts: readonly number[],
): THREE.BufferGeometry {
  const out: THREE.BufferGeometry = new THREE.BufferGeometry();
  const count: number = starts.length * 3;
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const size: number = attribute.itemSize;
    const values: Float32Array<ArrayBuffer> = new Float32Array(count * size);
    let dst: number = 0;
    for (const start of starts)
      for (let k: number = 0; k < 3; ++k) {
        const src: number = start + k;
        for (let c: number = 0; c < size; ++c)
          values[dst * size + c] = attribute.getComponent(src, c);
        ++dst;
      }
    out.setAttribute(name, new THREE.BufferAttribute(values, size));
  }
  return out;
}

function reverseUnindexedTriangles(
  geometry: THREE.BufferGeometry,
  anchors: ISurfaceGraphicAnchor[],
): void {
  const count: number = anchors.length;
  for (let i: number = 0; i + 2 < count; i += 3) {
    const swap: ISurfaceGraphicAnchor = anchors[i + 1]!;
    anchors[i + 1] = anchors[i + 2]!;
    anchors[i + 2] = swap;
  }
  for (const attribute of Object.values(geometry.attributes)) {
    const size: number = attribute.itemSize;
    for (let i: number = 0; i + 2 < count; i += 3)
      for (let c: number = 0; c < size; ++c) {
        const b: number = attribute.getComponent(i + 1, c);
        attribute.setComponent(i + 1, c, attribute.getComponent(i + 2, c));
        attribute.setComponent(i + 2, c, b);
      }
    attribute.needsUpdate = true;
  }
}
