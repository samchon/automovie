import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { observeReader } from "./observeReader";
import { readGltfJson } from "./readGltfJson";

/**
 * Import a file at run time and return what `inspect_godot.gd` reports.
 *
 * The engine selects its project manager without a project. That editor hint
 * makes it skip the runtime mesh converter, so the script runs in a project of
 * its own and the imported files stay outside it. Every mesh and animation of
 * the file must have arrived.
 */
export async function openInGodot<T, O = never>(
  godot: string,
  file: string,
  args: readonly string[] = [],
): Promise<IGodotScene<T, O>> {
  const scene: IGodotScene<T, O> = await observeReader(godot, [
    "--headless", "--path", __dirname, "--script", "res://inspect_godot.gd", "--", file, ...args,
  ], path.dirname(file));
  const { meshes = [], nodes = [], animations = [] }: IDocument = readGltfJson(await readFile(file));
  const details: string = JSON.stringify({
    file,
    editor: scene.editor,
    parsedMeshes: scene.parsedMeshes,
    classes: scene.classes,
    animations: scene.animations,
  });
  assert.equal(scene.editor, false, details);
  assert.equal(scene.parsedMeshes, meshes.length, details);
  assert.equal(scene.classes.includes("ImporterMeshInstance3D"), false, details);
  assert.equal(scene.meshes.length, nodes.filter(({ mesh }): boolean => mesh !== undefined).length, details);
  assert.deepEqual(scene.animations, animations.map(({ name }): string | undefined => name), details);
  return scene;
}

/** What the engine made of one file. */
export interface IGodotScene<T, O> {
  readonly editor: boolean;
  readonly parsedMeshes: number;
  readonly classes: readonly string[];
  readonly animations: readonly string[];
  readonly images: number;
  readonly meshes: readonly T[];
  readonly optics: readonly O[];
}

interface IDocument {
  readonly meshes?: readonly unknown[];
  readonly nodes?: readonly { readonly mesh?: number }[];
  readonly animations?: readonly { readonly name?: string }[];
}
