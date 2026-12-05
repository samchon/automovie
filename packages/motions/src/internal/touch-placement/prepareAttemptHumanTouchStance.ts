import { prepareHumanTouchStanceReached } from "./prepareHumanTouchStanceReached";

/**
 * Algorithm 1's try of one pose (Vahrenkamp et al. 2013, §V): the candidate's
 * stance when its check passes, nothing when it refuses the reach, for a law
 * whose later candidates build on whether this one reached.
 * Parameter reach: The check of one candidate.
 * Returns: The reader, at a candidate, of the stance, or undefined on a reach
 * refusal. A refusal of any other kind, as raised.
 */
export function prepareAttemptHumanTouchStance<Candidate, Stance>(
  reach: (candidate: Candidate) => Stance,
): (candidate: Candidate) => Stance | undefined {
  const reached: ReturnType<
    typeof prepareHumanTouchStanceReached<Candidate, Stance>
  > = prepareHumanTouchStanceReached(reach);
  return (candidate: Candidate): Stance | undefined =>
    reached(candidate).stance;
}
