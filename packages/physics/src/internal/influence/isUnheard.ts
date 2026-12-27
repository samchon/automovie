import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/**
 * Whether a rule may name no single frame at some second and nobody takes that.
 *
 * Only a frame that is aimed or projected can be left open by its rule. It counts by itself and among
 * those of which another one is made.
 */
export function isUnheard(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
): boolean {
  if (frame.type !== "made") return false;
  const { rule, undecided, members } = frame;
  return (undecided === undefined &&
    (rule?.type === "aimed" || rule?.type === "projected")) ||
    members.some((member) => isUnheard(member.frame));
}
