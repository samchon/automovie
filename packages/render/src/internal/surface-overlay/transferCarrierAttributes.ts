import * as THREE from "three";

import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { createSkinRest } from "../scene-assembly/createSkinRest";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import { SKIN_REST_DEFORMATION } from "../skeletal-pose/SKIN_REST_DEFORMATION";
import type { VisitSkinInfluences } from "../skeletal-pose/VisitSkinInfluences";
import { prepareSkinInfluenceVisit } from "../skeletal-pose/prepareSkinInfluenceVisit";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { ISurfaceCarrierAnchor } from "./ISurfaceCarrierAnchor";

/**
 * Give each vertex of an overlay geometry the interpolated deformation
 * attributes of the carrier triangle below it.
 *
 * A skinned carrier transfers its joint indices, weights and any influences
 * beyond four; a crowd carrier transfers its baked cycle rows, shares and
 * per-member phase; a wind-bent carrier transfers its blade base and tip.
 * All three follow one barycentric law over the carrier's corners.
 */
export function transferCarrierAttributes(
  carrier: THREE.Mesh,
  geometry: THREE.BufferGeometry,
  anchors: readonly ISurfaceCarrierAnchor[],
  own: (resource: IOwnedResource) => void,
): void {
  const count: number = anchors.length;
  if (count === 0) return;

  if (isSkinnedMesh(carrier)) {
    const visit: VisitSkinInfluences | undefined = prepareSkinInfluenceVisit(
      carrier.geometry,
    );
    if (visit !== undefined) {
      const keepRest: boolean =
        readSkinRest(carrier.geometry) !== undefined ||
        readVertexDeformations(carrier).includes(SKIN_REST_DEFORMATION);
      const { indices, weights, restOffsets, restPairs } = blendInfluences(
        anchors,
        visit,
        keepRest,
      );
      geometry.setAttribute("skinIndex", new THREE.BufferAttribute(indices, 4));
      geometry.setAttribute(
        "skinWeight",
        new THREE.BufferAttribute(weights, 4),
      );
      if (restPairs.length > 0) {
        const rest: ReturnType<typeof createSkinRest> = createSkinRest(
          restPairs,
        );
        own(rest);
        geometry.setAttribute(
          "skinRest",
          new THREE.BufferAttribute(restOffsets, 2),
        );
        geometry.userData.automovieSkinRest = rest;
      }
    }
  }

  const rowsAttr:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = carrier.geometry.getAttribute("automovieRows");
  const sharesAttr:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = carrier.geometry.getAttribute("automovieShares");
  if (rowsAttr !== undefined && sharesAttr !== undefined) {
    const { indices, weights } = blendInfluences(
      anchors,
      (vertex, emit): void => {
        for (let slot: number = 0; slot < 4; ++slot) {
          const share: number = sharesAttr.getComponent(vertex, slot);
          if (share > 0) emit(rowsAttr.getComponent(vertex, slot), share);
        }
      },
      false,
    );
    geometry.setAttribute(
      "automovieRows",
      new THREE.BufferAttribute(indices, 4),
    );
    geometry.setAttribute(
      "automovieShares",
      new THREE.BufferAttribute(weights, 4),
    );
    const phaseAttr:
      | THREE.BufferAttribute
      | THREE.InterleavedBufferAttribute
      | undefined = carrier.geometry.getAttribute("automoviePhase");
    if (phaseAttr !== undefined)
      geometry.setAttribute(
        "automoviePhase",
        new THREE.InstancedBufferAttribute(
          new Float32Array(phaseAttr.array),
          phaseAttr.itemSize,
        ),
      );
  }

  const bendBase:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = carrier.geometry.getAttribute("automovieBendBase");
  const bendTip:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = carrier.geometry.getAttribute("automovieBendTip");
  if (bendBase !== undefined && bendTip !== undefined) {
    geometry.setAttribute(
      "automovieBendBase",
      interpolateVec3(bendBase, anchors),
    );
    geometry.setAttribute(
      "automovieBendTip",
      interpolateVec3(bendTip, anchors),
    );
  }
}

/**
 * Blend weighted index influences from three carrier corners at each overlay
 * vertex, keeping the strongest four (and optional overflow pairs) normalized
 * to sum to one.
 */
function blendInfluences(
  anchors: readonly ISurfaceCarrierAnchor[],
  visit: VisitSkinInfluences,
  keepRest: boolean,
): {
  readonly indices: Uint16Array<ArrayBuffer>;
  readonly weights: Float32Array<ArrayBuffer>;
  readonly restOffsets: Float32Array<ArrayBuffer>;
  readonly restPairs: number[];
} {
  const count: number = anchors.length;
  const indices: Uint16Array<ArrayBuffer> = new Uint16Array(count * 4);
  const weights: Float32Array<ArrayBuffer> = new Float32Array(count * 4);
  const restOffsets: Float32Array<ArrayBuffer> = new Float32Array(
    keepRest ? count * 2 : 0,
  );
  const restPairs: number[] = [];
  const totals: Map<number, number> = new Map();

  for (let vertex: number = 0; vertex < count; ++vertex) {
    totals.clear();
    const { corners, shares }: ISurfaceCarrierAnchor = anchors[vertex]!;
    for (let k: number = 0; k < 3; ++k) {
      const share: number = shares[k]!;
      if (share <= 0) continue;
      visit(corners[k]!, (joint: number, weight: number): void => {
        const contribution: number = share * weight;
        if (contribution > 0)
          totals.set(joint, (totals.get(joint) ?? 0) + contribution);
      });
    }
    const entries: [number, number][] = [...totals.entries()].sort(
      (a: [number, number], b: [number, number]): number =>
        b[1] - a[1] || a[0] - b[0],
    );
    const chosen: [number, number][] = keepRest ? entries : entries.slice(0, 4);
    const sum: number = chosen.reduce(
      (acc: number, [, weight]: [number, number]): number => acc + weight,
      0,
    );
    if (sum <= 0) {
      weights[vertex * 4] = 1;
      continue;
    }
    const limit: number = Math.min(4, chosen.length);
    for (let slot: number = 0; slot < limit; ++slot) {
      const [joint, weight]: [number, number] = chosen[slot]!;
      indices[vertex * 4 + slot] = joint;
      weights[vertex * 4 + slot] = weight / sum;
    }
    if (keepRest && chosen.length > 4) {
      const first: number = restPairs.length / 2;
      const extra: number = chosen.length - 4;
      restOffsets[vertex * 2] = first;
      restOffsets[vertex * 2 + 1] = extra;
      for (let slot: number = 4; slot < chosen.length; ++slot) {
        const [joint, weight]: [number, number] = chosen[slot]!;
        restPairs.push(joint, weight / sum);
      }
    }
  }
  return { indices, weights, restOffsets, restPairs };
}

function interpolateVec3(
  source: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  anchors: readonly ISurfaceCarrierAnchor[],
): THREE.BufferAttribute {
  const out: Float32Array<ArrayBuffer> = new Float32Array(anchors.length * 3);
  for (let vertex: number = 0; vertex < anchors.length; ++vertex) {
    const { corners, shares }: ISurfaceCarrierAnchor = anchors[vertex]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      let value: number = 0;
      for (let k: number = 0; k < 3; ++k)
        value += shares[k]! * source.getComponent(corners[k]!, axis);
      out[vertex * 3 + axis] = value;
    }
  }
  return new THREE.BufferAttribute(out, 3);
}
