/** Options for binding an overlay mesh to its carrier. */
export interface IBindOverlayOptions {
  /** Whether the overlay casts shadows. */
  readonly castShadow: boolean;

  /** Whether the overlay receives shadows. */
  readonly receiveShadow: boolean;

  /** Fix the shadow role via `fixShadowRole`, for non-solid prints. */
  readonly fixShadow?: boolean;
}
