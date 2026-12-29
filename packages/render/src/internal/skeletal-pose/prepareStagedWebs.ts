import type {
  IAutoMovieCompiledModel,
  IAutoMovieResolvedRig,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { CARTOON_NORMAL } from "../cartoon-drawing/CARTOON_NORMAL";
import { bindCollisionIntangible } from "../collision-inspection/bindCollisionIntangible";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { isBufferAttribute } from "../three-kinds/isBufferAttribute";
import { isMesh } from "../three-kinds/isMesh";
import { createContactGeometry } from "./createContactGeometry";

/**
 * Bind compiled drawn-only webs of a staged model so each pose updates only
 * the contiguous strip slices whose anchor links changed transform (#8841).
 *
 * Every valid web mesh is marked collision-intangible immediately so collision
 * collectors treat drawn-only webs as non-solid. Link frames are read directly
 * from the staged body's already-solved `frames` buffer relative to the root
 * link without any second pose solve or topology rebuild; rigid world motion
 * with unchanged internal joints performs zero strip updates and zero GPU
 * uploads. Geometries detach lazily from the shared prepared template on the
 * first strip mutation so sibling instances keep their shared rest buffers
 * intact.
 */
export function prepareStagedWebs(
  target: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  rig: IAutoMovieResolvedRig,
  still: Float64Array,
  webs: readonly IAutoMovieCompiledModel.IWeb[] | undefined,
  own: (resource: IOwnedResource) => void = (): void => undefined,
  onStripUpdate?: (webId: string, strip: number) => void,
): ((frames: Float64Array) => void) | null {
  if (webs === undefined || webs.length === 0) return null;

  clearDrawFaults(target.object, "web-missing");
  clearDrawFaults(target.object, "web-link-missing");
  clearDrawFaults(target.object, "web-mismatch");

  const linkIndexById: Map<string, number> = new Map();
  for (let i: number = 0; i < rig.links.length; ++i)
    linkIndexById.set(rig.links[i]!.id, i);

  // Root link rest transform in object space (7 floats: px, py, pz, qx, qy, qz, qw).
  const rootRestPx: number = still[0]!;
  const rootRestPy: number = still[1]!;
  const rootRestPz: number = still[2]!;
  const rootRestQx: number = still[3]!;
  const rootRestQy: number = still[4]!;
  const rootRestQz: number = still[5]!;
  const rootRestQw: number = still[6]!;

  const prepared: IPreparedStagedWeb[] = [];
  for (const web of webs) {
    const node: THREE.Object3D | undefined = target.parts.get(web.partId);
    if (node === undefined || !isMesh(node)) {
      setDrawFault(target.object, {
        code: "web-missing",
        about: web.partId,
        message: `The body "${target.object.name}" declares web "${web.partId}", which is not one of its drawn mesh parts.`,
      });
      continue;
    }
    bindCollisionIntangible(node);

    const { rows, cols, closed, smooth, anchors }: IAutoMovieCompiledModel.IWeb = web;
    if (rows < 2 || cols < 2 || anchors.length !== rows * cols) {
      setDrawFault(target.object, {
        code: "web-mismatch",
        about: web.partId,
        message: `The web "${web.partId}" has an invalid ${rows}x${cols} anchor layout.`,
      });
      continue;
    }

    const stripCount: number = closed ? rows : rows - 1;
    const quadCount: number = cols - 1;
    const vertsPerSide: number = smooth ? 2 * cols : 4 * quadCount;
    const vertsPerStrip: number = 2 * vertsPerSide;
    const totalVerts: number = stripCount * vertsPerStrip;

    const templatePos = node.geometry.getAttribute("position");
    if (templatePos === undefined || templatePos.count !== totalVerts) {
      setDrawFault(target.object, {
        code: "web-mismatch",
        about: web.partId,
        message: `The web "${web.partId}" expects ${totalVerts} vertices, but its drawn mesh has ${templatePos?.count ?? 0}.`,
      });
      continue;
    }

    // Build reverse indices: unique link index -> anchor slots & dependent strips.
    const uniqueLinks: number[] = [];
    const slotByLinkIndex: Map<number, number> = new Map();
    const anchorsBySlot: number[][] = [];
    const anchorLinkSlots: Int32Array = new Int32Array(anchors.length);
    let missingLink: string | null = null;
    for (let i: number = 0; i < anchors.length; ++i) {
      const linkName: string = anchors[i]!.link;
      const linkIndex: number | undefined = linkIndexById.get(linkName);
      if (linkIndex === undefined) {
        missingLink = linkName;
        break;
      }
      let slot: number | undefined = slotByLinkIndex.get(linkIndex);
      if (slot === undefined) {
        slot = uniqueLinks.length;
        slotByLinkIndex.set(linkIndex, slot);
        uniqueLinks.push(linkIndex);
        anchorsBySlot.push([]);
      }
      anchorLinkSlots[i] = slot;
      anchorsBySlot[slot]!.push(i);
    }
    if (missingLink !== null) {
      setDrawFault(target.object, {
        code: "web-link-missing",
        about: web.partId,
        message: `The web "${web.partId}" anchors to link "${missingLink}", which the staged rig does not carry.`,
      });
      continue;
    }

    const stripsBySlot: number[][] = Array.from(
      { length: uniqueLinks.length },
      (): number[] => [],
    );
    for (let s: number = 0; s < stripCount; ++s) {
      const r0: number = s;
      const r1: number = (s + 1) % rows;
      const seenSlots: Set<number> = new Set();
      for (let c: number = 0; c < cols; ++c) {
        seenSlots.add(anchorLinkSlots[r0 * cols + c]!);
        seenSlots.add(anchorLinkSlots[r1 * cols + c]!);
      }
      for (const slot of seenSlots) stripsBySlot[slot]!.push(s);
    }

    // Store anchor local points flat in binary64 for zero-allocation evaluation.
    const localPoints: Float64Array = new Float64Array(anchors.length * 3);
    for (let i: number = 0; i < anchors.length; ++i) {
      const p = anchors[i]!.localPoint;
      localPoints[3 * i] = p.x;
      localPoints[3 * i + 1] = p.y;
      localPoints[3 * i + 2] = p.z;
    }

    // Initialize previous local frames from rest `still` so writing rest does zero work.
    const prevFrames: Float64Array = new Float64Array(uniqueLinks.length * 7);
    const currFrames: Float64Array = new Float64Array(uniqueLinks.length * 7);
    for (let u: number = 0; u < uniqueLinks.length; ++u) {
      const linkOff: number = 7 * uniqueLinks[u]!;
      const dstOff: number = 7 * u;
      for (let k: number = 0; k < 7; ++k) prevFrames[dstOff + k] = still[linkOff + k]!;
    }

    prepared.push({
      id: web.partId,
      mesh: node,
      ownedGeometry: null,
      posAttr: null,
      normAttr: null,
      posUpload: null,
      normUpload: null,
      rows,
      cols,
      stripCount,
      quadCount,
      vertsPerSide,
      vertsPerStrip,
      smooth,
      uniqueLinks: Int32Array.from(uniqueLinks),
      anchorsBySlot,
      stripsBySlot,
      localPoints,
      prevFrames,
      currFrames,
      worldPoints: new Float64Array(anchors.length * 3),
      worldInitialized: false,
      faceNormals: new Float64Array(quadCount * 3),
      changedSlots: new Int32Array(uniqueLinks.length),
      stripStamp: new Int32Array(stripCount),
      dirtyStrips: new Int32Array(stripCount),
      stamp: 0,
    });
  }

  if (prepared.length === 0) return null;

  return (frames: Float64Array): void => {
    // Inverse of posed root world frame T_0: (invQx, invQy, invQz, invQw) and (-invR * p0).
    const r0Px: number = frames[0]!;
    const r0Py: number = frames[1]!;
    const r0Pz: number = frames[2]!;
    const invQx: number = -frames[3]!;
    const invQy: number = -frames[4]!;
    const invQz: number = -frames[5]!;
    const invQw: number = frames[6]!;

    // Precompose base transform B = T_rootRest * inverse(T_0).
    // bQ = rootRestQ * invQ
    const bQx: number =
      rootRestQw * invQx + rootRestQx * invQw + rootRestQy * invQz - rootRestQz * invQy;
    const bQy: number =
      rootRestQw * invQy - rootRestQx * invQz + rootRestQy * invQw + rootRestQz * invQx;
    const bQz: number =
      rootRestQw * invQz + rootRestQx * invQy - rootRestQy * invQx + rootRestQz * invQw;
    const bQw: number =
      rootRestQw * invQw - rootRestQx * invQx - rootRestQy * invQy - rootRestQz * invQz;
    // bP = rootRestP - rotate(bQ, r0P)
    const tx0: number = 2 * (bQy * r0Pz - bQz * r0Py);
    const ty0: number = 2 * (bQz * r0Px - bQx * r0Pz);
    const tz0: number = 2 * (bQx * r0Py - bQy * r0Px);
    const bPx: number =
      rootRestPx - (r0Px + bQw * tx0 + (bQy * tz0 - bQz * ty0));
    const bPy: number =
      rootRestPy - (r0Py + bQw * ty0 + (bQz * tx0 - bQx * tz0));
    const bPz: number =
      rootRestPz - (r0Pz + bQw * tz0 + (bQx * ty0 - bQy * tx0));

    for (let w: number = 0; w < prepared.length; ++w) {
      const state: IPreparedStagedWeb = prepared[w]!;
      const {
        uniqueLinks,
        prevFrames,
        currFrames,
        changedSlots,
      }: IPreparedStagedWeb = state;

      let changedCount: number = 0;
      for (let u: number = 0; u < uniqueLinks.length; ++u) {
        const linkOff: number = 7 * uniqueLinks[u]!;
        const lx: number = frames[linkOff]!;
        const ly: number = frames[linkOff + 1]!;
        const lz: number = frames[linkOff + 2]!;
        const lqx: number = frames[linkOff + 3]!;
        const lqy: number = frames[linkOff + 4]!;
        const lqz: number = frames[linkOff + 5]!;
        const lqw: number = frames[linkOff + 6]!;

        // T_local = B * T_link
        const tpx: number = 2 * (bQy * lz - bQz * ly);
        const tpy: number = 2 * (bQz * lx - bQx * lz);
        const tpz: number = 2 * (bQx * ly - bQy * lx);
        const px: number = bPx + lx + bQw * tpx + (bQy * tpz - bQz * tpy);
        const py: number = bPy + ly + bQw * tpy + (bQz * tpx - bQx * tpz);
        const pz: number = bPz + lz + bQw * tpz + (bQx * tpy - bQy * tpx);
        const qx: number = bQw * lqx + bQx * lqw + bQy * lqz - bQz * lqy;
        const qy: number = bQw * lqy - bQx * lqz + bQy * lqw + bQz * lqx;
        const qz: number = bQw * lqz + bQx * lqy - bQy * lqx + bQz * lqw;
        const qw: number = bQw * lqw - bQx * lqx - bQy * lqy - bQz * lqz;

        const dst: number = 7 * u;
        currFrames[dst] = px;
        currFrames[dst + 1] = py;
        currFrames[dst + 2] = pz;
        currFrames[dst + 3] = qx;
        currFrames[dst + 4] = qy;
        currFrames[dst + 5] = qz;
        currFrames[dst + 6] = qw;

        if (!sameRigidTuple(prevFrames, currFrames, dst)) {
          changedSlots[changedCount++] = u;
        }
      }

      if (changedCount === 0) continue;

      // Lazy first initialization of all rest world points before writing partial strip deltas.
      if (!state.worldInitialized) {
        for (let u: number = 0; u < uniqueLinks.length; ++u) {
          transformSlotAnchors(state, u, prevFrames);
        }
        state.worldInitialized = true;
      }

      // Recompute model-space anchor points ONLY for links that changed.
      const nextStamp: number = ++state.stamp;
      let dirtyCount: number = 0;
      for (let i: number = 0; i < changedCount; ++i) {
        const slot: number = changedSlots[i]!;
        transformSlotAnchors(state, slot, currFrames);
        const dst: number = 7 * slot;
        for (let k: number = 0; k < 7; ++k) prevFrames[dst + k] = currFrames[dst + k]!;
        const strips: readonly number[] = state.stripsBySlot[slot]!;
        for (let j: number = 0; j < strips.length; ++j) {
          const s: number = strips[j]!;
          if (state.stripStamp[s] !== nextStamp) {
            state.stripStamp[s] = nextStamp;
            state.dirtyStrips[dirtyCount++] = s;
          }
        }
      }

      if (dirtyCount === 0) continue;

      // Lazily detach geometry from shared template on first mutation.
      const newlyDetached: boolean = state.ownedGeometry === null;
      if (newlyDetached) detachWebGeometry(state, own);

      const posAttr: THREE.BufferAttribute = state.posAttr!;
      const normAttr: THREE.BufferAttribute = state.normAttr!;
      const posArr: Float32Array = posAttr.array as Float32Array;
      const normArr: Float32Array = normAttr.array as Float32Array;
      const floatsPerStrip: number = state.vertsPerStrip * 3;

      for (let i: number = 0; i < dirtyCount; ++i) {
        const s: number = state.dirtyStrips[i]!;
        writeStrip(state, s, posArr, normArr);
        onStripUpdate?.(state.id, s);
      }

      markWebUpload(
        posAttr,
        state.posUpload!,
        newlyDetached,
        state.dirtyStrips,
        dirtyCount,
        floatsPerStrip,
      );
      markWebUpload(
        normAttr,
        state.normUpload!,
        newlyDetached,
        state.dirtyStrips,
        dirtyCount,
        floatsPerStrip,
      );

      state.ownedGeometry!.boundingBox = null;
      state.ownedGeometry!.boundingSphere = null;
      state.ownedGeometry!.userData.automovieRestRevision =
        (state.ownedGeometry!.userData.automovieRestRevision ?? 0) + 1;
    }
  };
}

interface IUploadState {
  uploaded: boolean;
  fullPending: boolean;
}

interface IPreparedStagedWeb {
  readonly id: string;
  readonly mesh: THREE.Mesh;
  ownedGeometry: THREE.BufferGeometry | null;
  posAttr: THREE.BufferAttribute | null;
  normAttr: THREE.BufferAttribute | null;
  posUpload: IUploadState | null;
  normUpload: IUploadState | null;
  readonly rows: number;
  readonly cols: number;
  readonly stripCount: number;
  readonly quadCount: number;
  readonly vertsPerSide: number;
  readonly vertsPerStrip: number;
  readonly smooth: boolean;
  readonly uniqueLinks: Int32Array;
  readonly anchorsBySlot: readonly (readonly number[])[];
  readonly stripsBySlot: readonly (readonly number[])[];
  readonly localPoints: Float64Array;
  readonly prevFrames: Float64Array;
  readonly currFrames: Float64Array;
  readonly worldPoints: Float64Array;
  worldInitialized: boolean;
  readonly faceNormals: Float64Array;
  readonly changedSlots: Int32Array;
  readonly stripStamp: Int32Array;
  readonly dirtyStrips: Int32Array;
  stamp: number;
}

function sameRigidTuple(
  a: Float64Array,
  b: Float64Array,
  off: number,
): boolean {
  const samePos: boolean =
    Math.abs(a[off]! - b[off]!) <= 1e-12 &&
    Math.abs(a[off + 1]! - b[off + 1]!) <= 1e-12 &&
    Math.abs(a[off + 2]! - b[off + 2]!) <= 1e-12;
  if (!samePos) return false;
  const dot: number =
    a[off + 3]! * b[off + 3]! +
    a[off + 4]! * b[off + 4]! +
    a[off + 5]! * b[off + 5]! +
    a[off + 6]! * b[off + 6]!;
  return Math.abs(Math.abs(dot) - 1) <= 1e-12;
}

function transformSlotAnchors(
  state: IPreparedStagedWeb,
  slot: number,
  frames: Float64Array,
): void {
  const fOff: number = 7 * slot;
  const px: number = frames[fOff]!;
  const py: number = frames[fOff + 1]!;
  const pz: number = frames[fOff + 2]!;
  const qx: number = frames[fOff + 3]!;
  const qy: number = frames[fOff + 4]!;
  const qz: number = frames[fOff + 5]!;
  const qw: number = frames[fOff + 6]!;

  const anchors: readonly number[] = state.anchorsBySlot[slot]!;
  const { localPoints, worldPoints }: IPreparedStagedWeb = state;
  for (let i: number = 0; i < anchors.length; ++i) {
    const idx: number = anchors[i]!;
    const o: number = 3 * idx;
    const vx: number = localPoints[o]!;
    const vy: number = localPoints[o + 1]!;
    const vz: number = localPoints[o + 2]!;
    const tx: number = 2 * (qy * vz - qz * vy);
    const ty: number = 2 * (qz * vx - qx * vz);
    const tz: number = 2 * (qx * vy - qy * vx);
    worldPoints[o] = px + vx + qw * tx + (qy * tz - qz * ty);
    worldPoints[o + 1] = py + vy + qw * ty + (qz * tx - qx * tz);
    worldPoints[o + 2] = pz + vz + qw * tz + (qx * ty - qy * tx);
  }
}

function writeStrip(
  state: IPreparedStagedWeb,
  s: number,
  posArr: Float32Array,
  normArr: Float32Array,
): void {
  const {
    rows,
    cols,
    quadCount,
    vertsPerSide,
    vertsPerStrip,
    smooth,
    worldPoints,
    faceNormals,
  }: IPreparedStagedWeb = state;
  const r0: number = s;
  const r1: number = (s + 1) % rows;
  const base: number = s * vertsPerStrip;
  const backBase: number = base + vertsPerSide;

  for (let c: number = 0; c < quadCount; ++c) {
    const o00: number = 3 * (r0 * cols + c);
    const o01: number = 3 * (r0 * cols + c + 1);
    const o10: number = 3 * (r1 * cols + c);
    const o11: number = 3 * (r1 * cols + c + 1);
    const p00x: number = worldPoints[o00]!;
    const p00y: number = worldPoints[o00 + 1]!;
    const p00z: number = worldPoints[o00 + 2]!;
    const e10x: number = worldPoints[o10]! - p00x;
    const e10y: number = worldPoints[o10 + 1]! - p00y;
    const e10z: number = worldPoints[o10 + 2]! - p00z;
    const e11x: number = worldPoints[o11]! - p00x;
    const e11y: number = worldPoints[o11 + 1]! - p00y;
    const e11z: number = worldPoints[o11 + 2]! - p00z;
    const e01x: number = worldPoints[o01]! - p00x;
    const e01y: number = worldPoints[o01 + 1]! - p00y;
    const e01z: number = worldPoints[o01 + 2]! - p00z;

    const sx: number =
      (e10y * e11z - e10z * e11y) + (e11y * e01z - e11z * e01y);
    const sy: number =
      (e10z * e11x - e10x * e11z) + (e11z * e01x - e11x * e01z);
    const sz: number =
      (e10x * e11y - e10y * e11x) + (e11x * e01y - e11y * e01x);
    const len: number = Math.hypot(sx, sy, sz);
    const no: number = 3 * c;
    if (len > 0) {
      faceNormals[no] = sx / len;
      faceNormals[no + 1] = sy / len;
      faceNormals[no + 2] = sz / len;
    } else {
      faceNormals[no] = 0;
      faceNormals[no + 1] = 1;
      faceNormals[no + 2] = 0;
    }
  }

  if (smooth) {
    for (let c: number = 0; c < cols; ++c) {
      let nx: number = 0;
      let ny: number = 0;
      let nz: number = 0;
      if (c > 0) {
        const lo: number = 3 * (c - 1);
        nx += faceNormals[lo]!;
        ny += faceNormals[lo + 1]!;
        nz += faceNormals[lo + 2]!;
      }
      if (c < quadCount) {
        const ro: number = 3 * c;
        nx += faceNormals[ro]!;
        ny += faceNormals[ro + 1]!;
        nz += faceNormals[ro + 2]!;
      }
      const len: number = Math.hypot(nx, ny, nz);
      if (len > 0) {
        nx /= len;
        ny /= len;
        nz /= len;
      } else {
        nx = 0;
        ny = 1;
        nz = 0;
      }
      const o0: number = 3 * (r0 * cols + c);
      const o1: number = 3 * (r1 * cols + c);
      putVertex(posArr, normArr, base + c, worldPoints, o0, nx, ny, nz);
      putVertex(posArr, normArr, base + cols + c, worldPoints, o1, nx, ny, nz);
      putVertex(posArr, normArr, backBase + c, worldPoints, o0, -nx, -ny, -nz);
      putVertex(posArr, normArr, backBase + cols + c, worldPoints, o1, -nx, -ny, -nz);
    }
  } else {
    for (let c: number = 0; c < quadCount; ++c) {
      const no: number = 3 * c;
      const nx: number = faceNormals[no]!;
      const ny: number = faceNormals[no + 1]!;
      const nz: number = faceNormals[no + 2]!;
      const o00: number = 3 * (r0 * cols + c);
      const o01: number = 3 * (r0 * cols + c + 1);
      const o10: number = 3 * (r1 * cols + c);
      const o11: number = 3 * (r1 * cols + c + 1);
      const fo: number = base + 4 * c;
      const bo: number = backBase + 4 * c;
      putVertex(posArr, normArr, fo, worldPoints, o00, nx, ny, nz);
      putVertex(posArr, normArr, fo + 1, worldPoints, o01, nx, ny, nz);
      putVertex(posArr, normArr, fo + 2, worldPoints, o10, nx, ny, nz);
      putVertex(posArr, normArr, fo + 3, worldPoints, o11, nx, ny, nz);
      putVertex(posArr, normArr, bo, worldPoints, o00, -nx, -ny, -nz);
      putVertex(posArr, normArr, bo + 1, worldPoints, o01, -nx, -ny, -nz);
      putVertex(posArr, normArr, bo + 2, worldPoints, o10, -nx, -ny, -nz);
      putVertex(posArr, normArr, bo + 3, worldPoints, o11, -nx, -ny, -nz);
    }
  }
}

function putVertex(
  posArr: Float32Array,
  normArr: Float32Array,
  vertexIndex: number,
  worldPoints: Float64Array,
  pointOffset: number,
  nx: number,
  ny: number,
  nz: number,
): void {
  const o: number = 3 * vertexIndex;
  posArr[o] = worldPoints[pointOffset]!;
  posArr[o + 1] = worldPoints[pointOffset + 1]!;
  posArr[o + 2] = worldPoints[pointOffset + 2]!;
  normArr[o] = nx;
  normArr[o + 1] = ny;
  normArr[o + 2] = nz;
}

function detachWebGeometry(
  state: IPreparedStagedWeb,
  own: (resource: IOwnedResource) => void,
): void {
  const source: THREE.BufferGeometry = state.mesh.geometry;
  const geometry: THREE.BufferGeometry = createContactGeometry(source);
  const sharedNormal = source.getAttribute("normal");
  if (
    sharedNormal !== undefined &&
    isBufferAttribute(sharedNormal) &&
    geometry.getAttribute("normal") === sharedNormal
  ) {
    geometry.setAttribute("normal", sharedNormal.clone());
  } else if (geometry.getAttribute("normal") === undefined) {
    const pos = readBufferAttribute(geometry, "position");
    geometry.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(new Float32Array(pos.count * 3), 3),
    );
  }
  if (geometry.getAttribute(CARTOON_NORMAL) !== undefined)
    geometry.deleteAttribute(CARTOON_NORMAL);

  const posAttr: THREE.BufferAttribute = readBufferAttribute(geometry, "position");
  const normAttr: THREE.BufferAttribute = readBufferAttribute(geometry, "normal");
  posAttr.setUsage(THREE.DynamicDrawUsage);
  normAttr.setUsage(THREE.DynamicDrawUsage);

  state.posUpload = trackUpload(posAttr);
  state.normUpload = trackUpload(normAttr);
  state.posAttr = posAttr;
  state.normAttr = normAttr;
  state.ownedGeometry = geometry;
  state.mesh.geometry = geometry;
  own(geometry);
}

function trackUpload(attribute: THREE.BufferAttribute): IUploadState {
  const upload: IUploadState = { uploaded: false, fullPending: true };
  attribute.onUpload((): void => {
    if (!upload.uploaded) attribute.clearUpdateRanges();
    upload.uploaded = true;
    upload.fullPending = false;
  });
  return upload;
}

function markWebUpload(
  attribute: THREE.BufferAttribute,
  upload: IUploadState,
  forceFull: boolean,
  dirtyStrips: Int32Array,
  dirtyCount: number,
  floatsPerStrip: number,
): void {
  const totalFloats: number = attribute.count * 3;
  if (forceFull || !upload.uploaded || upload.fullPending) {
    attribute.clearUpdateRanges();
    if (upload.uploaded) attribute.addUpdateRange(0, totalFloats);
    upload.fullPending = true;
    attribute.needsUpdate = true;
    return;
  }
  if (dirtyCount * floatsPerStrip >= totalFloats) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, totalFloats);
    upload.fullPending = true;
    attribute.needsUpdate = true;
    return;
  }
  for (let i: number = 0; i < dirtyCount; ++i) {
    const start: number = dirtyStrips[i]! * floatsPerStrip;
    const end: number = start + floatsPerStrip;
    const existing = attribute.updateRanges.find(
      (range): boolean => range.start <= end && start <= range.start + range.count,
    );
    if (existing === undefined) attribute.addUpdateRange(start, floatsPerStrip);
    else {
      const mergedEnd: number = Math.max(existing.start + existing.count, end);
      existing.start = Math.min(existing.start, start);
      existing.count = mergedEnd - existing.start;
    }
  }
  attribute.needsUpdate = true;
}
