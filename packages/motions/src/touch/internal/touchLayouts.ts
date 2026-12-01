import type {
  AutoMovieHumanSide,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import type { touchHold } from "./touchHold";

/*
 * Share a touch's fixed entry-layout decisions during one plan construction.
 * Each declared hand/target pair is evaluated here, in declaration order;
 * callers receive fresh scalar layout records.
 * Parameter hands: The at-most-two hand/target pairs this touch actually plans.
 * Parameter read: The layout calculation over this plan's fixed entry/body inputs.
 * Returns: The same layout reader with completed declared decisions shared.
 */
export function touchLayouts(
  hands: readonly (readonly [AutoMovieHumanSide, IAutoMovieMotionTarget])[],
  read: touchHold.Lay,
): touchHold.Lay {
  const completed: readonly ICompleted[] = hands.map(
    ([side, target]: readonly [
      AutoMovieHumanSide,
      IAutoMovieMotionTarget,
    ]): ICompleted => ({ side, target, laid: read(side, target) }),
  );
  return (
    side: AutoMovieHumanSide,
    target: IAutoMovieMotionTarget,
  ): touchHold.ILaid => {
    const found: ICompleted | undefined = completed.find(
      (one: ICompleted): boolean => one.side === side && one.target === target,
    );
    if (found === undefined) return read(side, target);
    return { ...found.laid };
  };
}

/*
 * One declared hand and target with the layout decided for them.
 */
interface ICompleted {
  side: AutoMovieHumanSide;
  target: IAutoMovieMotionTarget;
  laid: touchHold.ILaid;
}
