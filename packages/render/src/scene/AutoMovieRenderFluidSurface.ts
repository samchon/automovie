import type {
  AutoMovieWaterFeatureMode,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidSurface,
  IAutoMovieFluidSurfaceBounds,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderSceneResource } from "./AutoMovieRenderSceneResource";
import type { IAutoMovieRenderFluidSprayObject } from "./IAutoMovieRenderFluidSprayObject";
import type { IAutoMovieRenderFluidSurfaceObject } from "./IAutoMovieRenderFluidSurfaceObject";
import { prepareFluidSurfaceAttribute } from "../internal/soft-surface/prepareFluidSurfaceAttribute";
import { prepareFluidSurfaceIndex } from "../internal/soft-surface/prepareFluidSurfaceIndex";

/** Public operations for Auto Movie Render Fluid Surface. */
export namespace AutoMovieRenderFluidSurface {
  /**
   * Project one engine-derived spray sample into a point cloud.
   *
   * Each update writes positions, sizes and age ratios directly into owned
   * Float32 buffers and reuses compatible storage. For packed positions, the
   * upload also finds the box centre for the point cloud's culling sphere.
   * The point cloud borrows a supplied material and owns its default material.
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
    const reservePosition: (length: number) => THREE.TypedArray =
      prepareFluidSurfaceAttribute(geometry, "position", 3);
    const reserveSize: (length: number) => THREE.TypedArray =
      prepareFluidSurfaceAttribute(geometry, "aSize", 1);
    const reserveAge: (length: number) => THREE.TypedArray =
      prepareFluidSurfaceAttribute(geometry, "aAge", 1);
    const bounds: THREE.Box3 = new THREE.Box3();
    const vertex: THREE.Vector3 = new THREE.Vector3();
    let count: number = 0;
    function upload(sample: IAutoMovieFluidSpraySample): void {
      const particleCount: number = sample.particles.length;
      const positions: THREE.TypedArray = reservePosition(particleCount * 3);
      const sizes: THREE.TypedArray = reserveSize(particleCount);
      const ages: THREE.TypedArray = reserveAge(particleCount);
      const packed: boolean =
        geometry.getIndex() === null &&
        geometry.morphAttributes.position === undefined &&
        geometry.getAttribute("position").count === particleCount;
      if (packed) bounds.makeEmpty();
      let index: number = 0;
      for (const particle of sample.particles) {
        const position: IAutoMovieVector3 = particle.position;
        const offset: number = index * 3;
        const x: number = Math.fround(position.x);
        const y: number = Math.fround(position.y);
        const z: number = Math.fround(position.z);
        positions[offset] = x;
        positions[offset + 1] = y;
        positions[offset + 2] = z;
        if (packed) bounds.expandByPoint(vertex.set(x, y, z));
        sizes[index] = particle.size;
        ages[index] = particle.ageRatio;
        ++index;
      }
      count = particleCount;
      if (!packed || !updatePackedSphere(positions))
        geometry.computeBoundingSphere();
      points.userData.step = sample.step;
      points.visible = count > 0;
    }

    /** Complete Three.js's culling sphere from the box formed during upload. */
    function updatePackedSphere(positions: THREE.TypedArray): boolean {
      geometry.boundingSphere ??= new THREE.Sphere();
      const sphere: THREE.Sphere = geometry.boundingSphere;
      const center: THREE.Vector3 = bounds.getCenter(sphere.center);
      // Finite Float32 extrema cannot overflow this sum. Use Three's native
      // diagnostic and result when an uploaded coordinate is out of range.
      if (!Number.isFinite(center.x + center.y + center.z)) return false;
      // Three.js BufferGeometry.computeBoundingSphere (MIT, three.js authors)
      // uses the distance to the farthest point from the box centre.
      let maxRadiusSquared: number = 0;
      for (let offset: number = 0; offset < positions.length; offset += 3)
        maxRadiusSquared = Math.max(
          maxRadiusSquared,
          center.distanceToSquared(vertex.fromArray(positions, offset)),
        );
      sphere.radius = Math.sqrt(maxRadiusSquared);
      return true;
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
   * Positions, normals, UVs, the per-vertex flow vector and triangle indices
   * come from the Engine surface. Each update copies their values into
   * compatible owned buffers when available. A supplied shader can read
   * `aFlow` and `flowing`.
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
