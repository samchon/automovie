/** The started programs. */
export interface IReaders {
  /** Path of the authoring program. */
  readonly blender: string;

  /** Path of the runtime engine. */
  readonly godot: string;

  /** Names and versions as the programs gave them. */
  readonly recipient: string;
}
