import type { IAutoMovieStagedLoose, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import { LOOSE } from "./LOOSE";
import { carryMatter } from "./carryMatter";
import { collectEvents } from "./collectEvents";
import { collectLoads } from "./collectLoads";
import { packMemory } from "./packMemory";
import { prepareLoose } from "./prepareLoose";
import { runLoose } from "./runLoose";
import { settleLoose } from "./settleLoose";
import { storeRigids } from "./storeRigids";
import { storeStates } from "./storeStates";
import { unpackMemory } from "./unpackMemory";

/** Step the loose parts of a request and write what was found, with everything that is wrong with it. */
export function simulateLoose(given: AutoMoviePhysicsLooseSimulation.IProps): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated, AutoMoviePhysicsLooseSimulation.ISimulated> {
  const report: IFindingReport = createFindingReport(LOOSE);
  const one: ILooseCase = prepareLoose(report, given);
  const { props: { bodies, interval, start, most }, matters, carried } = one;
  const undamped: readonly AutoMoviePhysicsLooseSimulation.IPart[] = [...matters, ...carried].flatMap(({ part, declared: { damping } }) => (damping === undefined ? [part] : []));
  if (one.cords.length === 0 && one.rigids.length === 0) {
    const still = carried.map((matter) => carryMatter(one, matter, new Float64Array(0)));
    return answerWith<AutoMoviePhysicsLooseSimulation.ISimulated>({
      events: [], assumed: [], undamped, loads: [], pieces: storeRigids(one, []), end: still.map(({ end }) => end), depth: 0, step: interval.end - interval.start,
      loose: bodies.map((_, index) => still.filter((_one, matter) => carried[matter].index === index).map(({ block }) => block)),
    }, report.findings);
  }

  const budget: { left: number } = { left: most };
  const begun = start === "settled" ? { state: settleLoose(one, budget), begins: false } : unpackMemory(one, start);
  const { spans, state } = runLoose(one, begun.state, begun.begins, budget);
  const frames: readonly ILooseFrame[] = spans.flat();
  const stored: readonly (readonly IAutoMovieStagedLoose[])[] = storeStates(one, spans);
  const still = carried.map((matter) => carryMatter(one, matter, state.rigids));
  return answerWith<AutoMoviePhysicsLooseSimulation.ISimulated>({
    ...collectEvents(one, frames), undamped,
    loose: bodies.map((_, index) => [
      ...stored.filter((_blocks, cord) => one.cords[cord].index === index).flat(), ...still.filter((_one, matter) => carried[matter].index === index).map(({ block }) => block),
    ]),
    pieces: storeRigids(one, frames),
    loads: collectLoads(one, frames),
    end: [...packMemory(one, state, interval.end), ...still.map(({ end }) => end)],
    depth: Math.max(...frames.map(({ depth }) => depth)),
    step: Math.min(...frames.map(({ start: from, end, count }) => (end - from) / count)),
  }, report.findings);
}
