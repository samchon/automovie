import type { IAutoMovieFluidSpraySample, IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";
import { AutoMovieRenderSceneResource } from "../../scene/AutoMovieRenderSceneResource";
import type { IAutoMovieRenderFluidSprayObject } from "../../scene/IAutoMovieRenderFluidSprayObject";
import { prepareFluidSurfaceAttribute } from "./prepareFluidSurfaceAttribute";
import type { IBuildFluidSprayObjectProps } from "./IBuildFluidSprayObjectProps";

/**
 * Project one engine-derived spray sample into a point cloud.
 *
 * Each update writes positions, sizes and age ratios directly into owned
 * Float32 buffers and reuses compatible storage. For packed positions, the
 * upload also finds the box centre for the point cloud's culling sphere.
 * The point cloud borrows a supplied material and owns its default material.
 */
export function buildFluidSpray(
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
