import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySurfaceLayer,
  type AutoMovieGeometrySurfaceMarks,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedLayer,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { ISurfaceCarrierAnchor } from "../surface-overlay/ISurfaceCarrierAnchor";
import { bindOverlayToCarrier } from "../surface-overlay/bindOverlayToCarrier";
import { transferCarrierAttributes } from "../surface-overlay/transferCarrierAttributes";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ILinkSurfaceTriangle } from "./ILinkSurfaceTriangle";
import type { IMotionRow } from "./IMotionRow";
import type { IPassingSolid } from "./IPassingSolid";
import { SURFACE_LAYER } from "./SURFACE_LAYER";
import { anchorLayerVertices } from "./anchorLayerVertices";
import { frameOfLink } from "./frameOfLink";
import { leastHalfOf } from "./leastHalfOf";
import { listPassingSolids } from "./listPassingSolids";
import { matrixOfLink } from "./matrixOfLink";
import { prepareMotionRows } from "./prepareMotionRows";
import { prepareRestReading } from "./prepareRestReading";
import { readStagedRows } from "./readStagedRows";
import { surfaceOfLink } from "./surfaceOfLink";
import { transformOf } from "./transformOf";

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
 * @param own Takes what is made here and has to be released with the model.
 * @returns What takes a motion and draws its matter at a second, or answers `null` when none
 *   lies over the body.
 */
export function prepareStagedLayers(
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  rig: IAutoMovieResolvedRig,
  still: Float64Array,
  nodes: ReadonlyMap<string, readonly THREE.Object3D[]>,
  own: (resource: IOwnedResource) => void = (): void => undefined,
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

  return (
    { motion, body, interval },
    known = prepareMotionRows(motion),
  ): ((second: number, frames: Float64Array) => void) | null => {
    for (
      const code of
      ["layer-coarse", "layer-bare", "layer-part-unknown", "layer-uneven"]
    )
      clearDrawFaults(object, code);
    const stale: THREE.Mesh[] = [];
    object.traverse((node): void => {
      if (isMesh(node) && node.userData[SURFACE_LAYER] === true)
        stale.push(node);
    });
    for (const child of stale) {
      child.removeFromParent();
      child.geometry.dispose();
    }
    const layers: readonly IAutoMovieStagedLayer[] =
      motion.layers?.filter((layer): boolean => layer.body === body) ?? [];
    if (!layers.length) return null;
    const read: IMotionRow | null = known();
    if (!read) return null;

    const passing: readonly (readonly IPassingSolid[])[] = layers.map(
      ({ by }): readonly IPassingSolid[] =>
        listPassingSolids(motion, (other, link): boolean =>
          by
            ? by.some((one): boolean => one.body === other && one.link === link)
            : other !== body,
        ),
    );
    // What was done before the seconds that are played is still seen in them.
    const rows: readonly IAutoMovieStagedSample[] = readStagedRows(
      read,
      { start: motion.interval.start, end: interval.end },
      Math.min(
        ...passing.flat().map(({ solid }): number => leastHalfOf(solid)),
        ...layers.flatMap(({ lays }): readonly number[] => lays.map((
          { radius },
        ): number => radius / 2)),
      ),
    );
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
    const drawn: readonly IDrawn[] = layers.flatMap(
      (layer, number): readonly IDrawn[] =>
        drawLayer(layer, surfaces[number]!, passing[number]!, rows),
    );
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
    { id, body, link, material, repose, patches, lays, by, given }: IAutoMovieStagedLayer,
    surface: ReturnType<typeof surfaceOfLink>,
    passing: readonly IPassingSolid[],
    rows: readonly IAutoMovieStagedSample[],
  ): readonly IDrawn[] {
    const seconds: readonly number[] = rows.map(({ second }): number => second);
    const back: readonly (THREE.Matrix4 | null)[] = rows.map((
      row,
    ): THREE.Matrix4 | null =>
      frameOfLink(row, body, link)?.invert() ?? null);
    const upright: THREE.Matrix4 | undefined = back.find((matrix) => matrix !== null) ??
      undefined;
    const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0);
    if (upright) up.transformDirection(upright);
    if (!surface.indices.length) setDrawFault(object, {
      code: "layer-bare",
      about: id,
      message: `The matter "${id}" is not drawn, because its link has no drawn surface.`,
    });
    const givenVolumes: readonly (readonly number[])[] | null =
      by?.length === 0 && given.length > 0
        ? given.map((one): readonly number[] => volumesOf(one, seconds))
        : null;
    const made: ReturnType<typeof AutoMovieGeometrySurfaceLayer.prepare> = AutoMovieGeometrySurfaceLayer.prepare({
      ...surface,
      up: { x: up.x, y: up.y, z: up.z },
      repose,
      seconds,
      patches,
      // Matter that no solid takes off leaves by itself.
      ...(givenVolumes !== null
        ? {
            leaves: seconds.map((_, row): number => {
              let sum: number = 0;
              for (let g: number = 0; g < givenVolumes.length; ++g)
                sum += givenVolumes[g]![row]!;
              return sum;
            }),
          }
        : {}),
      lays: lays.map((lay): AutoMovieGeometrySurfaceLayer.ILay => ({
        radius: lay.radius,
        volumes: volumesOf(lay, seconds),
        places: rows.map((row, number): IAutoMovieVector3 | null => {
          const from: THREE.Matrix4 | null = lay.from.body < 0
            ? new THREE.Matrix4()
            : frameOfLink(row, lay.from.body, lay.from.link);
          const to: THREE.Matrix4 | null = back[number]!;
          if (!from || !to) return null;
          const { x, y, z }: THREE.Vector3 = new THREE.Vector3()
            .copy(lay.place)
            .applyMatrix4(from)
            .applyMatrix4(to);
          return { x, y, z };
        }),
      })),
      presses: passing.map((
        { solid, ...other },
      ): AutoMovieGeometrySurfaceMarks.IPress => ({
        solid,
        places: rows.map((row, number): IAutoMovieRigidTransform | null => {
          const from: THREE.Matrix4 | null = frameOfLink(row, other.body, other.link);
          const to: THREE.Matrix4 | null = back[number]!;
          return from && to ? transformOf(from.premultiply(to)) : null;
        }),
      })),
    });
    if (!made.success) setDrawFault(object, {
      code: "layer-coarse",
      about: id,
      category: "warning",
      message: `The matter "${id}" is drawn less exactly: ${made.errors.map(({ reason }): string => reason).join(" ")}`,
    });
    const { positions, normals, indices, read, laid, taken }: AutoMovieGeometrySurfaceLayer.IPrepared = made.value;
    const stated: number = lays.reduce(
      (sum, { volume }): number => sum + volume,
      0,
    );
    if (Math.abs(stated - laid) > UNEVEN * stated) setDrawFault(object, {
      code: "layer-uneven",
      about: `${id} laid`,
      category: "warning",
      message: `Of the matter "${id}" ${laid.toPrecision(3)} m³ are laid down and ${stated.toPrecision(3)} m³ are stated, because a body was not there all the time or has no surface.`,
    });
    const asked: number = given.reduce(
      (sum, { volume }): number => sum + volume,
      0,
    );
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
      return [buildRigidLayer(id, link, material, positions, normals, indices, read)];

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
    const triAnchors: ReturnType<typeof anchorLayerVertices> = anchorLayerVertices(
      surface.positions,
      surface.indices,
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
      const rigidCount: number = compact.sourceVertices.length;
      const rigidDepths: Float32Array = new Float32Array(rigidCount);
      result.push(
        buildRigidLayer(
          id,
          link,
          material,
          compact.positions,
          compact.normals,
          compact.indices,
          (second: number): Float32Array => {
            const full: Float32Array = read(second);
            for (let v: number = 0; v < rigidCount; ++v)
              rigidDepths[v] = full[compact.sourceVertices[v]!]!;
            return rigidDepths;
          },
        ),
      );
    }
    for (const [carrier, { toMesh, tris }] of skinnedGroups) {
      const compact = compactLayerSlice(positions, normals, indices, tris);
      const count: number = compact.sourceVertices.length;
      // Anchor every vertex of this carrier slice against ONLY this carrier's
      // triangles so welded boundary vertices always index this carrier's skin.
      const carrierTriangles: ILinkSurfaceTriangle[] = [];
      const carrierIndices: number[] = [];
      for (let st: number = 0; st < surface.triangles.length; ++st) {
        const tri: ILinkSurfaceTriangle = surface.triangles[st]!;
        if (tri.mesh !== carrier) continue;
        carrierTriangles.push(tri);
        carrierIndices.push(
          surface.indices[3 * st]!,
          surface.indices[3 * st + 1]!,
          surface.indices[3 * st + 2]!,
        );
      }
      const sliceAnchored: ReturnType<typeof anchorLayerVertices> =
        anchorLayerVertices(
          surface.positions,
          carrierIndices,
          carrierTriangles,
          compact.positions,
        );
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
      transferCarrierAttributes(carrier, geometry, carrierAnchors, own);
      const layerMaterial: THREE.Material = buildRenderMaterial(material);
      own(geometry);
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
      object.add(mesh);
      const shown: Float32Array = new Float32Array(count);
      let hasShown: boolean = false;
      const places: Float32Array = position.array as Float32Array;
      const sourceVertices: readonly number[] = compact.sourceVertices;
      const updater: ILayerGeometryUpdater = prepareLayerGeometryUpdater(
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
          const full: Float32Array = read(second);
          let visible: boolean = false;
          const changed: number[] = [];
          for (let v: number = 0; v < count; ++v) {
            const depth: number = full[sourceVertices[v]!]!;
            if (depth > 0) visible = true;
            if (!hasShown || depth !== shown[v]) changed.push(v);
          }
          if (changed.length === 0) return;
          const initial: boolean = !hasShown;
          hasShown = true;
          mesh.visible = visible;
          for (let i: number = 0; i < changed.length; ++i) {
            const v: number = changed[i]!;
            const depth: number = full[sourceVertices[v]!]!;
            shown[v] = depth;
            const lift: number = depth > 0 ? depth : -SUNK;
            const at: number = v * 3;
            places[at] = basePos[at]! + lift * baseOffset[at]!;
            places[at + 1] = basePos[at + 1]! + lift * baseOffset[at + 1]!;
            places[at + 2] = basePos[at + 2]! + lift * baseOffset[at + 2]!;
          }
          updater.commit(changed, initial);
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
  ): IDrawn {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const position: THREE.BufferAttribute = new THREE.BufferAttribute(
      new Float32Array(positions.length),
      3,
    );
    position.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", position);
    geometry.setIndex([...indices]);
    const mesh: THREE.Mesh = new THREE.Mesh(
      geometry,
      buildRenderMaterial(material),
    );
    mesh.name = `${id}#layer`;
    mesh.userData[SURFACE_LAYER] = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    own(geometry);
    own(mesh.material as THREE.Material);
    object.add(mesh);
    const vertexCount: number = positions.length / 3;
    const shown: Float32Array = new Float32Array(vertexCount);
    let hasShown: boolean = false;
    const places: Float32Array = position.array as Float32Array;
    const updater: ILayerGeometryUpdater = prepareLayerGeometryUpdater(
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
        const depths: Float32Array = read(second);
        let visible: boolean = false;
        const changed: number[] = [];
        for (let v: number = 0; v < vertexCount; ++v) {
          const depth: number = depths[v]!;
          if (depth > 0) visible = true;
          if (!hasShown || depth !== shown[v]) changed.push(v);
        }
        if (changed.length === 0) return;
        const initial: boolean = !hasShown;
        hasShown = true;
        mesh.visible = visible;
        for (let i: number = 0; i < changed.length; ++i) {
          const v: number = changed[i]!;
          const depth: number = depths[v]!;
          shown[v] = depth;
          const lift: number = depth > 0 ? depth : -SUNK;
          const at: number = v * 3;
          places[at] = positions[at]! + lift * normals[at]!;
          places[at + 1] = positions[at + 1]! + lift * normals[at + 1]!;
          places[at + 2] = positions[at + 2]! + lift * normals[at + 2]!;
        }
        updater.commit(changed, initial);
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

/** What comes or goes up to each second since the one before it, cubic metres. */
function volumesOf(
  { interval: { start, end }, volume }: IAutoMovieStagedLayer.IAmount,
  seconds: readonly number[],
): readonly number[] {
  const before = (second: number): number =>
    end > start
      ? volume * Math.min(1, Math.max(0, (second - start) / (end - start)))
      : second >= start
        ? volume
        : 0;
  return seconds.map(
    (second, row): number => before(second) - (row === 0 ? 0 : before(seconds[row - 1]!)),
  );
}

interface ILayerGeometryUpdater {
  readonly commit: (changed: readonly number[], initial: boolean) => void;
}

/**
 * Incremental normal recomputation and partial GPU upload range tracking for
 * a staged surface layer.
 */
function prepareLayerGeometryUpdater(
  geometry: THREE.BufferGeometry,
  position: THREE.BufferAttribute,
  indices: ArrayLike<number>,
  vertexCount: number,
): ILayerGeometryUpdater {
  const triCount: number = (indices.length / 3) | 0;
  const counts: Int32Array = new Int32Array(vertexCount);
  for (let i: number = 0; i < triCount * 3; ++i) ++counts[indices[i]!]!;
  const offsets: Int32Array = new Int32Array(vertexCount + 1);
  for (let v: number = 0; v < vertexCount; ++v)
    offsets[v + 1] = offsets[v]! + counts[v]!;
  const incidentTris: Int32Array = new Int32Array(offsets[vertexCount]!);
  const cursor: Int32Array = offsets.slice(0, vertexCount);
  for (let t: number = 0; t < triCount; ++t) {
    const base: number = t * 3;
    for (let k: number = 0; k < 3; ++k) {
      const v: number = indices[base + k]!;
      incidentTris[cursor[v]!++] = t;
    }
  }
  const bentStamp: Uint32Array = new Uint32Array(vertexCount);
  const triStamp: Uint32Array = new Uint32Array(triCount);
  let stamp: number = 0;

  let positionFullPending: boolean = true;
  let normalFullPending: boolean = true;
  let normalHooked: boolean = false;
  position.onUpload((): void => {
    position.clearUpdateRanges();
    positionFullPending = false;
  });
  function hookNormal(normal: THREE.BufferAttribute): void {
    if (normalHooked) return;
    normalHooked = true;
    normal.setUsage(THREE.DynamicDrawUsage);
    normal.onUpload((): void => {
      normal.clearUpdateRanges();
      normalFullPending = false;
    });
  }
  const existingNormal = geometry.getAttribute("normal");
  if (existingNormal instanceof THREE.BufferAttribute) hookNormal(existingNormal);

  const posArray: Float32Array = position.array as Float32Array;
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();

  return {
    commit: (changed: readonly number[], initial: boolean): void => {
      const full: boolean =
        initial ||
        changed.length >= vertexCount ||
        !(geometry.getAttribute("normal") instanceof THREE.BufferAttribute);
      if (full) {
        position.clearUpdateRanges();
        positionFullPending = true;
        position.needsUpdate = true;
        geometry.computeVertexNormals();
        const normal = geometry.getAttribute("normal") as THREE.BufferAttribute;
        hookNormal(normal);
        normal.clearUpdateRanges();
        normalFullPending = true;
        normal.needsUpdate = true;
        geometry.boundingBox = null;
        geometry.computeBoundingSphere();
        return;
      }

      const normal = geometry.getAttribute("normal") as THREE.BufferAttribute;
      hookNormal(normal);
      const normArray: Float32Array = normal.array as Float32Array;
      ++stamp;
      const bent: number[] = [];
      for (let i: number = 0; i < changed.length; ++i) {
        const v: number = changed[i]!;
        const start: number = offsets[v]!;
        const end: number = offsets[v + 1]!;
        for (let e: number = start; e < end; ++e) {
          const t: number = incidentTris[e]!;
          const base: number = t * 3;
          for (let k: number = 0; k < 3; ++k) {
            const corner: number = indices[base + k]!;
            if (bentStamp[corner] !== stamp) {
              bentStamp[corner] = stamp;
              bent.push(corner);
              const out: number = corner * 3;
              normArray[out] = 0;
              normArray[out + 1] = 0;
              normArray[out + 2] = 0;
            }
          }
        }
      }
      for (let i: number = 0; i < bent.length; ++i) {
        const v: number = bent[i]!;
        const start: number = offsets[v]!;
        const end: number = offsets[v + 1]!;
        for (let e: number = start; e < end; ++e) {
          const t: number = incidentTris[e]!;
          if (triStamp[t] === stamp) continue;
          triStamp[t] = stamp;
          const base: number = t * 3;
          const ia: number = indices[base]!;
          const ib: number = indices[base + 1]!;
          const ic: number = indices[base + 2]!;
          a.fromArray(posArray, ia * 3);
          b.fromArray(posArray, ib * 3);
          c.fromArray(posArray, ic * 3);
          c.sub(b).cross(a.sub(b));
          if (bentStamp[ia] === stamp) {
            const o: number = ia * 3;
            normArray[o] = normArray[o]! + c.x;
            normArray[o + 1] = normArray[o + 1]! + c.y;
            normArray[o + 2] = normArray[o + 2]! + c.z;
          }
          if (bentStamp[ib] === stamp) {
            const o: number = ib * 3;
            normArray[o] = normArray[o]! + c.x;
            normArray[o + 1] = normArray[o + 1]! + c.y;
            normArray[o + 2] = normArray[o + 2]! + c.z;
          }
          if (bentStamp[ic] === stamp) {
            const o: number = ic * 3;
            normArray[o] = normArray[o]! + c.x;
            normArray[o + 1] = normArray[o + 1]! + c.y;
            normArray[o + 2] = normArray[o + 2]! + c.z;
          }
        }
      }
      for (let i: number = 0; i < bent.length; ++i) {
        const o: number = bent[i]! * 3;
        const nx: number = normArray[o]!;
        const ny: number = normArray[o + 1]!;
        const nz: number = normArray[o + 2]!;
        const len: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
        if (len > 0) {
          normArray[o] = nx / len;
          normArray[o + 1] = ny / len;
          normArray[o + 2] = nz / len;
        }
      }
      if (!positionFullPending) addMergedVertexRanges(position, changed);
      position.needsUpdate = true;
      if (!normalFullPending) {
        bent.sort((x: number, y: number): number => x - y);
        addMergedVertexRanges(normal, bent);
      }
      normal.needsUpdate = true;
      geometry.boundingBox = null;
      geometry.computeBoundingSphere();
    },
  };
}

function addMergedVertexRanges(
  attribute: THREE.BufferAttribute,
  sortedVertices: readonly number[],
): void {
  let runStart: number = -1;
  let runEnd: number = -1;
  for (let i: number = 0; i < sortedVertices.length; ++i) {
    const v: number = sortedVertices[i]!;
    if (runStart === -1) {
      runStart = v;
      runEnd = v;
    } else if (v === runEnd + 1) {
      runEnd = v;
    } else {
      attribute.addUpdateRange(runStart * 3, (runEnd - runStart + 1) * 3);
      runStart = v;
      runEnd = v;
    }
  }
  if (runStart !== -1)
    attribute.addUpdateRange(runStart * 3, (runEnd - runStart + 1) * 3);
}
