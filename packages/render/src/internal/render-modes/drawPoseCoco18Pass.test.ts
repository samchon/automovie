import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { createPoseCoco18Scratch } from "./createPoseCoco18Scratch";
import { disposePoseCoco18Scratch } from "./disposePoseCoco18Scratch";
import { drawPoseCoco18Pass } from "./drawPoseCoco18Pass";
import type { IPoseCoco18Scratch } from "./IPoseCoco18Scratch";
import { POSE_COCO18_LIMBS } from "./POSE_COCO18_LIMBS";

function fakeRenderer(): {
  renders: [object, object][];
  target: THREE.WebGLRenderTarget | null;
  viewport: THREE.Vector4;
} & Parameters<typeof drawPoseCoco18Pass>[1] {
  const state = {
    autoClear: true,
    target: null as THREE.WebGLRenderTarget | null,
    viewport: new THREE.Vector4(0, 0, 640, 360),
    scissor: new THREE.Vector4(0, 0, 640, 360),
    scissorTest: false,
    renders: [] as [object, object][],
  };
  const gl = {
    SCISSOR_BOX: 1,
    SCISSOR_TEST: 2,
    getParameter: (): number[] => [0, 0, 640, 360],
    isEnabled: (): boolean => false,
  };
  return Object.assign(state, {
    getContext: (): typeof gl => gl,
    getRenderTarget: (): THREE.WebGLRenderTarget | null => state.target,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
      state.target = target;
    },
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    getViewport: (v: THREE.Vector4): THREE.Vector4 => v.copy(state.viewport),
    setViewport: (
      v: THREE.Vector4 | number,
      y?: number,
      w?: number,
      h?: number,
    ): void => {
      if (v instanceof THREE.Vector4) state.viewport.copy(v);
      else state.viewport.set(v, y ?? 0, w ?? 0, h ?? 0);
    },
    getScissor: (v: THREE.Vector4): THREE.Vector4 => v.copy(state.scissor),
    setScissor: (v: THREE.Vector4): void => {
      state.scissor.copy(v);
    },
    getScissorTest: (): boolean => state.scissorTest,
    setScissorTest: (test: boolean): void => {
      state.scissorTest = test;
    },
    getCurrentViewport: (v: THREE.Vector4): THREE.Vector4 =>
      v.copy(state.viewport),
    resetState: (): void => {},
    render: (scene: object, camera: object): void => {
      state.renders.push([scene, camera]);
    },
  }) as never;
}

/** A landmark the settled frame placed; a null state is a point that ended. */
function placed(
  index: number,
  path: string,
  state: "visible" | "occluded" | null,
  x: number,
  y: number,
): AutoMovieRenderInspection.IPlacedLandmark {
  return {
    index,
    path,
    point:
      state === null
        ? { state: "ended" }
        : { state, pixel: { x, y }, depth: 5, point: { x: 0, y: 0, z: 0 } },
  };
}

/** A one-bone-chain skeleton standing at the origin, facing the camera at +Z, its left toward +X. */
function rig(): THREE.Scene {
  const scene: THREE.Scene = new THREE.Scene();
  const hips: THREE.Bone = new THREE.Bone();
  hips.name = "hips";
  hips.position.set(0, 1, 0);
  const chest = new THREE.Bone();
  chest.name = "spine";
  chest.position.set(0, 0.2, 0);
  hips.add(chest);
  const head = new THREE.Bone();
  head.name = "head";
  head.position.set(0, 0.65, 0);
  hips.add(head);
  const leftUpperArm = new THREE.Bone();
  leftUpperArm.name = "leftUpperArm";
  leftUpperArm.position.set(0.2, 0.45, 0);
  hips.add(leftUpperArm);
  const rightUpperArm = new THREE.Bone();
  rightUpperArm.name = "rightUpperArm";
  rightUpperArm.position.set(-0.2, 0.45, 0);
  hips.add(rightUpperArm);
  const mesh: THREE.SkinnedMesh = new THREE.SkinnedMesh(
    new THREE.BoxGeometry(0.1, 0.1, 0.1),
    new THREE.MeshBasicMaterial(),
  );
  mesh.bind(
    new THREE.Skeleton([hips, chest, head, leftUpperArm, rightUpperArm]),
  );
  mesh.add(hips);
  scene.add(mesh);
  scene.updateMatrixWorld(true);
  return scene;
}

describe("drawPoseCoco18Pass", (): void => {
  test("renders the scene black, then the keypoint overlay over it", (): void => {
    const scene: THREE.Scene = rig();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      50,
      16 / 9,
      0.1,
      100,
    );
    camera.position.set(0, 1.2, 5);
    camera.lookAt(0, 1.2, 0);
    camera.updateMatrixWorld(true);
    const renderer = fakeRenderer();
    const scratch: IPoseCoco18Scratch = createPoseCoco18Scratch();
    drawPoseCoco18Pass(scratch, renderer, scene, camera, 640, 360);
    // Two renders: the shaded scene, then the overlay quad mesh.
    assert.equal(renderer.renders.length, 2);
    assert.equal(renderer.renders[0]![0], scene);
    assert.equal(renderer.renders[1]![0], scratch.scene);
    // The rig has shoulders and a head but no elbows: neck-nose and
    // neck-shoulder limbs draw, arm chains do not. Two shoulders + neck + nose
    // + eyes/ears/head circles exist; count is positive and within capacity.
    const drawn: number = scratch.geometry!.drawRange.count;
    assert.ok(drawn > 0);
    assert.ok(drawn % 3 === 0);
    assert.ok(
      drawn <=
        POSE_COCO18_LIMBS.length * 48 * 3 + 18 * 24 * 3 + 2 * (20 * 6 + 21 * 24 * 3),
    );
    assert.deepEqual(renderer.viewport.toArray(), [0, 0, 640, 360]);
  });

  test("writes into the grown attributes when capacity expands", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    for (let i = 0; i < 12; i++) {
      const copy: THREE.Scene = rig();
      scene.add(...copy.children);
    }
    scene.updateMatrixWorld(true);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      50,
      16 / 9,
      0.1,
      100,
    );
    camera.position.set(0, 1.2, 5);
    camera.lookAt(0, 1.2, 0);
    camera.updateMatrixWorld(true);
    const renderer = fakeRenderer();
    const scratch: IPoseCoco18Scratch = createPoseCoco18Scratch();
    drawPoseCoco18Pass(scratch, renderer, scene, camera, 640, 360);
    // 12 poses require more than INITIAL_CAPACITY (65,536) vertices, so grow() ran.
    assert.ok(scratch.xy!.count > 1 << 16);
    assert.ok(scratch.geometry!.drawRange.count > 0);
    // Grown attributes must hold the written clip-space vertices, not zeros.
    const xy: Float32Array = scratch.xy!.array as Float32Array;
    let nonZero: number = 0;
    for (let i = 0; i < scratch.geometry!.drawRange.count * 2; i++)
      if (xy[i] !== 0) nonZero++;
    assert.ok(nonZero > 0);
  });

  test("emits nothing for a scene without figures", (): void => {
    const renderer = fakeRenderer();
    const scratch: IPoseCoco18Scratch = createPoseCoco18Scratch();
    drawPoseCoco18Pass(
      scratch,
      renderer,
      new THREE.Scene(),
      new THREE.PerspectiveCamera(),
      640,
      360,
    );
    assert.equal(scratch.geometry!.drawRange.count, 0);
    assert.equal(renderer.renders.length, 2);
  });

  test("adds bound toe and visible face keypoints after the COCO-18 overlay", (): void => {
    const scene: THREE.Scene = rig();
    const mesh: THREE.Object3D = scene.children[0]!;
    mesh.name = "hero";
    const hips: THREE.Object3D = mesh.children[0]!;
    const leftFoot: THREE.Bone = new THREE.Bone();
    leftFoot.name = "leftFoot";
    leftFoot.position.set(0.1, -0.9, 0);
    hips.add(leftFoot);
    const skinned: THREE.SkinnedMesh = mesh as THREE.SkinnedMesh;
    skinned.bind(new THREE.Skeleton([...skinned.skeleton.bones, leftFoot]));
    scene.updateMatrixWorld(true);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      50,
      16 / 9,
      0.1,
      100,
    );
    camera.position.set(0, 1.2, 5);
    camera.lookAt(0, 1.2, 0);
    camera.updateMatrixWorld(true);
    const base: IPoseCoco18Scratch = createPoseCoco18Scratch();
    drawPoseCoco18Pass(base, fakeRenderer(), scene, camera, 640, 360);
    const plain: number = base.geometry!.drawRange.count;

    const scratch: IPoseCoco18Scratch = createPoseCoco18Scratch();
    drawPoseCoco18Pass(scratch, fakeRenderer(), scene, camera, 640, 360, [
      placed(17, "hero", "visible", 300, 340),
      placed(18, "hero", "occluded", 310, 344),
      placed(19, "hero", "visible", 290, 350),
      placed(20, "hero", null, 0, 0),
      placed(48, "hero", "visible", 315, 100),
      placed(54, "hero", "visible", 325, 100),
      placed(62, "hero", "occluded", 320, 102),
      placed(66, "other", "visible", 320, 104),
    ]);
    const drawn: number = scratch.geometry!.drawRange.count;
    // One left toe limb and its circle (the right toe lacks its small toe,
    // the heel is never drawn) and two visible face points of this figure.
    const stick: number = 48 * 3;
    const circle: number = 24 * 3;
    assert.equal(drawn, plain + stick + circle + 2 * circle);
    const rgb: Float32Array = scratch.rgb!.array as Float32Array;
    // The face points come last, in white.
    for (let i = drawn - 2 * circle; i < drawn; i++)
      assert.deepEqual([rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]], [1, 1, 1]);
    // The toe circle is centred on the mean of the two toe pixels.
    const xy: Float32Array = scratch.xy!.array as Float32Array;
    const toe: number[] = [];
    for (let i = 0; i < drawn; i++)
      if (
        rgb[i * 3] === Math.fround(200 / 255) &&
        rgb[i * 3 + 1] === Math.fround(200 / 255) &&
        rgb[i * 3 + 2] === 0
      )
        toe.push(i);
    assert.equal(toe.length, circle);
    assert.equal(xy[toe[0]! * 2], Math.fround((305 / 640) * 2 - 1));
    assert.equal(xy[toe[0]! * 2 + 1], Math.fround(1 - (342 / 360) * 2));
  });

  test("draws exactly the COCO-18 overlay without landmarks", (): void => {
    const scene: THREE.Scene = rig();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      50,
      16 / 9,
      0.1,
      100,
    );
    camera.position.set(0, 1.2, 5);
    camera.lookAt(0, 1.2, 0);
    camera.updateMatrixWorld(true);
    const a: IPoseCoco18Scratch = createPoseCoco18Scratch();
    const b: IPoseCoco18Scratch = createPoseCoco18Scratch();
    drawPoseCoco18Pass(a, fakeRenderer(), scene, camera, 640, 360);
    drawPoseCoco18Pass(b, fakeRenderer(), scene, camera, 640, 360, [
      placed(48, "elsewhere", "visible", 10, 10),
    ]);
    const count: number = a.geometry!.drawRange.count;
    assert.equal(b.geometry!.drawRange.count, count);
    assert.deepEqual(
      Array.from((b.xy!.array as Float32Array).subarray(0, count * 2)),
      Array.from((a.xy!.array as Float32Array).subarray(0, count * 2)),
    );
    assert.deepEqual(
      Array.from((b.rgb!.array as Float32Array).subarray(0, count * 3)),
      Array.from((a.rgb!.array as Float32Array).subarray(0, count * 3)),
    );
  });

  test("refuses a disposed scratch", (): void => {
    const scratch: IPoseCoco18Scratch = createPoseCoco18Scratch();
    disposePoseCoco18Scratch(scratch);
    assert.throws(
      (): void => {
        drawPoseCoco18Pass(
          scratch,
          fakeRenderer(),
          new THREE.Scene(),
          new THREE.PerspectiveCamera(),
          640,
          360,
        );
      },
      /disposed/u,
    );
  });
});
