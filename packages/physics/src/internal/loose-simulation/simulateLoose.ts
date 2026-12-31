import type {
  IAutoMovieStagedLoose,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseResponse } from "./ILooseResponse";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { LOOSE } from "./LOOSE";
import { LOOSE_MEMORY_FORMAT } from "./LOOSE_MEMORY_FORMAT";
import { POINT_FIT_SHARE } from "./POINT_FIT_SHARE";
import { alignSpans } from "./alignSpans";
import { boundLooseResponse } from "./boundLooseResponse";
import type { boundPairReaction } from "./boundPairReaction";
import { carryMatter } from "./carryMatter";
import { changeMesh } from "./changeMesh";
import { collectEvents } from "./collectEvents";
import { collectLoads } from "./collectLoads";
import { joinGrowth } from "./joinGrowth";
import { layLines } from "./layLines";
import { loseJoints } from "./loseJoints";
import { packMemory } from "./packMemory";
import { prepareLoose } from "./prepareLoose";
import { prepareRootReads } from "./prepareRootReads";
import { readLost } from "./readLost";
import { readMeshes } from "./readMeshes";
import { runLoose } from "./runLoose";
import { settleLoose } from "./settleLoose";
import { storeRigids } from "./storeRigids";
import { storeStates } from "./storeStates";
import { tellContactFit } from "./tellContactFit";
import { tellImpulseDrift } from "./tellImpulseDrift";
import { tellLags } from "./tellLags";
import { tellMassDrift } from "./tellMassDrift";
import { unpackMemory } from "./unpackMemory";
import { withLooseWorkspace } from "./withLooseWorkspace";

/** Step the loose parts of a request and write what was found, with everything that is wrong with it. */
export function simulateLoose(
  given: AutoMoviePhysicsLooseSimulation.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated, AutoMoviePhysicsLooseSimulation.ISimulated> {
  return withLooseWorkspace(work, (storage) => solve(given, storage));
}

/** Numeric data shared by preparation, span solves and the final comparisons. */
function solve(
  given: AutoMoviePhysicsLooseSimulation.IProps,
  storage: ILooseWorkspace | undefined,
): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated, AutoMoviePhysicsLooseSimulation.ISimulated> {
  const report: IFindingReport = createFindingReport(LOOSE);
  const prepared: ILooseCase = prepareLoose(
    report,
    given,
    readMeshes(given.start),
    "rest",
    storage,
  );
  // What came off before has no joint that could hold it.
  const whole: ILooseCase = loseJoints(
    storage ? { ...prepared, work: storage.work, storage } : prepared,
    readLost(prepared, given.start),
    prepared.props.interval.start,
  );
  const { props: { bodies, interval, start, most }, matters, carried } = whole;
  const undamped: readonly AutoMoviePhysicsLooseSimulation.IPart[] = [...matters, ...carried].flatMap(
    ({ part, declared: { damping } }) => (damping === undefined ? [part] : []),
  );
  const loose: IAutoMovieStagedLoose[][] = bodies.map(() => []);
  if (matters.length === 0 && whole.rigids.length === 0) {
    const rootOf = prepareRootReads(whole, new Float64Array(0), interval.end, "left");
    const still = carried.map((matter) => carryMatter(whole, matter, rootOf));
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
  const responses: ILooseResponse[] = [];
  const { one, spans, state } = runLoose(
    laid?.one ?? active,
    laid?.state ?? begun.state,
    begun.begins,
    budget,
    begun.fresh,
    begun.rests,
    responses,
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
  const rootOf = prepareRootReads(one, state.rigids, one.props.interval.end, "left");
  const still = carried.map((matter) => carryMatter(one, matter, rootOf));
  const contacts = withLooseWorkspace(one.work, (scratch) => collectEvents(one, frames, scratch));
  const allowed: number = POINT_FIT_SHARE * one.distance;
  for (const [matter, blocks] of stored.entries()) {
    const { index, part } = one.matters[matter]!;
    let error: number = 0;
    for (const block of blocks) {
      loose[index]!.push(block);
      error = Math.max(error, block.error);
    }
    if (!(error <= allowed))
      report.tell(
        "undecided",
        [part.body, part.loose!, error],
        `point tracks within ${allowed} metres of the computed motion`,
        `Even with the original steps, storing part ${part.loose} of body ${part.body} in Float32 gives an error bound of ${error} metres.`,
        "Keep the motion closer to the origin of its storage frame.",
      );
  }
  for (const [matter, { block }] of still.entries()) loose[carried[matter]!.index]!.push(block);
  const pieces = storeRigids(one, frames, contacts.events);
  for (const response of responses) {
    const { second, drift } = response;
    let fraction: number | undefined;
    let limit: ReturnType<typeof boundPairReaction> | undefined;
    let unresolved: number | undefined;
    let worst: number = -1, impact: number | undefined;
    for (const [number, { gap }] of drift) {
      const { body, link } = one.rigids[number];
      const key = `flight-transition/${body}/${link}`;
      if (report.knows(key)) continue;
      if (fraction === undefined) {
        fraction = boundLooseResponse(one, response, pieces, contacts.events.length
          ? (bound) => { limit = bound; }
          : undefined);
        // An event can disappear. Compare each published impulse with
        // the full possible interval reaction, including a zero impulse.
        for (const event of contacts.events) {
          if (event.kind !== "impact" || event.second < second ||
              event.a.loose !== null || !event.b || event.b.loose !== null) continue;
          one.work?.debit("operations");
          const { x, y, z } = event.impulse;
          const possible = limit?.(event.a, event.b) ?? Infinity;
          const error = upperSum(upperHypot3(x, y, z), possible);
          if (error === Infinity) {
            unresolved ??= event.second;
            continue;
          }
          if (error > worst) {
            worst = error;
            impact = event.second;
          }
        }
      }
      if (fraction <= 1 && impact === undefined && unresolved === undefined) break;
      report.once(key);
      const finite = fraction < Infinity;
      report.tell(
        "undecided",
          [body, link, second, gap.place, gap.turn, gap.speed, gap.turning,
            ...(finite ? [interval.end, fraction] : []),
            ...(impact !== undefined && worst < Infinity ? [impact, worst] : [])],
          "bounded movement error and resolved impacts through the change of motion",
        `For link ${link} of body ${body} at the change of motion at second ${second}, ` +
          (finite ? `the passive response bound through second ${interval.end} reaches ${fraction} times the requested tolerance.`
              : "the incoming errors cannot be bounded through the coupled response.") +
          (impact === undefined ? "" :
            ` The largest bounded pair impulse error is at most ${worst} N s at second ${impact}.`) +
          (unresolved === undefined ? "" :
            ` A pair impulse at second ${unresolved} remains undecided. Opposing reactions or unbounded work can prevent separation.`) +
          (impact === undefined && unresolved === undefined ? "" : " Impact timing remains undecided."),
        "Check the contact laws, work from supports and the incoming position and speed errors.",
        [],
        "warning",
      );
    }
    // A successful comparison covers every body through the last curve.
    if (fraction !== undefined && fraction <= 1) break;
  }
  const reactions = tellImpulseDrift(whole, frames, begun.state.rigidsBefore);
  tellContactFit(one, frames, stored, pieces, begun.state.swingErrors, reactions);
  tellMassDrift(whole, frames);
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
      pieces,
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
