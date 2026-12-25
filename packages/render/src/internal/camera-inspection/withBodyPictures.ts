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
  const translucent: { readonly mesh: THREE.Mesh; readonly slots: readonly number[] }[] = [];
  for (let i: number = 0; i < meshes.length; ++i) {
    const mesh: THREE.Mesh = meshes[i]!;
    const slots: number[] = [mesh.material].flat().map(readHidingShare);
    if (slots.some((share: number): boolean => share < 1))
      translucent.push({ mesh, slots });
  }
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
    function setSolid(nextSolid: ReadonlySet<THREE.Object3D>): void {
      for (let i: number = 0; i < translucent.length; ++i) {
        const { mesh, slots } = translucent[i]!;
        const forced: boolean = nextSolid.has(mesh);
        const materials: readonly THREE.Material[] = [mesh.material].flat();
        for (let slot: number = 0; slot < materials.length; ++slot)
          (materials[slot] as THREE.ShaderMaterial).uniforms.uCover!.value =
            forced ? 1 : (slots[slot] ?? 1);
      }
    }
    function isAllOpaque(candidate: ReadonlySet<THREE.Object3D>): boolean {
      if (translucent.length === 0) return true;
      for (let i: number = 0; i < translucent.length; ++i)
        if (candidate.has(translucent[i]!.mesh)) return false;
      return true;
    }
    setSolid(solid);
    result = {
      value: use({
        bodies: listOutlineBodies(scene),
        setSolid,
        isAllOpaque,
        draw: (target, window, shown, into): Float32Array => {
          for (const [mesh, mask] of masks)
            mesh.layers.mask = shown === undefined || shown.has(mesh) ? mask : 0;
          target.setSize(window.width, window.height);
          // The whole raster's viewport, moved until the window's corner is its origin.
          target.viewport.set(-window.x, -window.y, window.rasterWidth, window.rasterHeight);
          const length: number = 4 * window.width * window.height;
          const read: Float32Array =
            into !== undefined && into.length === length
              ? into
              : new Float32Array(length);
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
