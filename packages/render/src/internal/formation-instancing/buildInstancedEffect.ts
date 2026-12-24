import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import { AutoMovieFilmParticleProfile, AutoMovieFilmRenderNode } from "@automovie/film";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectParticle,
  IAutoMovieEffectSample,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderEffectViewerObject } from "../../scene/viewer/IAutoMovieRenderEffectViewerObject";
import type { IAutoMovieRenderEffectViewerStats } from "../../scene/viewer/IAutoMovieRenderEffectViewerStats";
import { createParticleCoverage } from "../particle-shape/createParticleCoverage";
import { writeParticleCover } from "../particle-shape/writeParticleCover";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";

/**
 * Build a compiled effect as fixed-capacity camera-facing billboard instances.
 * Numeric particles come from the engine's absolute fixed-step sampler. The
 * film host builds one for every effect a film's `shotEffects` declares and
 * updates it at each placement of its shot. The caller removes the mesh from
 * its scene and then releases it with `dispose`.
 */
export function buildInstancedEffect(
  physics: Pick<IAutoMovieCompilerMotion["physics"], "effect">,
  effect: IAutoMovieCompiledEffect,
): IAutoMovieRenderEffectViewerObject {
  const prepared: ReturnType<typeof physics.effect> = physics.effect(effect);
  if (!prepared.success)
    throw new Error(`Cannot prepare effect "${effect.id}"`, { cause: prepared.errors });
  const reader = prepared.value;
  const profile = effect.recipe.particle.profile ?? AutoMovieFilmParticleProfile.DEFAULT;
  const fault: string | null = AutoMovieFilmParticleProfile.fault(profile);
  if (fault !== null) throw new Error(`Cannot draw effect "${effect.id}". ${fault}`);
  const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(1, 1);
  const opacity: THREE.InstancedBufferAttribute =
    new THREE.InstancedBufferAttribute(
      new Float32Array(effect.recipe.budget.maxParticles),
      1,
    );
  geometry.setAttribute("automovieOpacity", opacity);
  const material: THREE.ShaderMaterial = new THREE.ShaderMaterial({
    uniforms: {
      automovieColor: { value: new THREE.Color(effect.recipe.particle.color) },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    polygonOffset: effect.recipe.motion.ballistic?.retainStains === true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `
    attribute float automovieOpacity;
    varying float vAutomovieOpacity;
    varying vec2 vAutomovieUv;
    void main() {
      vAutomovieOpacity = automovieOpacity;
      vAutomovieUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix *
        vec4(position, 1.0);
    }
  `,
    fragmentShader: `
    uniform vec3 automovieColor;
    varying float vAutomovieOpacity;
    varying vec2 vAutomovieUv;
    ${writeParticleCover(profile)}
    void main() {
      float feather = automovieParticleCover(length(vAutomovieUv - vec2(0.5)));
      gl_FragColor = vec4(automovieColor, vAutomovieOpacity * feather);
    }
  `,
  });
  const mesh: THREE.InstancedMesh<
    THREE.PlaneGeometry,
    THREE.ShaderMaterial,
    THREE.Object3DEventMap
  > = new THREE.InstancedMesh(
    geometry,
    material,
    effect.recipe.budget.maxParticles,
  );
  mesh.name = AutoMovieFilmRenderNode.autoMovieEffectNodeName(effect.zone, effect.id);
  bindVertexDeformations(mesh, [createParticleCoverage(profile)]);
  mesh.count = 0;
  mesh.frustumCulled = false;
  // The place of the particles in the order of transparent things.
  const reach: THREE.Box3 = new THREE.Box3();
  mesh.boundingSphere = new THREE.Sphere();
  mesh.userData.automovieEffect = {
    zone: effect.zone,
    kind: effect.kind,
    digest: effect.digest,
  };
  const stats: IAutoMovieRenderEffectViewerStats = {
    active: false,
    particles: 0,
    cap: effect.recipe.budget.maxParticles,
    intensity: 0,
  };
  const center: THREE.Vector3 = new THREE.Vector3(
    (effect.bounds.min.x + effect.bounds.max.x) / 2,
    (effect.bounds.min.y + effect.bounds.max.y) / 2,
    (effect.bounds.min.z + effect.bounds.max.z) / 2,
  );
  const cameraPosition: THREE.Vector3 = new THREE.Vector3();
  const particlePosition: THREE.Vector3 = new THREE.Vector3();
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  const scale: THREE.Vector3 = new THREE.Vector3();
  const cameraQuaternion: THREE.Quaternion = new THREE.Quaternion();
  const surfaceQuaternion: THREE.Quaternion = new THREE.Quaternion();
  const planeNormal: THREE.Vector3 = new THREE.Vector3(0, 0, 1);
  const surfaceNormal: THREE.Vector3 = new THREE.Vector3();
  return {
    object: mesh,
    stats,
    update(camera: THREE.Camera, time: number): void {
      camera.getWorldPosition(cameraPosition);
      camera.getWorldQuaternion(cameraQuaternion);
      const result: ReturnType<typeof reader.read> = reader.read({
        time,
        cameraDistance: cameraPosition.distanceTo(center),
      });
      if (!result.success)
        throw new Error(`Cannot sample effect "${effect.id}"`, { cause: result.errors });
      const sample: IAutoMovieEffectSample = result.value;
      const particles: readonly IAutoMovieEffectParticle[] = sample.particles;
      const particleCount: number = particles.length;
      const matrixArray: Float32Array = mesh.instanceMatrix
        .array as Float32Array;
      const opacityArray: Float32Array = opacity.array as Float32Array;
      const qx: number = cameraQuaternion.x;
      const qy: number = cameraQuaternion.y;
      const qz: number = cameraQuaternion.z;
      const qw: number = cameraQuaternion.w;
      const x2: number = qx + qx;
      const y2: number = qy + qy;
      const z2: number = qz + qz;
      const xx: number = qx * x2;
      const xy: number = qx * y2;
      const xz: number = qx * z2;
      const yy: number = qy * y2;
      const yz: number = qy * z2;
      const zz: number = qz * z2;
      const wx: number = qw * x2;
      const wy: number = qw * y2;
      const wz: number = qw * z2;
      const r00: number = 1 - (yy + zz);
      const r10: number = xy + wz;
      const r20: number = xz - wy;
      const r01: number = xy - wz;
      const r11: number = 1 - (xx + zz);
      const r21: number = yz + wx;
      const r02: number = xz + wy;
      const r12: number = yz - wx;
      const r22: number = 1 - (xx + yy);
      reach.makeEmpty();
      let largest: number = 0;
      for (let index: number = 0; index < particleCount; ++index) {
        const particle: IAutoMovieEffectParticle = particles[index]!;
        const s: number = particle.size;
        largest = Math.max(largest, s);
        reach.expandByPoint(particlePosition.copy(particle.position));
        if (particle.normal !== undefined) {
          scale.set(s, s, s);
          matrix.compose(
            particlePosition.set(
              particle.position.x,
              particle.position.y,
              particle.position.z,
            ),
            surfaceQuaternion.setFromUnitVectors(
              planeNormal,
              surfaceNormal.set(
                particle.normal.x,
                particle.normal.y,
                particle.normal.z,
              ),
            ),
            scale,
          );
          mesh.setMatrixAt(index, matrix);
        } else {
          const offset: number = index * 16;
          matrixArray[offset] = r00 * s;
          matrixArray[offset + 1] = r10 * s;
          matrixArray[offset + 2] = r20 * s;
          matrixArray[offset + 3] = 0;
          matrixArray[offset + 4] = r01 * s;
          matrixArray[offset + 5] = r11 * s;
          matrixArray[offset + 6] = r21 * s;
          matrixArray[offset + 7] = 0;
          matrixArray[offset + 8] = r02 * s;
          matrixArray[offset + 9] = r12 * s;
          matrixArray[offset + 10] = r22 * s;
          matrixArray[offset + 11] = 0;
          matrixArray[offset + 12] = particle.position.x;
          matrixArray[offset + 13] = particle.position.y;
          matrixArray[offset + 14] = particle.position.z;
          matrixArray[offset + 15] = 1;
        }
        opacityArray[index] = particle.opacity;
      }
      // A square of side `s` reaches half of its diagonal from its centre.
      reach.expandByScalar(largest * Math.SQRT1_2).getBoundingSphere(mesh.boundingSphere!);
      mesh.count = particleCount;
      mesh.visible = sample.active && particleCount > 0;
      mesh.instanceMatrix.needsUpdate = true;
      opacity.needsUpdate = true;
      stats.active = sample.active;
      stats.particles = particleCount;
      stats.omitted = sample.omitted;
      stats.intensity = sample.intensity;
    },
    dispose: restoreSceneRenderModeOnce((): void =>
      reportSceneRetirement([
        (): void => geometry.dispose(),
        (): void => material.dispose(),
        (): void => void mesh.dispose(),
      ]),
    ),
  };
}
