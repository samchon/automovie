import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { isKnownSecond } from "./isKnownSecond";
import { loseJoints } from "./loseJoints";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readLost } from "./readLost";
import { readMeshes } from "./readMeshes";
import { settleLoose } from "./settleLoose";
import { turnMarks } from "./turnMarks";

/**
 * Settle a loose request directly to its static rest places without playing a
 * post-settle trajectory interval.
 *
 * Used by rest-only consumers such as garment fitting that read only the final
 * settled particle positions and findings. Preserves post-settle overlap and
 * conflict checks at `interval.start`.
 */
export function settleLooseRest(
  given: AutoMoviePhysicsLooseSimulation.IProps,
): IAutoMovieStagingResult<Float64Array, Float64Array> {
  const report: IFindingReport = createFindingReport(LOOSE);
  const prepared: ILooseCase = prepareLoose(
    report,
    given,
    readMeshes(given.start),
  );
  const whole: ILooseCase = loseJoints(
    prepared,
    readLost(prepared, given.start),
    prepared.props.interval.start,
  );
  if (whole.matters.length === 0)
    return answerWith<Float64Array>(new Float64Array(0), report.findings);
  const budget: { left: number } = { left: whole.props.most };
  const settled: ILooseState = settleLoose(whole, budget, true).state;
  const start: number = whole.props.interval.start;
  if (isKnownSecond(whole, start)) {
    const span = prepareSpan(whole, start, whole.props.interval.end, settled);
    turnMarks(whole, span, settled, start, false);
  }
  const own = whole.matters[0]!;
  const places: Float64Array = settled.places
    .subarray(3 * own.first, 3 * (own.first + own.count))
    .slice();
  return answerWith<Float64Array>(places, report.findings);
}
