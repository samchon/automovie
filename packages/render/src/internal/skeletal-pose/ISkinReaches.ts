/** Greatest distances of a skin from the origins of the bones that carry it, metres. */
export interface ISkinReaches {
  /** One for each contact region of the mesh, from its carrier. Empty without a contact. */
  readonly regions: readonly number[];

  /** One for each joint of the skin. Empty without correctives and strain. */
  readonly joints: readonly number[];
}
