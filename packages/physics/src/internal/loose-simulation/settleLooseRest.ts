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
 *
 * @param tieLength Whether sheet ties preserve the original separation or draw the surfaces into contact.
 * @returns The places with their findings, and whether they are known to be the rest.
 */
export function settleLooseRest(
  given: AutoMoviePhysicsLooseSimulation.IProps,
  tieLength: "rest" | "contact" = "rest",
): IAutoMovieStagingResult<Float64Array, Float64Array> & { readonly rests: boolean } {
  const report: IFindingReport = createFindingReport(LOOSE);
  const prepared: ILooseCase = prepareLoose(
    report,
    given,
    readMeshes(given.start),
    tieLength,
  );
  const whole: ILooseCase = loseJoints(
    prepared,
    readLost(prepared, given.start),
    prepared.props.interval.start,
  );
  if (whole.matters.length === 0)
    return { ...answerWith<Float64Array>(new Float64Array(0), report.findings), rests: false };
  const budget: { left: number } = { left: whole.props.most };
  const initialStates: readonly AutoMoviePhysicsLooseSimulation.IState[] | undefined =
    whole.props.start === "settled"
      ? undefined
      : "type" in whole.props.start
        ? whole.props.start.states
        : undefined;
  const { state: settled, rests }: { readonly state: ILooseState; readonly rests: boolean } = settleLoose(
    whole,
    budget,
    true,
    initialStates,
  );
  const start: number = whole.props.interval.start;
  if (isKnownSecond(whole, start)) {
    const span = prepareSpan(whole, start, whole.props.interval.end, settled);
    turnMarks(whole, span, settled, start, false);
  }
  const own = whole.matters[0]!;
  const places: Float64Array = settled.places
    .subarray(3 * own.first, 3 * (own.first + own.count))
    .slice();
  return { ...answerWith<Float64Array>(places, report.findings), rests };
}
