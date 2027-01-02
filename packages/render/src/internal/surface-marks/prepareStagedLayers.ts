import {
  AutoMovieGeometrySpatialSearchOperations,
  AutoMovieGeometrySurfaceLayer,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedLayer,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { ISurfaceCarrierAnchor } from "../surface-overlay/ISurfaceCarrierAnchor";
import { bindOverlayToCarrier } from "../surface-overlay/bindOverlayToCarrier";
import { transferCarrierAttributes } from "../surface-overlay/transferCarrierAttributes";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ILinkSurfaceTriangle } from "./ILinkSurfaceTriangle";
import { SURFACE_LAYER } from "./SURFACE_LAYER";
import { anchorLayerVertices } from "./anchorLayerVertices";
import { matrixOfLink } from "./matrixOfLink";
import { prepareLayerGeometryUpdater } from "./prepareLayerGeometryUpdater";
import { prepareMotionRows } from "./prepareMotionRows";
import { prepareRestReading } from "./prepareRestReading";
import { prepareSurfaceHistory } from "./prepareSurfaceHistory";
import { surfaceOfLink } from "./surfaceOfLink";

/** All bindings of a model replace the same set of displayed layers. */
const LAYERS: WeakMap<THREE.Object3D, IOwnedResource[]> = new WeakMap();

function releaseLayers(resources: IOwnedResource[]): void {
  const releases = resources.map((resource) => (): void => resource.dispose());
  resources.length = 0;
  restoreRenderModeState(releases);
}

/**
 * Prepare a body to show the matter that lies over its links, such as foam on a head or snow
 * on the ground.
 *
 * Each layer is drawn over the surface of its link. It is as deep as the declared matter less
 * what the solids that passed since the begin of the motion took off, so a picture of a late
 * second shows every earlier stroke. Over a rigid part it rides that link; over a skin each
 * vertex inherits the skin weights of the carrier triangle below it and draws by the skin's
 * own skeleton and vertex program, so matter bends smoothly across joints.
 *
 * The model has to be at rest now.
 *
 * @param still Seven numbers for each link of the rig: where it stands in the object of the
 *   model at rest, and its unit quaternion.
 * @param nodes The nodes that ride each link, by the id of the link.
 * @param register Takes the current layers' lifetime for the model.
 * @returns What takes a motion and draws its matter at a second, or answers `null` when none
 *   lies over the body.
 */
export function prepareStagedLayers(
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  rig: IAutoMovieResolvedRig,
  still: Float64Array,
  nodes: ReadonlyMap<string, readonly THREE.Object3D[]>,
  register: (resource: IOwnedResource) => void = (): void => undefined,
): (
  motion: IAutoMovieRenderBodyMotion,
  rows?: ReturnType<typeof prepareMotionRows>,
) => ((second: number, frames: Float64Array) => void) | null {
  const links: Map<THREE.Object3D, number> = new Map();
  for (const [number, { id }] of rig.links.entries())
    for (const node of nodes.get(id) ?? []) links.set(node, number);
  links.set(object, 0);
  const atRest: ReturnType<typeof prepareRestReading> = prepareRestReading(
    object,
  );

  function own(resource: IOwnedResource): void {
    let resources = LAYERS.get(object);
    if (resources === undefined) {
      const held: IOwnedResource[] = [];
      register({
        dispose(): void {
          LAYERS.delete(object);
          releaseLayers(held);
        },
      });
      LAYERS.set(object, held);
      resources = held;
    }
    resources.push(resource);
  }

  return (
    { motion, body, interval },
    known = prepareMotionRows(motion),
  ): ((second: number, frames: Float64Array) => void) | null => {
    for (
      const code of
      ["layer-coarse", "layer-bare", "layer-part-unknown", "layer-uneven", "layer-history"]
    )
      clearDrawFaults(object, code);
    const stale = LAYERS.get(object);
    if (stale !== undefined) releaseLayers(stale);
    const layers: readonly IAutoMovieStagedLayer[] =
      motion.layers?.filter((layer): boolean => layer.body === body) ?? [];
    if (!layers.length) return null;
    // A body that is prepared for another motion has moved since it was bound.
    const surfaces: readonly ReturnType<typeof surfaceOfLink>[] = atRest(() =>
      layers.map((layer) =>
        surfaceOfLink(
          object,
          links,
          layer.link,
          matrixOfLink(still, layer.link).invert(),
          partsOf(layer),
        ),
      ),
    );
    let drawn: readonly IDrawn[];
    try {
      drawn = layers.flatMap(
        (layer, number): readonly IDrawn[] =>
          drawLayer(layer, surfaces[number]!, prepareSurfaceHistory(
            motion, body, interval.end, known, true, layer,
          )?.({
            link: layer.link,
            box: new THREE.Box3().setFromArray(surfaces[number]!.positions),
          })),
      );
    } catch (error) {
      const partial = LAYERS.get(object);
      if (partial !== undefined)
        restoreRenderModeState([(): void => releaseLayers(partial)], { error });
      throw error;
    }
    const toObject: THREE.Matrix4 = new THREE.Matrix4();
    const linkMatrix: THREE.Matrix4 = new THREE.Matrix4();
    const linkPos: THREE.Vector3 = new THREE.Vector3();
    const linkRot: THREE.Quaternion = new THREE.Quaternion();
    const linkScale: THREE.Vector3 = new THREE.Vector3(1, 1, 1);
    return (second, now): void => {
      if (object.matrixAutoUpdate) object.updateMatrix();
      toObject.copy(object.matrix).invert();
      for (const { link, mesh, rigid, draw } of drawn) {
        if (rigid) {
          const offset: number = 7 * link;
          linkMatrix.compose(
            linkPos.fromArray(now, offset),
            linkRot.fromArray(now, offset + 3),
            linkScale,
          );
          mesh.matrix.copy(toObject).multiply(linkMatrix);
          mesh.matrixWorldNeedsUpdate = true;
        }
        draw(second);
      }
    };
  };

  function drawLayer(
    { id, link, material, repose, patches }: IAutoMovieStagedLayer,
    surface: ReturnType<typeof surfaceOfLink>,
    history: ReturnType<NonNullable<ReturnType<typeof prepareSurfaceHistory>>> | undefined,
  ): readonly IDrawn[] {
    if (!history) return [];
    const { seconds, pieces, presses } = history;
    if (history.missing) setDrawFault(object, {
      code: "layer-history",
      about: id,
      message: `Earlier motion is unavailable for "${id}". The layer starts with its patches at the first available motion.`,
    });
    const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
    const upright = pieces[0]!.back.find((matrix) => matrix !== null);
    if (upright) up.transformDirection(upright);
    if (!surface.indices.length) setDrawFault(object, {
      code: "layer-bare",
      about: id,
      message: `The matter "${id}" is not drawn, because its link has no drawn surface.`,
    });
    const lays: AutoMovieGeometrySurfaceLayer.ILay[] = [];
    let leaves: number[] | undefined;
    let stated: number = 0;
    let asked: number = 0;
    for (const { layer, seconds: times, spots, offset } of pieces) {
      const end: number = times.at(-1)!;
      for (const amount of layer.given) {
        asked += volumeAt(amount, end);
        if (layer.by?.length !== 0) continue;
        leaves ??= new Array<number>(seconds.length).fill(0);
        const volumes = volumesOf(amount, times);
        for (let i: number = 0; i < volumes.length; ++i)
          leaves[offset + i]! += volumes[i]!;
      }
      for (const [number, lay] of layer.lays.entries()) {
        const volume: number = volumeAt(lay, end);
        if (volume === 0) continue;
        stated += volume;
        lays.push({
          offset,
          radius: lay.radius,
          volumes: volumesOf(lay, times),
          places: spots[number]!,
        });
      }
    }
    const made: ReturnType<typeof AutoMovieGeometrySurfaceLayer.prepare> = AutoMovieGeometrySurfaceLayer.prepare({
      ...surface,
      up: { x: up.x, y: up.y, z: up.z },
      repose,
      seconds,
      patches,
      ...(leaves && { leaves }),
      lays,
      presses,
    });
    const coarse: readonly string[] = [
      ...(made.success ? [] : made.errors.map(({ reason }): string => reason)),
      ...(history.whole ? [] : ["What passes it or lands on it is too fast for its size, so its track has gaps."]),
    ];
    if (coarse.length) setDrawFault(object, {
      code: "layer-coarse",
      about: id,
      category: "warning",
      message: `The matter "${id}" is drawn less exactly: ${coarse.join(" ")}`,
    });
    const { positions, normals, indices, read, laid, taken }: AutoMovieGeometrySurfaceLayer.IPrepared = made.value;
    if (Math.abs(stated - laid) > UNEVEN * stated) setDrawFault(object, {
      code: "layer-uneven",
      about: `${id} laid`,
      category: "warning",
      message: `Of the matter "${id}" ${laid.toPrecision(3)} m³ are laid down and ${stated.toPrecision(3)} m³ are stated, because a body was not there all the time or has no surface.`,
    });
    if (asked > 0 && Math.abs(asked - taken) > UNEVEN * Math.max(asked, taken)) setDrawFault(object, {
      code: "layer-uneven",
      about: `${id} taken`,
      category: "warning",
      message: `${taken.toPrecision(3)} m³ go from the matter "${id}" and ${asked.toPrecision(3)} m³ are stated as taken from it. State the volume that goes, or an empty "by" where no solid takes it off.`,
    });

    const hasSkin: boolean =
      indices.length > 0 &&
      surface.triangles.some(({ mesh }): boolean => isSkinnedMesh(mesh));
    if (!hasSkin)
      return [
        buildRigidLayer(
          id,
          link,
          material,
          positions,
          normals,
          indices,
          read,
          seconds,
        ),
      ];

    // Assign each output triangle to its carrier using its interior centroid so
    // welded seam vertices shared by two meshes never misassign a triangle.
    const triCount: number = Math.floor(indices.length / 3);
    const centroids: Float64Array = new Float64Array(triCount * 3);
    for (let t: number = 0; t < triCount; ++t) {
      const i0: number = indices[3 * t]! * 3;
      const i1: number = indices[3 * t + 1]! * 3;
      const i2: number = indices[3 * t + 2]! * 3;
      centroids[3 * t] = (positions[i0]! + positions[i1]! + positions[i2]!) / 3;
      centroids[3 * t +
        1] =
        (positions[i0 +
        1]! +
        positions[i1 +
        1]! +
        positions[i2 +
        1]!) / 3;
      centroids[3 * t +
        2] =
        (positions[i0 +
        2]! +
        positions[i1 +
        2]! +
        positions[i2 +
        2]!) / 3;
    }
    const tree: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy =
      AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(surface.positions, surface.indices);
    const triAnchors: ReturnType<typeof anchorLayerVertices> = anchorLayerVertices(
      tree,
      surface.triangles,
      centroids,
    );
    const rigidTriangles: number[] = [];
    const skinnedGroups: Map<THREE.SkinnedMesh, { toMesh: THREE.Matrix4; tris: number[] }> = new Map();
    for (let t: number = 0; t < triCount; ++t) {
      const hit: { readonly triangle: ILinkSurfaceTriangle } = triAnchors[t]!;
      if (isSkinnedMesh(hit.triangle.mesh)) {
        const entry = skinnedGroups.get(hit.triangle.mesh);
        if (entry === undefined)
          skinnedGroups.set(hit.triangle.mesh, { toMesh: hit.triangle.toMesh, tris: [3 * t] });
        else entry.tris.push(3 * t);
      } else {
        rigidTriangles.push(3 * t);
      }
    }

    const result: IDrawn[] = [];
    if (rigidTriangles.length > 0) {
      const compact = compactLayerSlice(
        positions,
        normals,
        indices,
        rigidTriangles,
      );
      result.push(
        buildRigidLayer(
          id,
          link,
          material,
          compact.positions,
          compact.normals,
          compact.indices,
          read,
          seconds,
          compact.sourceVertices,
        ),
      );
    }
    for (const [carrier, { toMesh, tris }] of skinnedGroups) {
      const compact = compactLayerSlice(positions, normals, indices, tris);
      const count: number = compact.sourceVertices.length;
      // Anchor every vertex of this carrier slice against ONLY this carrier's
      // triangles so welded boundary vertices always index this carrier's skin.
      const sliceAnchored: ReturnType<typeof anchorLayerVertices> =
        anchorLayerVertices(tree, surface.triangles, compact.positions, carrier);
      const basePos: Float32Array<ArrayBuffer> = new Float32Array(count * 3);
      const baseOffset: Float32Array<ArrayBuffer> = new Float32Array(count * 3);
      const point: THREE.Vector3 = new THREE.Vector3();
      const offset: THREE.Vector3 = new THREE.Vector3();
      const linear: THREE.Matrix3 = new THREE.Matrix3().setFromMatrix4(toMesh);
      const carrierAnchors: ISurfaceCarrierAnchor[] = new Array(count);
      for (let i: number = 0; i < count; ++i) {
        const src: number = compact.sourceVertices[i]!;
        point
          .set(positions[3 * src]!, positions[3 * src + 1]!, positions[3 * src + 2]!)
          .applyMatrix4(toMesh);
        basePos[3 * i] = point.x;
        basePos[3 * i + 1] = point.y;
        basePos[3 * i + 2] = point.z;
        offset
          .set(normals[3 * src]!, normals[3 * src + 1]!, normals[3 * src + 2]!)
          .applyMatrix3(linear);
        baseOffset[3 * i] = offset.x;
        baseOffset[3 * i + 1] = offset.y;
        baseOffset[3 * i + 2] = offset.z;
        const hit = sliceAnchored[i]!;
        carrierAnchors[i] = {
          corners: hit.triangle.corners,
          shares: hit.shares,
        };
      }
      const sliceIndices: number[] = [...compact.indices];
      if (toMesh.determinant() < 0) {
        for (let t: number = 0; t + 2 < sliceIndices.length; t += 3) {
          const swap: number = sliceIndices[t + 1]!;
          sliceIndices[t + 1] = sliceIndices[t + 2]!;
          sliceIndices[t + 2] = swap;
        }
      }
      const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
      const position: THREE.BufferAttribute = new THREE.BufferAttribute(
        new Float32Array(basePos),
        3,
      );
      position.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute("position", position);
      geometry.setIndex(sliceIndices);
      geometry.computeVertexNormals();
      own(geometry);
      transferCarrierAttributes(carrier, geometry, carrierAnchors, own);
      const layerMaterial: THREE.Material = buildRenderMaterial(material);
      own(layerMaterial);
      const mesh: THREE.Mesh = bindOverlayToCarrier(
        carrier,
        geometry,
        layerMaterial,
        { castShadow: true, receiveShadow: true },
        own,
      );
      mesh.name = `${id}#layer`;
      mesh.userData[SURFACE_LAYER] = true;
      own({ dispose: (): void => void mesh.removeFromParent() });
      object.add(mesh);
      const shown: Float32Array = new Float32Array(count);
      let hasShown: boolean = false;
      let lastSecond: number = NaN;
      let visibleCount: number = 0;
      const places: Float32Array = position.array as Float32Array;
      const sourceVertices: readonly number[] = compact.sourceVertices;
      const updater: ReturnType<typeof prepareLayerGeometryUpdater> =
        prepareLayerGeometryUpdater(
          geometry,
          position,
          sliceIndices,
          count,
        );
      result.push({
        link,
        mesh,
        rigid: false,
        draw: (second): void => {
          if (hasShown && sameLayerSample(seconds, lastSecond, second)) return;
          lastSecond = second;
          const full: Float32Array = read(second);
          const changed: number[] = [];
          const beforeCoords: number[] | null = hasShown ? [] : null;
          for (let v: number = 0; v < count; ++v) {
            const depth: number = full[sourceVertices[v]!]!;
            const prev: number = shown[v]!;
            if (hasShown && depth === prev) continue;
            const at: number = v * 3;
            if (beforeCoords !== null)
              beforeCoords.push(places[at]!, places[at + 1]!, places[at + 2]!);
            changed.push(v);
            if (hasShown && prev > 0) --visibleCount;
            if (depth > 0) ++visibleCount;
            shown[v] = depth;
            const lift: number = depth > 0 ? depth : -SUNK;
            places[at] = basePos[at]! + lift * baseOffset[at]!;
            places[at + 1] = basePos[at + 1]! + lift * baseOffset[at + 1]!;
            places[at + 2] = basePos[at + 2]! + lift * baseOffset[at + 2]!;
          }
          if (changed.length === 0) return;
          const initial: boolean = !hasShown;
          hasShown = true;
          mesh.visible = visibleCount > 0;
          updater.commit(
            changed,
            initial,
            beforeCoords !== null && changed.length < count
              ? Float32Array.from(beforeCoords)
              : undefined,
          );
          if (isAutoMovieSkinnedMesh(mesh)) mesh.invalidatePose();
        },
      });
    }
    return result;
  }

  function buildRigidLayer(
    id: string,
    link: number,
    material: IAutoMovieStagedLayer["material"],
    positions: Float64Array,
    normals: Float64Array,
    indices: Uint32Array,
    read: (second: number) => Float32Array,
    seconds: readonly number[],
    sourceVertices?: readonly number[],
  ): IDrawn {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const position: THREE.BufferAttribute = new THREE.BufferAttribute(
      new Float32Array(positions.length),
      3,
    );
    position.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", position);
    geometry.setIndex([...indices]);
    own(geometry);
    const mesh: THREE.Mesh = new THREE.Mesh(
      geometry,
      buildRenderMaterial(material),
    );
    mesh.name = `${id}#layer`;
    mesh.userData[SURFACE_LAYER] = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    own(mesh.material as THREE.Material);
    own({ dispose: (): void => void mesh.removeFromParent() });
    object.add(mesh);
    const vertexCount: number = positions.length / 3;
    const shown: Float32Array = new Float32Array(vertexCount);
    let hasShown: boolean = false;
    let lastSecond: number = NaN;
    let visibleCount: number = 0;
    const places: Float32Array = position.array as Float32Array;
    const updater: ReturnType<typeof prepareLayerGeometryUpdater> =
      prepareLayerGeometryUpdater(
        geometry,
        position,
        indices,
        vertexCount,
      );
    return {
      link,
      mesh,
      rigid: true,
      draw: (second): void => {
        if (hasShown && sameLayerSample(seconds, lastSecond, second)) return;
        lastSecond = second;
        const depths: Float32Array = read(second);
        const changed: number[] = [];
        const beforeCoords: number[] | null = hasShown ? [] : null;
        for (let v: number = 0; v < vertexCount; ++v) {
          const depth: number =
            sourceVertices === undefined ? depths[v]! : depths[sourceVertices[v]!]!;
          const prev: number = shown[v]!;
          if (hasShown && depth === prev) continue;
          const at: number = v * 3;
          if (beforeCoords !== null)
            beforeCoords.push(places[at]!, places[at + 1]!, places[at + 2]!);
          changed.push(v);
          if (hasShown && prev > 0) --visibleCount;
          if (depth > 0) ++visibleCount;
          shown[v] = depth;
          const lift: number = depth > 0 ? depth : -SUNK;
          places[at] = positions[at]! + lift * normals[at]!;
          places[at + 1] = positions[at + 1]! + lift * normals[at + 1]!;
          places[at + 2] = positions[at + 2]! + lift * normals[at + 2]!;
        }
        if (changed.length === 0) return;
        const initial: boolean = !hasShown;
        hasShown = true;
        mesh.visible = visibleCount > 0;
        updater.commit(
          changed,
          initial,
          beforeCoords !== null && changed.length < vertexCount
            ? Float32Array.from(beforeCoords)
            : undefined,
        );
      },
    };
  }

  /** The parts that bear a layer, or `null` for all. */
  function partsOf(
    { id, parts: names }: IAutoMovieStagedLayer,
  ): ReadonlySet<THREE.Object3D> | null {
    if (!names) return null;
    const unknown: readonly string[] = names.filter(
      (name): boolean => !parts.has(name),
    );
    if (unknown.length) setDrawFault(object, {
      code: "layer-part-unknown",
      about: id,
      message: `The matter "${id}" shall lie on ${unknown.map((name): string => `"${name}"`).join(", ")}, which the model does not have.`,
    });
    return new Set(
      names.flatMap((name): readonly THREE.Object3D[] => {
        const part: THREE.Object3D | undefined = parts.get(name);
        return part ? [part] : [];
      }),
    );
  }
}

/** How far a corner without matter lies below its surface, so that the surface hides it, metres. */
const SUNK: number = 1e-3;

/**
 * Whether `AutoMovieGeometrySurfaceLayer.prepare`'s linear-interpolating `read`
 * is guaranteed to return the exact same depths at `current` as at `previous`.
 */
function sameLayerSample(
  seconds: readonly number[],
  previous: number,
  current: number,
): boolean {
  if (Object.is(previous, current)) return true;
  const count: number = seconds.length;
  if (count <= 1) return true;
  const first: number = seconds[0]!;
  if (previous < first && current < first) return true;
  const last: number = seconds[count - 1]!;
  if (previous >= last && current >= last) return true;
  return false;
}

/** Share by which what is taken off a layer may differ from what is stated as taken from it. */
const UNEVEN: number = 0.1;

/** Compact one carrier's triangles into a dense vertex subset. */
function compactLayerSlice(
  positions: Float64Array,
  normals: Float64Array,
  indices: Uint32Array,
  tris: readonly number[],
): {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly indices: Uint32Array;
  readonly sourceVertices: readonly number[];
} {
  const remap: Map<number, number> = new Map();
  const sourceVertices: number[] = [];
  const compactIndices: number[] = [];
  for (const t of tris)
    for (let k: number = 0; k < 3; ++k) {
      const v: number = indices[t + k]!;
      let next: number | undefined = remap.get(v);
      if (next === undefined) {
        next = sourceVertices.length;
        remap.set(v, next);
        sourceVertices.push(v);
      }
      compactIndices.push(next);
    }
  const outPositions: Float64Array = new Float64Array(
    sourceVertices.length * 3,
  );
  const outNormals: Float64Array = new Float64Array(sourceVertices.length * 3);
  for (let i: number = 0; i < sourceVertices.length; ++i) {
    const src: number = sourceVertices[i]!;
    outPositions[3 * i] = positions[3 * src]!;
    outPositions[3 * i + 1] = positions[3 * src + 1]!;
    outPositions[3 * i + 2] = positions[3 * src + 2]!;
    outNormals[3 * i] = normals[3 * src]!;
    outNormals[3 * i + 1] = normals[3 * src + 1]!;
    outNormals[3 * i + 2] = normals[3 * src + 2]!;
  }
  return {
    positions: outPositions,
    normals: outNormals,
    indices: Uint32Array.from(compactIndices),
    sourceVertices,
  };
}

/** The mesh of one layer. */
interface IDrawn {
  readonly link: number;
  readonly mesh: THREE.Mesh;
  readonly rigid: boolean;
  readonly draw: (second: number) => void;
}

/** What the declaration has supplied by the cut, on this motion's own clock. */
function volumeAt(
  { interval: { start, end }, volume }: IAutoMovieStagedLayer.IAmount,
  second: number,
): number {
  return end > start
    ? volume * Math.min(1, Math.max(0, (second - start) / (end - start)))
    : second >= start ? volume : 0;
}

/** What comes or goes since each previous row, in cubic metres. */
function volumesOf(
  amount: IAutoMovieStagedLayer.IAmount,
  seconds: readonly number[],
): readonly number[] {
  let previous: number = 0;
  return seconds.map((second): number => {
    const now: number = volumeAt(amount, second);
    const change: number = now - previous;
    previous = now;
    return change;
  });
}
