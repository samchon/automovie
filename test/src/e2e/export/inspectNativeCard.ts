import assert from "node:assert/strict";

import type { IGodotScene } from "./IGodotScene";
import type { INativeImport } from "./INativeImport";
import { damageExportFiles } from "./damageExportFiles";

/** Compare the cut-out card and its material in both readers with the declared values. */
export async function inspectNativeCard(
  { files, blender, godot, replace }: INativeImport,
): Promise<void> {
  const author: IBlender = await blender();
  const runtime: IGodotScene<IGodotMesh, never> = await godot();
  assert.equal(author.meshes.length, 1);
  const surface: IBlenderMesh = author.meshes[0]!;
  const card: IGodotMesh = runtime.meshes[0]!;
  assert.equal(surface.backfaceCulling, false);
  assert.deepEqual(surface.thresholds, [0.5]);
  verifyImages(surface);
  for (const image of surface.images) {
    assert.deepEqual(image.size, [2, 2]);
    // The authoring reader exposes pixels from the bottom row. The 8-bit alpha
    // channel is linear even when the RGB channels use sRGB.
    assert.deepEqual(
      image.alpha.map((a: number): number => Math.round(a * 255)),
      [255, 0, 127, 128],
    );
  }
  assert.equal(runtime.images, 1);
  assert.equal(card.cull, 2);
  assert.equal(card.transparency, 2);
  assert.equal(card.cutoff, 0.5);
  assert.equal(card.metallic, 0.5);
  assert.equal(card.roughness, 0.25);
  assert.equal(card.metallicChannel, 2);
  assert.equal(card.roughnessChannel, 1);
  for (const mesh of [surface, card]) {
    assert.equal(mesh.faces, 2);
    assert.equal(mesh.vertices.length, 4);
    const corners: Set<string> = new Set();
    for (const [x, y, z] of mesh.vertices) {
      const vertical: number = mesh === surface ? z : y;
      const depth: number = mesh === surface ? y : z;
      assert.equal(Math.abs(depth), 0);
      corners.add(`${x},${vertical}`);
    }
    assert.deepEqual(corners, new Set(["-1,-1", "-1,1", "1,-1", "1,1"]));
  }
  await replace(damageExportFiles(files, "images"));
  const damaged: IBlender = await blender();
  assert.equal(damaged.meshes.length, 1);
  assert.throws(
    (): void => verifyImages(damaged.meshes[0]!),
    /missing image bindings/u,
  );
}

interface IMesh {
  vertices: number[][];
  faces: number;
}

interface IBlenderMesh extends IMesh {
  thresholds: number[];
  backfaceCulling: boolean;
  images: Record<"size" | "alpha", number[]>[];
}

interface IGodotMesh extends IMesh {
  cutoff: number;
  transparency: number;
  cull: number;
  metallic: number;
  roughness: number;
  metallicChannel: number;
  roughnessChannel: number;
}

interface IBlender {
  meshes: IBlenderMesh[];
}

function verifyImages(mesh: IBlenderMesh): void {
  assert.ok(mesh.images.length >= 2, "missing image bindings");
}
