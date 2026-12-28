import type {
  IAutoMovieFluidDrop,
  IAutoMovieFluidDrops,
} from "@automovie/interface";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { IAutoMovieRenderFluidDropsObject } from "../../scene/geometry/IAutoMovieRenderFluidDropsObject";
import { createUnstatedMaterial } from "../material-textures/createUnstatedMaterial";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import type { IBuildFluidDropsObjectProps } from "./IBuildFluidDropsObjectProps";

let dropTemplate: THREE.BufferGeometry | undefined;

function readDropTemplate(): THREE.BufferGeometry {
  if (dropTemplate === undefined) {
    // Three gives each triangle three corners of its own; the triangles share them here.
    const raw: THREE.IcosahedronGeometry = new THREE.IcosahedronGeometry(0.5, 2);
    dropTemplate = mergeVertices(raw);
    raw.dispose();
  }
  return dropTemplate;
}

/**
 * Project one engine-derived sample of drops into instanced spheres.
 *
 * Each particle is one instance of a sphere at its position, with its declared
 * size as the diameter. The drops are therefore ordinary geometry: every guide
 * pass, shadow and mask treats them as it treats any instanced mesh.
 *
 * The instanced attribute `aAge` holds each particle's age ratio for a supplied
 * shader; the default material does not read it.
 *
 * Each update writes the instance values in place with analytical bounding
 * spheres and partial GPU upload ranges when below capacity. Storage grows by
 * doubling when a sample holds more particles than any before it.
 */
export function buildFluidDrops(
  props: IBuildFluidDropsObjectProps,
): IAutoMovieRenderFluidDropsObject {
  const geometry: THREE.BufferGeometry = readDropTemplate().clone();
  const owned: boolean = props.material === undefined;
  const material: THREE.Material =
    props.material ?? createUnstatedMaterial("The drops of a liquid");
  const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(
    geometry,
    material,
    props.sample.particles.length,
  );
  mesh.name = "fluid-drops";
  let ages: THREE.InstancedBufferAttribute = new THREE.InstancedBufferAttribute(
    new Float32Array(props.sample.particles.length),
    1,
  );
  geometry.setAttribute("aAge", ages);
  let fullUploadPending: boolean = true;
  function upload(sample: IAutoMovieFluidDrops): void {
    const particles: readonly IAutoMovieFluidDrop[] = sample.particles;
    const count: number = particles.length;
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
      fullUploadPending = true;
    }
    const matrices: Float32Array = mesh.instanceMatrix.array as Float32Array;
    const ageArray: Float32Array = ages.array as Float32Array;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let index: number = 0; index < count; ++index) {
      const particle: IAutoMovieFluidDrop = particles[index]!;
      const s: number = particle.size;
      const r: number = s * 0.5;
      const px: number = particle.position.x;
      const py: number = particle.position.y;
      const pz: number = particle.position.z;
      const base: number = index * 16;
      matrices[base] = s;
      matrices[base + 5] = s;
      matrices[base + 10] = s;
      matrices[base + 12] = px;
      matrices[base + 13] = py;
      matrices[base + 14] = pz;
      matrices[base + 15] = 1;
      ageArray[index] = particle.ageRatio;
      if (px - r < minX) minX = px - r;
      if (py - r < minY) minY = py - r;
      if (pz - r < minZ) minZ = pz - r;
      if (px + r > maxX) maxX = px + r;
      if (py + r > maxY) maxY = py + r;
      if (pz + r > maxZ) maxZ = pz + r;
    }
    mesh.count = count;
    if (count > 0) {
      const capacity: number = mesh.instanceMatrix.count;
      if (!fullUploadPending && count < capacity) {
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, count * 16);
        ages.clearUpdateRanges();
        ages.addUpdateRange(0, count);
      } else {
        mesh.instanceMatrix.clearUpdateRanges();
        ages.clearUpdateRanges();
        fullUploadPending = false;
      }
      ages.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
      const cx: number = (minX + maxX) * 0.5;
      const cy: number = (minY + maxY) * 0.5;
      const cz: number = (minZ + maxZ) * 0.5;
      let maxRadius: number = 0;
      for (let index: number = 0; index < count; ++index) {
        const particle: IAutoMovieFluidDrop = particles[index]!;
        const dx: number = particle.position.x - cx;
        const dy: number = particle.position.y - cy;
        const dz: number = particle.position.z - cz;
        const reach: number =
          Math.sqrt(dx * dx + dy * dy + dz * dz) + particle.size * 0.5;
        if (reach > maxRadius) maxRadius = reach;
      }
      mesh.boundingBox ??= new THREE.Box3();
      mesh.boundingBox.min.set(minX, minY, minZ);
      mesh.boundingBox.max.set(maxX, maxY, maxZ);
      mesh.boundingSphere ??= new THREE.Sphere();
      mesh.boundingSphere.center.set(cx, cy, cz);
      mesh.boundingSphere.radius = maxRadius;
    } else {
      mesh.boundingBox = null;
      mesh.boundingSphere = new THREE.Sphere();
      mesh.boundingSphere.makeEmpty();
    }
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
