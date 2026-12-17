import type { ICandidate } from "../body-kinematics/prepare-human-grasp-search/ICandidate";
import type { IFitted } from "../body-kinematics/prepare-human-grasp-search/IFitted";
import type { IHumanGraspPlacement } from "../grasp/IHumanGraspPlacement";

/** Rank material placements at one stance, fitting each arm at most once. */
export function* rankPutDownHeadings(
  choices: readonly IHumanGraspPlacement[],
  fit: (placement: IHumanGraspPlacement) => IFitted,
): Generator<ICandidate, void> {
  if (choices.length === 0) return;
  function candidate(placement: IHumanGraspPlacement): ICandidate {
    const grasp: IFitted = fit(placement);
    return { ...placement, grasp, floor: grasp.miss + placement.preference };
  }
  const first: IHumanGraspPlacement = choices.reduce(
    (a: IHumanGraspPlacement, b: IHumanGraspPlacement): IHumanGraspPlacement =>
      a.preference <= b.preference ? a : b,
  );
  const leading: ICandidate = candidate(first);
  // The nonnegative miss makes preference a lower bound. Equality must
  // still go through the stable sort in the original heading order.
  const leads: boolean = choices.every(
    (choice: IHumanGraspPlacement): boolean =>
      choice === first || leading.floor < choice.preference,
  );
  if (leads) yield leading;
  const rest: ICandidate[] = [];
  for (const choice of choices)
    if (choice !== first) rest.push(candidate(choice));
    else if (!leads) rest.push(leading);
  yield* rest.sort((a: ICandidate, b: ICandidate): number => a.floor - b.floor);
}
