import type {
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidSpraySample,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFluidSprayObject } from "../../scene/geometry/IAutoMovieRenderFluidSprayObject";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import type { IBuildFluidSprayObjectProps } from "./IBuildFluidSprayObjectProps";

/**
 * Project one engine-derived spray sample into drops.
 *
 * Each particle is one instance of a sphere at its position, with its declared
 * size as the diameter. The drops are therefore ordinary geometry: every guide
 * pass, shadow and mask treats them as it treats any instanced mesh.
 *
 * The instanced attribute `aAge` holds each particle's age ratio for a supplied
 * shader; the default material does not read it.
 *
 * Each update writes the instance values in place. Storage grows by doubling
 * when a sample holds more particles than any before it.
 */
export function buildFluidSpray(
  props: IBuildFluidSprayObjectProps,
): IAutoMovieRenderFluidSprayObject {
  const geometry: THREE.IcosahedronGeometry = new THREE.IcosahedronGeometry(
    0.5,
    2,
  );
  const owned: boolean = props.material === undefined;
  const material: THREE.Material =
    props.material ??
    new THREE.MeshStandardMaterial({
      color: 0xdff2ff,
      roughness: 0.1,
      metalness: 0,
      transparent: true,
      opacity: 0.7,
    });
  const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(
    geometry,
    material,
    props.sample.particles.length,
  );
  mesh.name = "water-spray";
  let ages: THREE.InstancedBufferAttribute = new THREE.InstancedBufferAttribute(
    new Float32Array(props.sample.particles.length),
    1,
  );
  geometry.setAttribute("aAge", ages);
  const placement: THREE.Matrix4 = new THREE.Matrix4();
  function upload(sample: IAutoMovieFluidSpraySample): void {
    const count: number = sample.particles.length;
    if (count > mesh.instanceMatrix.count) {
      // The renderer frees the buffers bound at disposal and binds new ones at
      // the next draw.
      const capacity: number = Math.max(count, mesh.instanceMatrix.count * 2);
      mesh.dispose();
      geometry.dispose();
      mesh.instanceMatrix = new THREE.InstancedBufferAttribute(
        new Float32Array(capacity * 16),
        16,
      );
      ages = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1);
      geometry.setAttribute("aAge", ages);
    }
    sample.particles.forEach(
      (particle: IAutoMovieFluidSprayParticle, index: number): void => {
        placement
          .makeScale(particle.size, particle.size, particle.size)
          .setPosition(
            particle.position.x,
            particle.position.y,
            particle.position.z,
          );
        mesh.setMatrixAt(index, placement);
        ages.setX(index, particle.ageRatio);
      },
    );
    ages.needsUpdate = true;
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingBox = null;
    mesh.computeBoundingSphere();
    mesh.userData.step = sample.step;
    mesh.visible = count > 0;
  }

  upload(props.sample);
  return {
    object: mesh,
    update: upload,
    dispose: (): void => {
      reportSceneRetirement([
        (): void => {
          mesh.dispose();
        },
        (): void => {
          geometry.dispose();
        },
        (): void => {
          if (owned) material.dispose();
        },
      ]);
    },
    count: (): number => mesh.count,
  };
}
