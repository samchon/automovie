import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFinding } from "../findings/IFinding";
import type { IFindingReport } from "../findings/IFindingReport";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { createState } from "./createState";
import { layBases } from "./layBases";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readBase } from "./readBase";
import { turnLaps } from "./turnLaps";
import { turnMarks } from "./turnMarks";

/**
 * Prepare the contact checks at the start of a loose request, without settling it.
 *
 * Only a single unpinned sheet in the world frame with a fixed contact topology
 * can replace its initial positions. Its new pose also defines the distances
 * between neighbours without strain. No masses or elastic forces enter this read.
 */
export function prepareOverlaps(
  given: AutoMoviePhysicsLooseSimulation.IProps,
): (pose?: Float64Array) => readonly IFinding[] {
  const prepared: ILooseCase = prepareLoose(
    createFindingReport(LOOSE),
    given,
    [],
  );
  const { start, end } = given.interval;
  const state: ILooseState = createState(
    prepared,
    layStart(prepared, start),
    start,
    readBase(prepared, layBases(prepared, start), start),
  );
  const span: ILooseSpan = prepareSpan(prepared, start, end, state);
  return (pose) => {
    const report: IFindingReport = prepared.report.open();
    const one: ILooseCase = { ...prepared, report, rest: pose ?? prepared.rest };
    const current: ILooseState = pose
      ? { ...state, places: pose, before: pose, rest: pose }
      : state;
    turnMarks(one, span, current, start, true);
    turnLaps(one, span, current, start, true);
    return report.findings;
  };
}
