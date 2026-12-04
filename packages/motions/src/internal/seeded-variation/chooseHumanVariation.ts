import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Select a legal authored choice using the occurrence seed. */
export function chooseHumanVariation(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanVariation.IChoice,
): IAutoMovieMotionHumanVariation.IQuantified {
  if (
    props.options.length === 0 ||
    props.options.some(
      (o: IAutoMovieMotionHumanVariation.IOption): boolean => !(o.weight > 0),
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "options",
      value: props.options.length,
      reason: "a choice needs at least one option, each with a positive weight",
      fix: "give the options positive weights",
    });
  const total: number = props.options.reduce(
    (sum: number, o: IAutoMovieMotionHumanVariation.IOption): number =>
      sum + o.weight,
    0,
  );
  const u: number =
    context.random(`variation/${props.key}/choice`).float(0) * total;
  // The first option whose running weight passes the draw; the last when
  // rounding leaves the draw at the total.
  let below: number = 0;
  let picked: IAutoMovieMotionHumanVariation.IOption =
    props.options[props.options.length - 1]!;
  for (const option of props.options) {
    below += option.weight;
    if (u < below) {
      picked = option;
      break;
    }
  }
  return {
    value: picked.value,
    use: { key: props.key, value: picked.value, source: props.source },
  };
}
