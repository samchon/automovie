import type { IAutoMovieStagedLoose, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseFrame } from "./ILooseFrame";
import { collectEvents } from "./collectEvents";
import { collectLoads } from "./collectLoads";
import { packMemory } from "./packMemory";
import { prepareLoose } from "./prepareLoose";
import { runLoose } from "./runLoose";
import { settleLoose } from "./settleLoose";
import { storeRigids } from "./storeRigids";
import { storeStates } from "./storeStates";
import { unpackMemory } from "./unpackMemory";

/** Step the loose parts of a request and write what was found. */
export function simulateLoose(props: AutoMoviePhysicsLooseSimulation.IProps): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated> {
  const { bodies, interval, start, most } = props;
  const prepared = prepareLoose(props);
  if (!prepared.success) return prepared;
  const one = prepared.value;
  const budget: { left: number } = { left: most };
  const begun = start === "settled" ? settleLoose(one, budget) : unpackMemory(one, start);
  if (!begun.success) return begun;
  const run = runLoose(one, begun.value, start !== "settled" && start.every(({ memory }) => memory.length === 0), budget);
  if (!run.success) return run;

  const spans: readonly (readonly ILooseFrame[])[] = run.value;
  const frames: readonly ILooseFrame[] = spans.flat();
  const stored: readonly (readonly IAutoMovieStagedLoose[])[] = storeStates(one, spans);
  const { events, assumed } = collectEvents(one, frames);
  return {
    success: true,
    value: {
      events, assumed,
      loose: bodies.map((_, index) => stored.filter((_blocks, cord) => one.cords[cord].index === index).flat()),
      pieces: storeRigids(one, frames),
      loads: collectLoads(one, frames),
      end: packMemory(one, frames[frames.length - 1].state, interval.end),
      depth: Math.max(...frames.map(({ depth }) => depth)),
      step: Math.min(...frames.map(({ start: from, end, count }) => (end - from) / count)),
    },
  };
}
