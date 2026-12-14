import { AutoMovieCoreGeometry } from "@automovie/core";
import type {
  IAutoMovieGeometry,
  IAutoMovieGeometryError,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import { bindCollisionGeometry } from "../collision-inspection/bindCollisionGeometry";
import type { IMorphRegion } from "./IMorphRegion";
import type { IOwnedResource } from "./IOwnedResource";
import { constructOwnedSceneResources } from "./constructOwnedSceneResources";
import { readGeometryPhysicalVertices } from "./readGeometryPhysicalVertices";
import { writeOwnedGeometryPhysicalVertices } from "./writeOwnedGeometryPhysicalVertices";
import { writeTessellationGeometry } from "./writeTessellationGeometry";

/**
 * Build a `three.js` geometry from a automovie geometry node: tessellating a
 * parametric primitive or bicubic atlas through its engine owner, or uploading
 * raw mesh arrays. Finite partial atlas output remains drawable with its
 * processing diagnostics. A skin's or part skin's influences become the
 * `skinIndex` and `skinWeight` attributes (and `skinIndex1`/`skinWeight1` for
 * eight-slot skins). Morph targets become relative `morphAttributes` named
 * after their targets, a sparse target scattered to one delta per vertex,
 * which a mesh constructed on the geometry lists in `morphTargetDictionary`. Its buffer object is owned before tessellation or
 * attribute initialization; an initialization refusal independently reports
 * disposal and its original cause rather than leaving an unreturned allocation
 * with no owner.
 */
export function buildGeometry(
  geometry: IAutoMovieGeometry,
): IAutoMovieResult<THREE.BufferGeometry, IAutoMovieGeometryError, THREE.BufferGeometry | null> {
  const atlas: ReturnType<typeof AutoMovieCoreGeometry.realizeBicubicAtlas64> | undefined =
    geometry.type === "bicubic-atlas"
      ? AutoMovieCoreGeometry.realizeBicubicAtlas64(geometry)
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
          AutoMovieCoreGeometry.tessellate(geometry.shape),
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
      geo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(mesh.positions, 3),
      );
      if (mesh.normals !== null)
        geo.setAttribute(
          "normal",
          new THREE.Float32BufferAttribute(mesh.normals, 3),
        );
      // One UV set, deliberately. `three.js` reads a map's `channel` to pick
      // between `uv`, `uv1`, `uv2` and `uv3`, and the artifact admits `texCoord` 0
      // alone (`validateModel`), so a mirrored `uv1` would be a second copy of the
      // same buffer that no material could ever address.
      if (mesh.uvs !== null)
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(mesh.uvs, 2));
      if (mesh.colors !== undefined)
        geo.setAttribute(
          "color",
          new THREE.Float32BufferAttribute(mesh.colors, 3),
        );
      if (mesh.reliefWeights !== undefined)
        geo.setAttribute(
          "reliefWeight",
          new THREE.Float32BufferAttribute(mesh.reliefWeights, 1),
        );
      if (mesh.indices !== null) geo.setIndex(mesh.indices);
      // A mesh binds through one skin or the other, never both.
      const influences:
        | (Pick<IAutoMovieMeshSkin, "boneIndices" | "weights"> & {
            influences?: IAutoMovieMeshSkin["influences"];
          })
        | null = mesh.skin ?? mesh.partSkin ?? null;
      if (influences !== null) {
        const stride: number = influences.influences ?? 4;
        if (stride === 8) {
          const vertices: number = mesh.positions.length / 3;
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
          geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(idx0, 4));
          geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(w0, 4));
          geo.setAttribute("skinIndex1", new THREE.Uint16BufferAttribute(idx1, 4));
          geo.setAttribute("skinWeight1", new THREE.Float32BufferAttribute(w1, 4));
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
        // Relative deltas, glTF's model; Three adds them before skinning. Three
        // needs a normal delta per position delta once any target has normals,
        // so a target without them contributes zeros. Three reads one delta
        // per vertex, so a sparse target is scattered into a dense buffer.
        const targets: IAutoMovieMeshMorphTarget[] = mesh.targets;
        const length: number = mesh.positions.length;
        geo.morphTargetsRelative = true;
        if (mesh.sourceTargets !== undefined)
          geo.userData.automovieSourceTargets = mesh.sourceTargets;
        geo.morphAttributes.position = targets.map(
          (target: IAutoMovieMeshMorphTarget): THREE.BufferAttribute => {
            const attribute: THREE.BufferAttribute = morphAttribute(
              target,
              target.positions,
              length,
            );
            attribute.name = target.name;
            return attribute;
          },
        );
        if (
          targets.some(
            (target: IAutoMovieMeshMorphTarget): boolean =>
              target.normals !== null,
          )
        )
          geo.morphAttributes.normal = targets.map(
            (
              target: IAutoMovieMeshMorphTarget,
            ): THREE.BufferAttribute => {
              const attribute: THREE.BufferAttribute =
                target.normals === null
                  ? new THREE.Float32BufferAttribute(length, 3)
                  : morphAttribute(target, target.normals, length);
              attribute.name = target.name;
              return attribute;
            },
          );
      }
      if (mesh.normals === null) geo.computeVertexNormals();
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

/** Write the target directly into its upload buffer, one triple per vertex. */
function morphAttribute(
  target: IAutoMovieMeshMorphTarget,
  deltas: number[] | Float32Array,
  length: number,
): THREE.BufferAttribute {
  const vertices: readonly number[] | Uint32Array | null = target.indices ?? null;
  // A dense typed target uploads in place; anything else converts once.
  if (vertices === null)
    return deltas instanceof Float32Array
      ? new THREE.BufferAttribute(deltas, 3)
      : new THREE.Float32BufferAttribute(deltas, 3);
  const attribute: THREE.Float32BufferAttribute =
    new THREE.Float32BufferAttribute(length, 3);
  vertices.forEach((v: number, k: number): void => {
    attribute.setXYZ(v, deltas[3 * k]!, deltas[3 * k + 1]!, deltas[3 * k + 2]!);
  });
  return attribute;
}
