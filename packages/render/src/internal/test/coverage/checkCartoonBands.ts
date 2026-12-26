import type {
  IAutoMovieColor,
  IAutoMovieRenderStyleBands,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderStyle } from "../../../scene/material/AutoMovieRenderStyle";
import { drawBeautyScene } from "../../film-compositing/drawBeautyScene";

/**
 * Read linear RGBA8 on an orthographic plane. Every vertex has the same
 * declared normal, so the pixel footprint is zero. The light gives white a
 * level of two thirds. Allow one code value for quantization and shader rounding.
 */
export function checkCartoonBands(): string[] {
  const errors: string[] = [];
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer();
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(16, 16);
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.z = 5;
  const key: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, Math.PI);
  key.position.set(0, 0, 4);
  const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 2);
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const plane: THREE.Mesh = new THREE.Mesh(geometry, material);
  const blocker: THREE.Mesh = new THREE.Mesh(geometry, material);
  blocker.position.set(2, 0, 2);
  blocker.lookAt(0, 0, 0);
  blocker.castShadow = true;
  plane.receiveShadow = true;
  key.shadow.bias = -0.001;
  scene.add(key, plane);
  const red: IAutoMovieColor = { r: 1, g: 0, b: 0, a: null, hex: null };
  const blue: IAutoMovieColor = { ...red, r: 0, b: 1 };
  const black: IAutoMovieColor = { ...red, r: 0 };
  const ramp: IAutoMovieRenderStyleBands = {
    stops: [{ at: 0.5, tint: red }, { at: 1, tint: blue }],
    softness: 0, specular: null, rim: null,
  };
  function sample(
    label: string,
    cosine: number,
    bands: IAutoMovieRenderStyleBands,
    rgb: readonly number[],
  ): void {
    const normal: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("normal");
    for (let i: number = 0; i < normal.count; ++i)
      normal.setXYZ(i, Math.sqrt(1 - cosine * cosine), 0, cosine);
    normal.needsUpdate = true;
    AutoMovieRenderStyle.bind(scene, {
      type: "cartoon", steps: 2, line: null, shadow: black, bands,
    });
    drawBeautyScene(renderer, scene, camera);
    for (const x of [4, 8, 12]) {
      const rgba: Uint8Array = new Uint8Array(4);
      renderer.readRenderTargetPixels(target, x, 8, 1, 1, rgba);
      if (rgba[3] !== 255 || rgb.some((value, i) => Math.abs(rgba[i]! - value) > 1))
        errors.push(`${label} at ${x}: got ${rgba.join(",")}, expected ${rgb.join(",")},255`);
    }
  }
  try {
    renderer.setRenderTarget(target);
    sample("below", 0.25, ramp, [0, 0, 0]);
    sample("first tone", 0.75, ramp, [170, 0, 0]);
    sample("hard equality", 1, ramp, [0, 0, 170]);
    sample("soft equality", 1, { ...ramp, softness: 0.125 }, [85, 0, 85]);
    sample("highlight", 1, { ...ramp, specular: 1 }, [170, 170, 170]);
    sample("below highlight", 0.75, { ...ramp, specular: 1 }, [170, 0, 0]);
    key.position.set(-1, 0, 0);
    sample("back light", 0, { ...ramp, specular: 0 }, [0, 0, 0]);
    key.position.set(0, 0, -1);
    sample("opposed rays", 1, { ...ramp, specular: 0 }, [0, 0, 0]);
    // Keep the directional shadow camera beyond the blocker. At its centre
    // the near plane clips it away and the receiver sees the unobstructed key.
    key.position.copy(blocker.position).multiplyScalar(3);
    key.castShadow = true;
    renderer.shadowMap.enabled = true;
    sample("before blocker", 1, { ...ramp, specular: 0 }, [170, 170, 170]);
    scene.add(blocker);
    sample("cast shadow", 1, { ...ramp, specular: 0 }, [0, 0, 0]);
    scene.remove(blocker);
    sample("after blocker", 1, { ...ramp, specular: 0 }, [170, 170, 170]);
    scene.remove(key);
    const rim: IAutoMovieRenderStyleBands = {
      ...ramp, rim: { color: blue, strength: 1, exponent: 2 },
    };
    sample("face on", 1, rim, [0, 0, 0]);
    sample("quarter rim", 0.5, rim, [0, 0, 64]);
    sample("grazing", 0, rim, [0, 0, 255]);
    sample("clamped", -0.5, rim, [0, 0, 255]);
    scene.add(new THREE.AmbientLight(0xffffff, Math.PI / 4));
    material.color.setRGB(1, 0, 0);
    sample("fill without key", 1, { ...ramp, specular: 0 }, [64, 0, 0]);
  } finally {
    AutoMovieRenderStyle.bind(scene, null);
    material.dispose();
    geometry.dispose();
    key.shadow.dispose();
    target.dispose();
    renderer.dispose();
  }
  return errors;
}
