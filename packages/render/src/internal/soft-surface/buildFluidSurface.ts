import type { IAutoMovieFluidSurface, IAutoMovieFluidSurfaceBounds } from "@automovie/interface";
import * as THREE from "three";
import { AutoMovieRenderSceneResource } from "../../scene/AutoMovieRenderSceneResource";
import type { IAutoMovieRenderFluidSurfaceObject } from "../../scene/IAutoMovieRenderFluidSurfaceObject";
import { prepareFluidSurfaceAttribute } from "./prepareFluidSurfaceAttribute";
import { prepareFluidSurfaceIndex } from "./prepareFluidSurfaceIndex";
import type { IBuildFluidSurfaceObjectProps } from "./IBuildFluidSurfaceObjectProps";

/**
 * Project one engine-derived free surface into a `three.js` mesh.
 *
 * Positions, normals, UVs, the per-vertex flow vector and triangle indices
 * come from the Engine surface. Each update copies their values into
 * compatible owned buffers when available. A supplied shader can read
 * `aFlow` and `flowing`.
 *
 * Structural passes swap this ordinary mesh's material. Its bounding sphere
 * uses the supplied wet bounds; copied Float32 positions do not establish
 * pixel equality with the numerical depth field.
 */
export function buildFluidSurface(
  props: IBuildFluidSurfaceObjectProps,
): IAutoMovieRenderFluidSurfaceObject {
  const geometry: THREE.BufferGeometry<
    THREE.NormalBufferAttributes,
    THREE.BufferGeometryEventMap
  > = new THREE.BufferGeometry();
  const owned: boolean = props.material === undefined;
  const material: THREE.Material<THREE.MaterialEventMap> =
    props.material ??
    new THREE.MeshStandardMaterial({
      color: 0x2f6f8f,
      roughness: 0.1,
      metalness: 0,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });
  const mesh: THREE.Mesh<
    THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    >,
    THREE.Material<THREE.MaterialEventMap>,
    THREE.Object3DEventMap
  > = new THREE.Mesh(geometry, material);
  const domain: string = props.surface.domain;
  mesh.name = `water:${domain}`;
  const uploadPosition: (values: number[] | null) => void =
    prepareFluidSurfaceAttribute(geometry, "position", 3);
  const uploadNormal: (values: number[] | null) => void =
    prepareFluidSurfaceAttribute(geometry, "normal", 3);
  const uploadUv: (values: number[] | null) => void =
    prepareFluidSurfaceAttribute(geometry, "uv", 2);
  const uploadFlow: (values: number[] | null) => void =
    prepareFluidSurfaceAttribute(geometry, "aFlow", 2);
  const uploadIndex: (values: number[] | null) => void =
    prepareFluidSurfaceIndex(geometry);
  function upload(surface: IAutoMovieFluidSurface): void {
    if (surface.domain !== domain)
      throw new Error(
        `water surface object of "${domain}" cannot upload a surface of "${surface.domain}"`,
      );
    uploadPosition(surface.mesh.positions);
    uploadNormal(surface.mesh.normals);
    uploadUv(surface.mesh.uvs);
    uploadFlow(surface.flow);
    uploadIndex(surface.mesh.indices);
    // Supplied wet bounds exclude dry lattice vertices from the culling sphere.
    const bounds: IAutoMovieFluidSurfaceBounds | null = surface.bounds;
    if (bounds === null) {
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
      mesh.visible = false;
    } else {
      const min: THREE.Vector3 = new THREE.Vector3(
        bounds.min.x,
        bounds.min.y,
        bounds.min.z,
      );
      const max: THREE.Vector3 = new THREE.Vector3(
        bounds.max.x,
        bounds.max.y,
        bounds.max.z,
      );
      geometry.boundingSphere = new THREE.Sphere(
        min.clone().add(max).multiplyScalar(0.5),
        min.distanceTo(max) / 2,
      );
      mesh.visible = true;
    }
    mesh.userData.domain = surface.domain;
    mesh.userData.step = surface.step;
  }
  upload(props.surface);
  mesh.userData.flowing = props.mode === "flowing";
  return {
    object: mesh,
    update: upload,
    dispose: (): void => {
      AutoMovieRenderSceneResource.reportRetirement([
        (): void => {
          geometry.dispose();
        },
        (): void => {
          if (owned) material.dispose();
        },
      ]);
    },
  };
}
