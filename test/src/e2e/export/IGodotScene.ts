/**
 * What the engine made of one file, as `inspect_godot.gd` reports it.
 *
 * @template T What the script reads of one mesh for the case it is asked for.
 * @template O What it reads of the cameras and the lights.
 */
export interface IGodotScene<T, O> {
  /** Whether the engine ran as its editor. */
  readonly editor: boolean;

  /** How many meshes the engine read from the document. */
  readonly parsedMeshes: number;

  /** Class of every node of the generated scene. */
  readonly classes: readonly string[];

  /** Names of the animations of the scene's player, none without a player. */
  readonly animations: readonly string[];

  /** How many images the engine read from the document. */
  readonly images: number;

  /** One reading for each mesh instance of the scene. */
  readonly meshes: readonly T[];

  /** The readings of the cameras and lights. Empty when the case asks for none. */
  readonly optics: readonly O[];
}
