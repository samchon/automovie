import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWeaponPresent,
} from "@automovie/interface";

/*
 * How a presented weapon is held, read once per plan: the weapon as the
 * shooting hand holds it, whether it is a long gun (a prop with a `foreEnd`),
 * and where the support hand takes it, beside the shooting hand on a handgun
 * and on the fore-end of a long gun, nearer when the support arm cannot reach
 * the fore-end's middle. The support arm reaches as far as it is long: the
 * upper arm and the forearm straight, and the grip's own distance from the
 * wrist, as the present of a long arm holds it with the left arm extended under
 * the piece ("the left hand at the swell", the 1764 Manual Exercise); the arm's
 * fit then holds it within its own range.
 */
/**
 * The hand a weapon action holds the weapon in: the right when the parameters
 * name none.
 */
export function humanWeaponHeldHand(
  p: IAutoMovieMotionHumanWeaponPresent.IWield,
): AutoMovieHumanSide {
  return p.hand ?? "right";
}
