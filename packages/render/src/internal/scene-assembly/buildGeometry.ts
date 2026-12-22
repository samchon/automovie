import {
  AutoMovieGeometryBicubicAtlasOperations,
  AutoMovieGeometryPrimitiveMeshingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometry,
  IAutoMovieGeometryError,
  IAutoMovieMeshSkin,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import { bindCollisionGeometry } from "../collision-inspection/bindCollisionGeometry";
import type { IMorphRegion } from "./IMorphRegion";
import type { IOwnedResource } from "./IOwnedResource";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { buildSparseMorphLayout } from "./buildSparseMorphLayout";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";
import { readGeometryPhysicalVertices } from "./readGeometryPhysicalVertices";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";
import { writeOwnedGeometryPhysicalVertices } from "./writeOwnedGeometryPhysicalVertices";
import { writeTessellationGeometry } from "./writeTessellationGeometry";

/**
 * Build a `three.js` geometry from a automovie geometry node: tessellating a
 * parametric primitive or bicubic atlas through its engine owner, or uploading
 * raw mesh arrays. Finite partial atlas output remains drawable with its
 * processing diagnostics. A skin's or part skin's influences become the
 * `skinIndex` and `skinWeight` attributes (and `skinIndex1`/`skinWeight1` for
 * eight-slot skins). Morph targets pack into a per-geometry CSR sparse GPU
 * layout stored in `userData.automovieMorphLayout` (`RGBA32F` nonzero position
 * deltas and optional `RGBA16F` nonzero normal deltas) without allocating
 * Three's dense `morphAttributes` textures; the layout's textures dispose with
 * the geometry. Its buffer object is owned before tessellation or attribute
 * initialization; an initialization refusal independently reports disposal and
 * its original cause rather than leaving an unreturned allocation with no
 * owner.
 */
export function buildGeometry(
  geometry: IAutoMovieGeometry,
): IAutoMovieResult<THREE.BufferGeometry, IAutoMovieGeometryError, THREE.BufferGeometry | null> {
  const atlas: ReturnType<typeof AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64> | undefined =
    geometry.type === "bicubic-atlas"
      ? AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64(geometry)
      : undefined;
  if (atlas !== undefined && !atlas.success && atlas.value === null)
    return { ...atlas, value: null };
  const built: THREE.BufferGeometry = constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(resource: Resource) => Resource,
    ): THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    > => {
      const geo: THREE.BufferGeometry<
        THREE.NormalBufferAttributes,
        THREE.BufferGeometryEventMap
      > = own(new THREE.BufferGeometry());
      if (geometry.type === "primitive") {
        writeTessellationGeometry(
          geo,
          AutoMovieGeometryPrimitiveMeshingOperations.tessellate(geometry.shape),
        );
        bindCollisionGeometry(geo);
        return geo;
      }
      let mesh: IMorphRegion;
      if (geometry.type === "bicubic-atlas") {
        const realized: NonNullable<NonNullable<typeof atlas>["value"]> = atlas!.value!;
        mesh = realized.mesh;
        geo.userData.automovieAtlasRealization = {
          complete: realized.complete,
          diagnostics: realized.diagnostics,
        };
      } else mesh = geometry.mesh;
      if (mesh.sourceVertices !== undefined)
        geo.userData.automovieSourceVertices = mesh.sourceVertices;
      // Prefer private typed buffers attached by archive decode or morph-region
      // splitting so static attributes upload by reference without triggering
      // lazy number[] boxing or typed BufferAttribute subclass copies.
      const buffers: IPreparedMeshBuffers | undefined =
        readPreparedMeshBuffers(mesh);
      const positions: Float32Array | readonly number[] =
        buffers?.positions ?? mesh.positions;
      const normals: Float32Array | readonly number[] | null =
        buffers?.normals !== undefined ? buffers.normals : mesh.normals;
      const uvs: Float32Array | readonly number[] | null =
        buffers?.uvs !== undefined ? buffers.uvs : mesh.uvs;
      const colors: Float32Array | readonly number[] | undefined =
        buffers?.colors !== undefined ? buffers.colors : mesh.colors;
      const reliefWeights: Float32Array | readonly number[] | undefined =
        buffers?.reliefWeights !== undefined
          ? buffers.reliefWeights
          : mesh.reliefWeights;
      const indices: Uint16Array | Uint32Array | number[] | null =
        buffers?.indices !== undefined ? buffers.indices : mesh.indices;
      geo.setAttribute(
        "position",
        positions instanceof Float32Array
          ? new THREE.BufferAttribute(positions, 3)
          : new THREE.Float32BufferAttribute(positions, 3),
      );
      if (normals !== null)
        geo.setAttribute(
          "normal",
          normals instanceof Float32Array
            ? new THREE.BufferAttribute(normals, 3)
            : new THREE.Float32BufferAttribute(normals, 3),
        );
      // One UV set, deliberately. `three.js` reads a map's `channel` to pick
      // between `uv`, `uv1`, `uv2` and `uv3`, and the artifact admits `texCoord` 0
      // alone (`validateModel`), so a mirrored `uv1` would be a second copy of the
      // same buffer that no material could ever address.
      if (uvs !== null)
        geo.setAttribute(
          "uv",
          uvs instanceof Float32Array
            ? new THREE.BufferAttribute(uvs, 2)
            : new THREE.Float32BufferAttribute(uvs, 2),
        );
      if (colors !== undefined)
        geo.setAttribute(
          "color",
          colors instanceof Float32Array
            ? new THREE.BufferAttribute(colors, 3)
            : new THREE.Float32BufferAttribute(colors, 3),
        );
      if (reliefWeights !== undefined)
        geo.setAttribute(
          "reliefWeight",
          reliefWeights instanceof Float32Array
            ? new THREE.BufferAttribute(reliefWeights, 1)
            : new THREE.Float32BufferAttribute(reliefWeights, 1),
        );
      if (indices !== null)
        geo.setIndex(
          indices instanceof Uint16Array || indices instanceof Uint32Array
            ? new THREE.BufferAttribute(indices, 1)
            : indices,
        );
      // A mesh binds through one skin or the other, never both.
      const influences:
        | (Pick<IAutoMovieMeshSkin, "boneIndices" | "weights"> & {
            influences?: IAutoMovieMeshSkin["influences"];
          })
        | null = mesh.skin ?? mesh.partSkin ?? null;
      if (influences !== null) {
        const stride: number = influences.influences ?? 4;
        if (stride === 8) {
          const vertices: number = positions.length / 3;
          const idx0: Uint16Array = new Uint16Array(vertices * 4);
          const idx1: Uint16Array = new Uint16Array(vertices * 4);
          const w0: Float32Array = new Float32Array(vertices * 4);
          const w1: Float32Array = new Float32Array(vertices * 4);
          for (let v: number = 0; v < vertices; ++v) {
            const src: number = v * 8;
            const dst: number = v * 4;
            for (let k: number = 0; k < 4; ++k) {
              idx0[dst + k] = influences.boneIndices[src + k]!;
              w0[dst + k] = influences.weights[src + k]!;
              idx1[dst + k] = influences.boneIndices[src + 4 + k]!;
              w1[dst + k] = influences.weights[src + 4 + k]!;
            }
          }
          geo.setAttribute("skinIndex", new THREE.BufferAttribute(idx0, 4));
          geo.setAttribute("skinWeight", new THREE.BufferAttribute(w0, 4));
          geo.setAttribute("skinIndex1", new THREE.BufferAttribute(idx1, 4));
          geo.setAttribute("skinWeight1", new THREE.BufferAttribute(w1, 4));
        } else {
          // A typed binding uploads in place: the base attribute stores its
          // array by reference, exactly the dtype the shader contract reads,
          // where the typed subclasses would copy it element by element.
          geo.setAttribute(
            "skinIndex",
            influences.boneIndices instanceof Uint16Array
              ? new THREE.BufferAttribute(influences.boneIndices, 4)
              : new THREE.Uint16BufferAttribute(influences.boneIndices, 4),
          );
          geo.setAttribute(
            "skinWeight",
            influences.weights instanceof Float32Array
              ? new THREE.BufferAttribute(influences.weights, 4)
              : new THREE.Float32BufferAttribute(influences.weights, 4),
          );
        }
      }
      if (mesh.targets !== undefined && mesh.targets.length !== 0) {
        // Relative CSR sparse GPU morph layout (#5149): stores only nonzero
        // position deltas in RGBA32F and optional nonzero normal deltas in
        // RGBA16F, without populating Three's dense morphAttributes.
        const layout: ISparseMorphLayout = own(
          buildSparseMorphLayout(mesh.targets, positions.length / 3),
        );
        geo.userData.automovieMorphLayout = layout;
        geo.addEventListener("dispose", layout.dispose);
        if (mesh.sourceTargets !== undefined)
          geo.userData.automovieSourceTargets = mesh.sourceTargets;
      }
      if (normals === null) {
        const positionArray: Float32Array = geo.getAttribute("position")
          .array as Float32Array;
        const derived: Float32Array =
          AutoMovieGeometryPrimitiveMeshingOperations.deriveAreaWeightedNormals32(
            positionArray,
            indices,
          );
        geo.setAttribute("normal", new THREE.BufferAttribute(derived, 3));
      }
      writeOwnedGeometryPhysicalVertices(geo, mesh.physicalVertices);
      readGeometryPhysicalVertices(geo);
      bindCollisionGeometry(geo);
      return geo;
    },
  );
  return atlas === undefined
    ? { success: true, value: built }
    : { ...atlas, value: built };
}
