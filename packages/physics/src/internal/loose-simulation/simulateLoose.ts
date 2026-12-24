import type { IAutoMovieStagedLoose, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { answerWith } from "../findings/answerWith";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseMatter } from "./ILooseMatter";
import { LOOSE } from "./LOOSE";
import { collectEvents } from "./collectEvents";
import { collectLoads } from "./collectLoads";
import { namePart } from "./namePart";
import { packMemory } from "./packMemory";
import { prepareLoose } from "./prepareLoose";
import { runLoose } from "./runLoose";
import { settleLoose } from "./settleLoose";
import { storeRigids } from "./storeRigids";
import { storeStates } from "./storeStates";
import { unpackMemory } from "./unpackMemory";

/** Step the loose parts of a request and write what was found. */
export function simulateLoose(props: AutoMoviePhysicsLooseSimulation.IProps): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated, AutoMoviePhysicsLooseSimulation.ISimulated | null> {
  const { bodies, interval, start, most } = props;
  const prepared = prepareLoose(props, null);
  if (!prepared.success) return prepared;
  const one = prepared.value;
  // @todo Move these by small steps.
  if (one.sweeps) {
    const other: ILooseMatter | undefined = one.matters.find(({ declared }) => declared.type !== "cord");
    const change = props.changes.find(({ type }) => type !== "shape");
    const hold = one.holds.find(({ a, b }) => a.site !== null || b.site !== null);
    return refuseInfluence(LOOSE, "unsupported", other ? [other.part.body, other.part.loose!] : change ? change.statement : hold!.statement,
      "cords, free bodies and loose joints, uncut and held at points",
      other ? `${namePart(other.part)} is a ${other.declared.type}, which is not moved here yet.`
        : change ? `Change ${change.statement} cuts a loose part, which is not cut here yet.` : `Relation ${hold!.statement} holds the attitude of a place on a loose part, which is not held here yet.`,
      "Leave it out, or let something lead it.");
  }
  const budget: { left: number } = { left: most };
  const begun = start === "settled" ? settleLoose(one, budget) : unpackMemory(one, start);
  if (!begun.success) return begun;
  const run = runLoose(one, begun.value, start !== "settled" && start.every(({ memory }) => memory.length === 0), budget);
  if (!run.success) return run;

  const { spans, state, told } = run.value;
  const frames: readonly ILooseFrame[] = spans.flat();
  const stored: readonly (readonly IAutoMovieStagedLoose[])[] = storeStates(one, spans);
  const { events, assumed } = collectEvents(one, frames);
  return answerWith<AutoMoviePhysicsLooseSimulation.ISimulated>({
    events, assumed, undamped: one.matters.flatMap(({ part, declared: { damping } }) => (damping === undefined ? [part] : [])),
    loose: bodies.map((_, index) => stored.filter((_blocks, cord) => one.cords[cord].index === index).flat()),
    pieces: storeRigids(one, frames),
    loads: collectLoads(one, frames),
    end: packMemory(one, state, interval.end),
    depth: Math.max(...frames.map(({ depth }) => depth)),
    step: Math.min(...frames.map(({ start: from, end, count }) => (end - from) / count)),
  }, told);
}
