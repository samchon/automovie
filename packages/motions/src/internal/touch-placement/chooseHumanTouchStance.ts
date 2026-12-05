import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanTouchStanceChoice } from "./IHumanTouchStanceChoice";
import { prepareHumanTouchStanceReached } from "./prepareHumanTouchStanceReached";

/**
 * Choose among a law's stances, steps, strategies or grips as Algorithm 1 of
 * Vahrenkamp, Asfour and Dillmann 2013 ("Robot placement based on
 * reachability inversion", ICRA, pp. 1970-1975, §V) tests base poses: each
 * pose is tried by solving the arm's inverse kinematics and checking the
 * solution for collision, and the first that passes is returned. The poses
 * tried here are the candidates the law declares, in its order (laws,
 * effector-goals.md, "a declared alternative that reaches"); no
 * reachability map is built or sampled. A candidate's check (`reach`) is
 * the law's own reach and
 * clearance, and a reach refusal it raises is a failed try; the first passing
 * candidate is the choice, and the candidates after it are not tried. A
 * refusal of another kind, or any other error, propagates.
 * Parameter props: The candidates in the law's order and the check of one.
 * Returns: The first candidate's stance that reaches.
 * When no candidate reaches: the first candidate's
 * refusal, its reason followed by every other candidate's.
 */
export function chooseHumanTouchStance<Candidate, Stance>(
  props: IHumanTouchStanceChoice<Candidate, Stance>,
): Stance {
  const reached: ReturnType<
    typeof prepareHumanTouchStanceReached<Candidate, Stance>
  > = prepareHumanTouchStanceReached(props.reach);
  const refused: AutoMovieMotionHumanRefusal[] = [];
  for (const candidate of props.candidates) {
    const tried: ReturnType<typeof reached> = reached(candidate);
    if (tried.stance !== undefined) return tried.stance;
    if (tried.refused !== undefined) refused.push(tried.refused);
  }
  const first: AutoMovieMotionHumanRefusal | undefined = refused[0];
  if (first === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "candidates",
      value: 0,
      reason: "a stance is chosen among at least one candidate",
      fix: "declare the law's candidate stances",
    });
  return humanTouchStanceRefuse(first, refused);
}

/**
 * The refusal of a choice none of whose candidates reaches: the first
 * candidate's facts, its reason followed by the others'.
 */
function humanTouchStanceRefuse(
  first: AutoMovieMotionHumanRefusal,
  all: readonly AutoMovieMotionHumanRefusal[],
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: first.kind,
    axis: first.axis,
    value: first.value,
    feasible: first.feasible,
    reason:
      all.length === 1
        ? first.reason
        : `${first.reason}; no other candidate reaches: ${all
            .slice(1)
            .map((other: AutoMovieMotionHumanRefusal): string => other.reason)
            .join("; ")}`,
    fix: first.fix,
  });
}
