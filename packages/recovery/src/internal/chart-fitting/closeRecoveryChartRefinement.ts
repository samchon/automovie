import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartRefinementClosure,
  IAutoMovieRecoveryError,
} from "../contracts";

import { settleRecoveryInput } from "../operation-settings/settleRecoveryInput";
import { prepareRecoveryChartPartition } from "./prepareRecoveryChartPartition";

/**
 * Split a unit-square rectangular leaf and propagate opposite interface
 * endpoints until every shared interval is nested or disjoint.
 */
export function closeRecoveryChartRefinement(
  input: IAutoMovieRecoveryChartRefinementClosure.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartRefinementClosure.IResult, IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryChartRefinementClosure.IResult | null> {
  return settleRecoveryInput(input, ["maxLeaves"], close);
}

function close(
  input: IAutoMovieRecoveryChartRefinementClosure.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartRefinementClosure.IResult, IAutoMovieRecoveryError.IAdmission, null> {
  const prepared = prepareRecoveryChartPartition(input);
  if (!prepared.success) return prepared;
  const closed = prepared.value.close(input.request);
  if (!closed.success) return closed;
  const splits = closed.value;
  return {
    success: true,
    value: {
      leaves: [...prepared.value.leaves.values()].sort((a, b): number =>
        AutoMovieGeometryText.compareCodeUnits(a.id, b.id),
      ),
      splits,
      diagnostics: [
        `Private interface closure applied ${splits.length - 1} propagated splits after one requested split; exact rectangle coverage and opposed laminar intervals checked`,
        "Coefficient C0 constraints, field prolongation, added degrees of freedom and source correspondence require separate consumer validation",
      ],
    },
  };
}
