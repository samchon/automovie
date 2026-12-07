/**
 * The turns of a cut's blade about its travel at contact that are tried after
 * none, degrees: a wrist that cannot hold the blade on the line to the target
 * holds it turned (search resolution, provisional).
 */
export const HUMAN_SWORD_LANDING_TURNS: readonly number[] = [
  15, -15, 30, -30, 45, -45,
];
