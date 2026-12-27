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
 * Tell what overlaps where the loose parts of a request are laid, without moving anything.
 *
 * It is what a run of the request would tell at its first second.
 */
export function findOverlaps(
  given: AutoMoviePhysicsLooseSimulation.IProps,
): readonly IFinding[] {
  const prepared: ILooseCase = prepareLoose(
    createFindingReport(LOOSE),
    given,
    [],
  );
  const { start, end } = given.interval;
  const report: IFindingReport = prepared.report.open();
  const one: ILooseCase = { ...prepared, report };
  const state: ILooseState = createState(
    prepared,
    layStart(prepared, start),
    start,
    readBase(prepared, layBases(prepared, start), start),
  );
  const span: ILooseSpan = prepareSpan(prepared, start, end, state);
  turnMarks(one, span, state, start, true);
  turnLaps(one, span, state, start, true);
  return report.findings;
}
