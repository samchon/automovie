/**
 * What the CPU pose of a skin decides.
 *
 * Dual quaternions of several joints can nearly cancel at a vertex. The place of the vertex then
 * hangs on the rounding of whoever blends it. The shader also rounds by the distance of the skin
 * from the origin of the world, which matters to the picture long before it does to the body.
 */
export interface ISkinCertainty {
  /** Whether a `highp` shader draws every vertex where this pose has it, within the drawn tolerance. */
  readonly picture: boolean;

  /** Whether the engine's blend in binary64 puts every vertex where this pose has it. */
  readonly body: boolean;
}
