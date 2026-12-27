import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMaterial } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderMaterial } from "../../../scene/material/AutoMovieRenderMaterial";

/** Degrees that every texel leans, to one side or the other. */
const LEAN: number = 15;

/** Greatest difference of two pictures that count as equal, in steps of 8 bits. */
const STEPS: number = 2;

/**
 * Draw a relief so small that one pixel covers many of its texels, beside a flat
 * surface whose roughness is computed from the slopes of the relief. Both have to
 * look alike, and the flat surface without the slopes has to look different, or
 * the comparison would say nothing. Seen larger than its texels, the relief keeps
 * its own roughness.
 */
export function checkSlopeVariance(
  renderer: THREE.WebGLRenderer,
  errors: string[],
  report?: (line: string) => void,
): void {
  const size: number = 32;
  const texels: number = 64;
  const roughness: number = 0.2;
  const bytes: readonly (readonly number[])[] = [1, -1].map((side: number): readonly number[] =>
    [side * AutoMovieGeometryMath.sin(THREE.MathUtils.degToRad(LEAN)), 0, AutoMovieGeometryMath.cos(THREE.MathUtils.degToRad(LEAN))]
      .map((value: number): number => Math.round((value + 1) * 127.5)));
  /** A map whose texels all lean, in turn to both sides or all to one. */
  function relief(turns: boolean, repeat: number): THREE.DataTexture {
    const data: Uint8Array = new Uint8Array(4 * texels * texels);
    for (let i: number = 0; i < texels * texels; ++i)
      data.set([...bytes[turns ? (i + Math.floor(i / texels)) % 2 : 0]!, 255], 4 * i);
    const texture: THREE.DataTexture = new THREE.DataTexture(data, texels, texels);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.setScalar(repeat);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  }
  /** The width that the slopes of the map add, from the bytes that are stored. */
  function widened(): number {
    const [left, right] = bytes.map((texel) => texel.map((byte: number): number => byte / 127.5 - 1));
    const middle = (axis: number): number => (left![axis]! + right![axis]!) / 2;
    const mean: number = AutoMovieGeometryMath.hypot(middle(0), middle(1), middle(2));
    const kept: number = Math.min(1, mean + Math.sqrt(3) / 255);
    const square: number = kept * kept;
    return AutoMovieGeometryMath.pow(AutoMovieGeometryMath.pow(roughness, 4) + (2 * (1 - square)) / (kept * (3 - square)), 0.25);
  }
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(size, size);
  const before: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 2;
  const light: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(0, 0.5, (Math.sqrt(3) / 2));
  const plane: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 2);
  /** The red byte in the middle of a white metal, lit from 30 degrees above. */
  function draw(rough: number, texture: THREE.Texture | null): number {
    const white = { r: 1, g: 1, b: 1, a: null, hex: null } as const;
    const definition: IAutoMovieMaterial = {
      id: "relief", name: null, baseColor: white, opacity: 1, metallic: 1, roughness: rough,
      alphaMode: "opaque", doubleSided: false, emissive: null,
      baseColorTexture: null, normalTexture: texture === null ? null : "relief",
    };
    const material: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(definition, (): THREE.Texture | undefined => texture ?? undefined);
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(light, new THREE.Mesh(plane, material));
    try {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      const rgba: Uint8Array = new Uint8Array(4);
      renderer.readRenderTargetPixels(target, size / 2, size / 2, 1, 1, rgba);
      return rgba[0]!;
    } finally {
      material.dispose();
    }
  }
  const far: THREE.DataTexture = relief(true, 8);
  const near: THREE.DataTexture = relief(false, 1 / texels);
  const flat: THREE.DataTexture = relief(false, 8);
  // An 8-bit tangent-space normal map encodes 0 as 128 (+1/255 in x and y).
  // Comparing `far` against a flat 8-bit normal map of [128, 128, 255]
  // (slopeVariance = 0) isolates roughness widening from that +0.23 deg bias
  // toward the +Y light without weakening STEPS.
  const zeroNormal: THREE.DataTexture = new THREE.DataTexture(
    new Uint8Array([128, 128, 255, 255]),
    1,
    1,
  );
  zeroNormal.needsUpdate = true;
  try {
    const [seen, expected, smooth]: readonly number[] = [draw(roughness, far), draw(widened(), zeroNormal), draw(roughness, zeroNormal)];
    const [large, small]: readonly number[] = [draw(roughness, near), draw(roughness, flat)];
    report?.(`slope variance ${[seen, expected, smooth, large, small].join(",")}`);
    if (Math.abs(seen! - expected!) > STEPS)
      errors.push(`a relief seen small has ${seen} and its slopes give ${expected}`);
    if (Math.abs(seen! - smooth!) <= 4 * STEPS)
      errors.push(`a relief seen small has ${seen}, as the surface without it, ${smooth}`);
    if (Math.abs(large! - small!) > STEPS)
      errors.push(`a relief of one slope has ${large} seen large and ${small} seen small`);
  } finally {
    renderer.setRenderTarget(before);
    for (const owned of [far, near, flat, zeroNormal, plane, light, target]) owned.dispose();
  }
}
