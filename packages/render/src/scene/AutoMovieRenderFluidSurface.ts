import type {
  AutoMovieWaterFeatureMode,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidSurface,
  IAutoMovieFluidSurfaceBounds,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderSceneResource } from "./AutoMovieRenderSceneResource";
import type { IAutoMovieRenderFluidSprayObject } from "./IAutoMovieRenderFluidSprayObject";
import type { IAutoMovieRenderFluidSurfaceObject } from "./IAutoMovieRenderFluidSurfaceObject";

/** Public operations for Auto Movie Render Fluid Surface. */
export namespace AutoMovieRenderFluidSurface {
  /**
   * Project one engine-derived spray sample into a point cloud. The Engine
   * supplies the bounded particle population. A default material is owned when
   * the caller does not provide one.
   */
  export function buildSprayObject(
    props: IBuildFluidSprayObjectProps,
  ): IAutoMovieRenderFluidSprayObject {
    const geometry: THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    > = new THREE.BufferGeometry();
    const owned: boolean = props.material === undefined;
    const material: THREE.PointsMaterial =
      props.material ??
      new THREE.PointsMaterial({
        color: 0xdff2ff,
        transparent: true,
        opacity: 0.7,
        sizeAttenuation: true,
        size: 0.05,
      });
    const points: THREE.Points<
      THREE.BufferGeometry<
        THREE.NormalBufferAttributes,
        THREE.BufferGeometryEventMap
      >,
      THREE.PointsMaterial,
      THREE.Object3DEventMap
    > = new THREE.Points(geometry, material);
    points.name = "water-spray";
    let count: number = 0;
    function upload(sample: IAutoMovieFluidSpraySample): void {
      const positions: number[] = [];
      const sizes: number[] = [];
      const ages: number[] = [];
      for (const particle of sample.particles) {
        positions.push(
          particle.position.x,
          particle.position.y,
          particle.position.z,
        );
        sizes.push(particle.size);
        ages.push(particle.ageRatio);
      }
      count = sample.particles.length;
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3),
      );
      geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
      geometry.setAttribute("aAge", new THREE.Float32BufferAttribute(ages, 1));
      geometry.computeBoundingSphere();
      points.userData.step = sample.step;
      points.visible = count > 0;
    }
    upload(props.sample);
    return {
      object: points,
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
      count: (): number => count,
    };
  }

  /**
   * Project one engine-derived free surface into a `three.js` mesh.
   *
   * Positions, normals, UVs and the per-vertex flow vector come from the Engine
   * surface. `aFlow` and `flowing` preserve numerical intent for a supplied
   * shader; the default MeshStandardMaterial does not consume either to scroll
   * ripples.
   *
   * Structural passes swap this ordinary mesh's material. Its bounding sphere
   * uses the supplied wet bounds; copied Float32 positions do not establish
   * pixel equality with the numerical depth field.
   */
  export function buildFluidSurfaceObject(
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
    function upload(surface: IAutoMovieFluidSurface): void {
      if (surface.domain !== domain)
        throw new Error(
          `water surface object of "${domain}" cannot upload a surface of "${surface.domain}"`,
        );
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(surface.mesh.positions, 3),
      );
      geometry.setAttribute(
        "normal",
        new THREE.Float32BufferAttribute(surface.mesh.normals ?? [], 3),
      );
      geometry.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute(surface.mesh.uvs ?? [], 2),
      );
      geometry.setAttribute(
        "aFlow",
        new THREE.Float32BufferAttribute(surface.flow, 2),
      );
      geometry.setIndex(surface.mesh.indices ?? []);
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

  /** Inputs for projecting one spray sample into a point cloud. */
  export interface IBuildSprayProps {
    /** The engine-derived spray sample with its bounded particles. */
    sample: IAutoMovieFluidSpraySample;
    /** Point material; a default the object owns is created when absent. */
    material?: THREE.PointsMaterial;
  }

  /** Inputs for projecting one free surface into a mesh. */
  export interface IBuildSurfaceProps {
    /** The engine-derived free surface the mesh copies. */
    surface: IAutoMovieFluidSurface;
    /** Water material; a translucent default is created when absent. */
    material?: THREE.Material;
    /**
     * Feature mode recorded as flowing metadata; a supplied shader may consume
     * it.
     */
    mode?: AutoMovieWaterFeatureMode;
  }
}

interface IBuildFluidSprayObjectProps {
  sample: IAutoMovieFluidSpraySample;
  /*
   * Borrowed spray material; a normal-blending default is owned when absent.
   */
  material?: THREE.PointsMaterial;
}

interface IBuildFluidSurfaceObjectProps {
  surface: IAutoMovieFluidSurface;
  /*
   * Water material; a translucent default is created when absent.
   */
  material?: THREE.Material;
  /*
   * Feature mode recorded as flowing metadata; a supplied shader may consume
   * it.
   */
  mode?: AutoMovieWaterFeatureMode;
}
