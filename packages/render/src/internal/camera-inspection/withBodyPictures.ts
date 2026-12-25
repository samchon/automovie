import * as THREE from "three";

import { setPlainRendererState } from "../raster-processing/setPlainRendererState";
import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import { applyRenderMode } from "../render-modes/applyRenderMode";
import { listOutlineBodies } from "../render-modes/listOutlineBodies";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import type { IBodyPictures } from "./IBodyPictures";
import { readHidingShare } from "./readHidingShare";

/**
 * Give `use` a scene that draws the number and the distance of its bodies.
 *
 * Every surface is where beauty draws it, with its cutouts, its instances and
 * whatever bends it. One that is seen through takes its share of the samples,
 * the same ones in every picture, except the surfaces of `solid`, which are
 * looked for and not looked through. Lines, points and sprites hide nothing.
 *
 * The scene and the renderer are as before when it returns or throws.
 */
export function withBodyPictures<Result>(
  props: {
    readonly renderer: THREE.WebGLRenderer;
    readonly scene: THREE.Scene;
    readonly camera: THREE.Camera;
    readonly solid: ReadonlySet<THREE.Object3D>;
  },
  use: (pictures: IBodyPictures) => Result,
): Result {
  const { renderer, scene, camera, solid }: typeof props = props;
  const meshes: readonly THREE.Mesh[] = collectSceneMeshes(scene);
  const shares: ReadonlyMap<THREE.Mesh, readonly number[]> = new Map(
    meshes.map((mesh: THREE.Mesh): [THREE.Mesh, number[]] => [
      mesh,
      [mesh.material].flat().map(readHidingShare),
    ]),
  );
  const masks: ReadonlyMap<THREE.Mesh, number> = new Map(
    meshes.map((mesh: THREE.Mesh): [THREE.Mesh, number] => [
      mesh,
      mesh.layers.mask,
    ]),
  );
  const override: THREE.Material | null = scene.overrideMaterial;
  const shadows: boolean = renderer.shadowMap.autoUpdate;
  const mode: ReturnType<typeof applyRenderMode> = applyRenderMode(
    scene,
    "outline",
  );
  const operations: (() => void)[] = [
    (): void => {
      for (const [mesh, mask] of masks) mesh.layers.mask = mask;
    },
    (): void => {
      scene.overrideMaterial = override;
    },
    (): void => {
      renderer.shadowMap.autoUpdate = shadows;
    },
    mode.restore,
  ];
  let result: { readonly value: Result } | undefined;
  let primary: IPrimaryFailure | undefined;
  try {
    operations.unshift(setPlainRendererState(renderer, 0));
    scene.overrideMaterial = null;
    renderer.shadowMap.autoUpdate = false;
    for (const mesh of meshes)
      if (!solid.has(mesh))
        for (const [slot, material] of [mesh.material].flat().entries())
          (material as THREE.ShaderMaterial).uniforms.uCover!.value =
            shares.get(mesh)![slot] ?? 1;
    result = {
      value: use({
        bodies: listOutlineBodies(scene),
        draw: (target, window, shown): Float32Array => {
          for (const [mesh, mask] of masks)
            mesh.layers.mask = shown === undefined || shown.has(mesh) ? mask : 0;
          target.setSize(window.width, window.height);
          // The whole raster's viewport, moved until the window's corner is its origin.
          target.viewport.set(-window.x, -window.y, window.rasterWidth, window.rasterHeight);
          const read: Float32Array = new Float32Array(4 * window.width * window.height);
          renderer.setRenderTarget(target);
          renderer.render(scene, camera);
          renderer.readRenderTargetPixels(target, 0, 0, window.width, window.height, read);
          return read;
        },
      }),
    };
  } catch (error) {
    primary = { error };
  }
  if (primary !== undefined) return restoreRenderModeState(operations, primary);
  restoreRenderModeState(operations);
  return result!.value;
}
