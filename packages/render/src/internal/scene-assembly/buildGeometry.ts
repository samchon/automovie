import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieGeometry,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieTessellation,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderGeometryPhysicalVertices } from "../../scene/AutoMovieRenderGeometryPhysicalVertices";
import { AutoMovieRenderSceneResource } from "../../scene/AutoMovieRenderSceneResource";
import { readCollisionTopology } from "../collision-inspection/readCollisionTopology";

/*
 * Build a `three.js` geometry from a automovie geometry node: tessellating a
 * parametric primitive or bicubic atlas through its engine owner, or uploading
 * raw mesh arrays. Finite partial atlas output remains drawable with its
 * processing diagnostics. Morph targets become relative `morphAttributes` named
 * after their targets, which a mesh constructed on the geometry lists in
 * `morphTargetDictionary`. Its buffer object is owned before tessellation or
 * attribute initialization; an initialization refusal independently reports
 * disposal and its original cause rather than leaving an unreturned allocation
 * with no owner.
 */
export function buildGeometry(
  geometry: IAutoMovieGeometry,
): THREE.BufferGeometry {
  return AutoMovieRenderSceneResource.constructOwnedResources(
    (
      own: <Resource extends { dispose(): void }>(
        resource: Resource,
      ) => Resource,
    ): THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    > => {
      const geo: THREE.BufferGeometry<
        THREE.NormalBufferAttributes,
        THREE.BufferGeometryEventMap
      > = own(new THREE.BufferGeometry());
      if (geometry.type === "primitive") {
        const t: IAutoMovieTessellation = AutoMovieEngineGeometry.tessellate(
          geometry.shape,
        );
        geo.setAttribute(
          "position",
          new THREE.Float32BufferAttribute(t.positions, 3),
        );
        geo.setAttribute(
          "normal",
          new THREE.Float32BufferAttribute(t.normals, 3),
        );
        geo.setIndex(t.indices);
        readCollisionTopology.bindGeometry(geo);
        return geo;
      }
      let mesh: IAutoMovieMesh;
      if (geometry.type === "bicubic-atlas") {
        const realized: ReturnType<
          typeof AutoMovieEngineGeometry.realizeBicubicAtlas64
        > = AutoMovieEngineGeometry.realizeBicubicAtlas64(geometry);
        mesh = realized.mesh;
        geo.userData.automovieAtlasRealization = {
          complete: realized.complete,
          diagnostics: realized.diagnostics,
        };
      } else mesh = geometry.mesh;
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
      if (mesh.skin !== null) {
        geo.setAttribute(
          "skinIndex",
          new THREE.Uint16BufferAttribute(mesh.skin.boneIndices, 4),
        );
        geo.setAttribute(
          "skinWeight",
          new THREE.Float32BufferAttribute(mesh.skin.weights, 4),
        );
      }
      if (mesh.targets !== undefined && mesh.targets.length !== 0) {
        // Relative deltas, glTF's model; Three adds them before skinning. Three
        // needs a normal delta per position delta once any target has normals,
        // so a target without them contributes zeros.
        const targets: IAutoMovieMeshMorphTarget[] = mesh.targets;
        geo.morphTargetsRelative = true;
        geo.morphAttributes.position = targets.map(
          (target: IAutoMovieMeshMorphTarget): THREE.Float32BufferAttribute => {
            const attribute: THREE.Float32BufferAttribute =
              new THREE.Float32BufferAttribute(target.positions, 3);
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
            ): THREE.Float32BufferAttribute => {
              const attribute: THREE.Float32BufferAttribute =
                target.normals === null
                  ? new THREE.Float32BufferAttribute(target.positions.length, 3)
                  : new THREE.Float32BufferAttribute(target.normals, 3);
              attribute.name = target.name;
              return attribute;
            },
          );
      }
      if (mesh.normals === null) geo.computeVertexNormals();
      AutoMovieRenderGeometryPhysicalVertices.writeOwned(
        geo,
        mesh.physicalVertices,
      );
      AutoMovieRenderGeometryPhysicalVertices.read(geo);
      readCollisionTopology.bindGeometry(geo);
      return geo;
    },
  );
}
