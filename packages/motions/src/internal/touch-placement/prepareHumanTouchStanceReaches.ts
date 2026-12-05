import { prepareAttemptHumanTouchStance } from "./prepareAttemptHumanTouchStance";

/**
 * Whether one candidate passes Algorithm 1's try (Vahrenkamp et al. 2013,
 * §V), for a law whose own search asks a yes or no of each place it tries.
 * Parameter reach: The check of one candidate.
 * Returns: The reader, from the candidate, of true when the check passes,
 * false on a reach refusal.
 */
export function prepareHumanTouchStanceReaches<Candidate, Stance>(
  reach: (candidate: Candidate) => Stance,
): (candidate: Candidate) => boolean {
  const attempt: ReturnType<
    typeof prepareAttemptHumanTouchStance<Candidate, Stance>
  > = prepareAttemptHumanTouchStance(reach);
  return (candidate: Candidate): boolean => attempt(candidate) !== undefined;
}
