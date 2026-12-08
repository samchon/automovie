import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The wearable's `wear` socket, or the refusal naming the contacts it does
 * declare.
 */
export function socketOf(prop: IAutoMovieMotionHumanProp): IAutoMovieAffordance {
  const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const wear: IAutoMovieAffordance | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === "wear",
  );
  if (wear === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: prop.subject,
      feasible: {
        kind: "alternatives",
        values: affordances.map((a: IAutoMovieAffordance): string => a.id),
      },
      reason: `${prop.subject} declares no wear socket to put on by`,
      fix: "dress in a wearable that declares where it is worn, as AutoMovieArchetypeWearable.create does",
    });
  return wear;
}
