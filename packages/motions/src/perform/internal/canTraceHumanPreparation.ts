import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPerformance,
} from "@automovie/interface";

import { HUMAN_LEXICON } from "../../lexicon/internal/HUMAN_LEXICON";

/*
 * Shipped laws read the tracked performer paths. Registered rows use those
 * same paths when the registration is the shipped object itself. External
 * laws, layers and shared carries couple performers through state the reads do
 * not observe, so they use full preparation.
 *
 * Props are traced. A prop's frame reads its holder's displayed hand or bone
 * through the tracked person read, and the scans of what the placed actions do
 * to a prop (its grips, wears and mounts, its articulation drives, its
 * launches) report every performer whose action they take a span from
 * (`humanPreparationReads.performer`). A prop's own callbacks (`motion`,
 * `point`, `poseAt`, `articulate`, a track's travel) are handed only a second
 * and an articulation state, never the performance, so they read no performer.
 */
export function canTraceHumanPreparation(input: IPreparationInput): boolean {
  if (
    (input.sharedCarry?.length ?? 0) !== 0 ||
    Object.values(input.layers ?? {}).some((layers) => layers.length !== 0)
  )
    return false;
  if (input.laws === undefined || input.laws.length === 0) return true;
  const families: readonly (readonly IAutoMovieMotionHumanActionLaw<never>[])[] =
    Object.values(HUMAN_LEXICON);
  return input.laws.every(
    (law: IAutoMovieMotionHumanActionLaw<never>): boolean =>
      families.some((family): boolean => family.includes(law)),
  );
}

type IPreparationInput = Pick<
  IAutoMovieMotionHumanPerformance.IInput,
  "laws" | "layers" | "sharedCarry"
>;
