import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSkinReadback,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
  type IAutoMovieRenderSkinReadback,
} from "@automovie/render";
import * as THREE from "three";

/**
 * Compare GPU and scene queries on a translated and rotated three-vertex
 * patch. The scale acts around a rotated pivot after a live relative morph.
 */
export function checkSkinReadback(): number[] {
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer();
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x698532, 0.35);
  const errors: number[] = [];
  const rest: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  try {
    for (const method of ["linear", "dual-quaternion"] as const) {
      const mesh: IAutoMovieMesh = {
        positions: [0.5, 1.25, 0, 0.25, 1, 0.25, 0.5, 1, 0.25],
        indices: [0, 1, 2],
        normals: null,
        uvs: null,
        targets: [{
          name: "raise",
          positions: [0, 0.25, 0, 0, 0, 0, 0, 0, 0],
          normals: null,
        }],
        skin: {
          method,
          joints: ["hips", "leftUpperArmBack"],
          boneIndices: [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
          weights: [1, 0, 0, 0, 1, 0, 0, 0, 0.25, 0.75, 0, 0],
        },
      };
      const model: IAutoMovieModel = {
        id: "patch",
        name: null,
        origin: "generated",
        asset: null,
        materials: [],
        body: null,
        parts: [{
          id: "skin",
          name: null,
          geometry: { type: "mesh", mesh },
          attachedBone: null,
          material: null,
          transform: null,
        }],
        skeleton: {
          id: "rig",
          bones: [{ bone: "hips", parent: null, rest, constraint: null }],
          helpers: [{
            bone: "leftUpperArmBack",
            parent: "hips",
            rest: {
              ...rest,
              translation: { x: 0.25, y: 1, z: 0 },
              rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
            },
            constraint: { flexion: null, abduction: null, twist: null },
          }],
        },
      };
      const prepared: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(model);
      const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
      const reader: IAutoMovieRenderSkinReadback = AutoMovieRenderSkinReadback.prepare(instance.model);
      try {
        const neutral: IAutoMoviePose = { skeleton: "rig", root: null, joints: [] };
        const scaled: IAutoMoviePose = {
          ...neutral,
          root: {
            translation: { x: 1, y: 2, z: -1 },
            rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
            scale: rest.scale,
          },
          helpers: [{
            bone: "leftUpperArmBack",
            flexion: null,
            abduction: null,
            twist: null,
            scale: { x: 1.5, y: 0.5, z: 1.25 },
          }],
        };
        for (const pose of [neutral, scaled, neutral, scaled]) {
          instance.applyPose(pose);
          const part: THREE.SkinnedMesh = instance.model.parts.get("skin") as THREE.SkinnedMesh;
          part.morphTargetInfluences![0] = 0.5;
          reader.read(renderer, (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
            for (let i: number = 0; i < xyz.length / 3; ++i) {
              const gpu: THREE.Vector3 = new THREE.Vector3().fromArray(xyz, 3 * i);
              const cpu: THREE.Vector3 = piece.getVertexPosition(i, new THREE.Vector3());
              errors.push(gpu.distanceTo(cpu));
              if (i === 0) {
                // The morphed point (0.5, 1.375, 0) has displacement
                // (0.25, 0.375, 0) from the pivot. Rest X points along +Y.
                const expected: THREE.Vector3 = pose === neutral
                  ? new THREE.Vector3(0.5, 1.375, 0)
                  : new THREE.Vector3(0.375, 1.5625, 0);
                errors.push(gpu.distanceTo(expected));
              }
            }
          });
        }
        const failure: Error = new Error("Stop after one read");
        try {
          reader.read(renderer, (): never => { throw failure; });
          throw new Error("The visitor did not run");
        } catch (error) {
          if (error !== failure) throw error;
        }
        if (renderer.getRenderTarget() !== target ||
            renderer.getClearColor(new THREE.Color()).getHex() !== 0x698532 ||
            renderer.getClearAlpha() !== 0.35)
          throw new Error("Readback changed the caller's renderer state.");
      } finally {
        reader.dispose();
        instance.dispose();
        prepared.dispose();
      }
    }
    return errors;
  } finally {
    renderer.setRenderTarget(null);
    target.dispose();
    renderer.dispose();
  }
}
