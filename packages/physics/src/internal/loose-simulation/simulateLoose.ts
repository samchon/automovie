import type {
  IAutoMovieStagedLoose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import { LOOSE } from "./LOOSE";
import { LOOSE_MEMORY_FORMAT } from "./LOOSE_MEMORY_FORMAT";
import { alignSpans } from "./alignSpans";
import { carryMatter } from "./carryMatter";
import { changeMesh } from "./changeMesh";
import { collectEvents } from "./collectEvents";
import { collectLoads } from "./collectLoads";
import { joinGrowth } from "./joinGrowth";
import { layLines } from "./layLines";
import { loseJoints } from "./loseJoints";
import { packMemory } from "./packMemory";
import { prepareLoose } from "./prepareLoose";
import { readLost } from "./readLost";
import { readMeshes } from "./readMeshes";
import { runLoose } from "./runLoose";
import { settleLoose } from "./settleLoose";
import { storeRigids } from "./storeRigids";
import { storeStates } from "./storeStates";
import { tellLags } from "./tellLags";
import { unpackMemory } from "./unpackMemory";

/** Step the loose parts of a request and write what was found, with everything that is wrong with it. */
export function simulateLoose(
  given: AutoMoviePhysicsLooseSimulation.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated, AutoMoviePhysicsLooseSimulation.ISimulated> {
  const report: IFindingReport = createFindingReport(LOOSE);
  const prepared: ILooseCase = prepareLoose(
    report,
    given,
    readMeshes(given.start),
  );
  // What came off before has no joint that could hold it.
  const whole: ILooseCase = loseJoints(
    prepared,
    readLost(prepared, given.start),
    prepared.props.interval.start,
  );
  const { props: { bodies, interval, start, most }, matters, carried } = whole;
  const undamped: readonly AutoMoviePhysicsLooseSimulation.IPart[] = [...matters, ...carried].flatMap(
    ({ part, declared: { damping } }) => (damping === undefined ? [part] : []),
  );
  const loose: IAutoMovieStagedLoose[][] = bodies.map(() => []);
  if (matters.length === 0 && whole.rigids.length === 0) {
    const still = carried.map((matter) =>
      carryMatter(whole, matter, new Float64Array(0)),
    );
    for (const [matter, { block }] of still.entries()) loose[carried[matter]!.index]!.push(block);
    return answerWith<AutoMoviePhysicsLooseSimulation.ISimulated>(
      {
        events: [],
        assumed: [],
        undamped,
        loads: [],
        pushed: [],
        pieces: storeRigids(whole, []),
        end: still.map(({ end }) => end),
        depth: 0,
        step: interval.end - interval.start,
        loose,
      },
      report.findings,
    );
  }

  const settles: boolean = start === "settled" || "type" in start;
  const budget: { left: number } = { left: most };
  const begun =
    start === "settled" || "type" in start
      ? {
          ...settleLoose(
            whole,
            budget,
            false,
            start === "settled" ? undefined : start.states,
          ),
          begins: false,
          fresh: { matters: new Set<number>(), groups: new Set<number>() },
        }
      : { ...unpackMemory(whole, start), rests: false };
  // Holds active at `interval.start` were already drawn shut during `settleLoose`;
  // keep them shut across `runLoose` instead of replaying their closing ramp from `interval.start`.
  const active: ILooseCase =
    settles &&
    whole.holds.some(
      (hold) =>
        hold.closes !== undefined &&
        hold.closes > 0 &&
        interval.start >= hold.during.start &&
        interval.start < hold.during.end &&
        interval.start < hold.during.start + hold.closes,
    )
      ? {
          ...whole,
          holds: whole.holds.map((hold) =>
            hold.closes !== undefined &&
            hold.closes > 0 &&
            interval.start >= hold.during.start &&
            interval.start < hold.during.end &&
            interval.start < hold.during.start + hold.closes
              ? { ...hold, during: { ...hold.during, start: -Infinity } }
              : hold,
          ),
        }
      : whole;
  const lines = layLines(active);
  const laid = lines && changeMesh(active, begun.state, lines, interval.start);
  const { one, spans, state } = runLoose(
    laid?.one ?? active,
    laid?.state ?? begun.state,
    begun.begins,
    budget,
    begun.fresh,
    begun.rests,
  );
  const frames: readonly ILooseFrame[] = spans.flat();
  tellLags(
    whole,
    frames.flatMap(({ steps }) => steps),
  );
  const aligned = alignSpans(spans);
  const end: readonly AutoMoviePhysicsLooseSimulation.IState[] = packMemory(
    one,
    state,
    interval.end,
  );
  // Whoever goes on from the stored end of a part finds there what its state keeps, which stands first in the list.
  const stored: readonly (readonly IAutoMovieStagedLoose[])[] = storeStates(one, aligned.spans, whole, joinGrowth(laid?.growth ?? null, aligned.growth))
    .map((blocks, matter) => blocks.map((block, number) => (number === blocks.length - 1 ? { ...block, ...endOf(end[matter]) } : block)));
  const still = carried.map((matter) => carryMatter(one, matter, state.rigids));
  const contacts = collectEvents(one, frames);
  for (const [matter, blocks] of stored.entries())
    for (const block of blocks) loose[one.matters[matter]!.index]!.push(block);
  for (const [matter, { block }] of still.entries()) loose[carried[matter]!.index]!.push(block);
  let depth = -Infinity;
  let step = Infinity;
  for (const frame of frames) {
    depth = Math.max(depth, frame.depth);
    step = Math.min(step, (frame.end - frame.start) / frame.count);
  }
  return answerWith<AutoMoviePhysicsLooseSimulation.ISimulated>(
    {
      ...contacts,
      undamped,
      loose,
      pieces: storeRigids(one, frames, contacts.events),
      ...collectLoads(one, frames),
      end: [...end, ...still.map(({ end }) => end)],
      depth,
      step,
    },
    report.findings,
  );
}

function endOf(
  { rest, memory }: AutoMoviePhysicsLooseSimulation.IState,
): Pick<IAutoMovieStagedLoose, "rest" | "memory"> {
  const branded: NonNullable<IAutoMovieStagedLoose["memory"]> = {
    format: LOOSE_MEMORY_FORMAT,
    data: memory,
  };
  return rest === null ? { memory: branded } : { rest, memory: branded };
}
