import type { IAutoMovieRigLoose, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseFollowing } from "../../services/AutoMoviePhysicsLooseFollowing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseLag } from "./ILooseLag";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { beginLag } from "./beginLag";
import { carryMatter } from "./carryMatter";
import { endBase } from "./endBase";
import { isHeld } from "./isHeld";
import { keepOut } from "./keepOut";
import { lagFrame } from "./lagFrame";
import { listFrames } from "./listFrames";
import { listKnownSeconds } from "./listKnownSeconds";
import { packMemory } from "./packMemory";
import { prepareLag } from "./prepareLag";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { readMeshes } from "./readMeshes";
import { storeStates } from "./storeStates";

/** Let the loose parts of a request follow what holds them, and write their movement as a simulation does. */
export function followLoose(
  given: AutoMoviePhysicsLooseFollowing.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated, AutoMoviePhysicsLooseSimulation.ISimulated> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsLooseFollowing.follow",
  );
  const bodies: readonly AutoMoviePhysicsLooseSimulation.IBody[] = given.bodies.map(
    (own) => {
      const { body, rig, loose } = own;
      const joints: readonly number[] = loose.filter((part) => rig.rig.loose?.[part]?.type === "joints");
      if (joints.length > 0)
        report.tell("unsupported", [body, ...joints], "loose parts that are made of points", `Loose parts ${joints.join(", ")} of body ${body} are made of joints, which follow nothing. They are left out.`, "Let them be simulated.");
      return {
        ...own,
        loose: loose.filter((part) => !joints.includes(part)),
        shape: [],
        rig: { ...rig, rig: { ...rig.rig, loose: rig.rig.loose?.map(standAsLaid) } },
      };
    },
  );
  const one: ILooseCase = prepareLoose(
    report,
    { ...given, bodies, holds: [], most: Infinity },
    readMeshes(given.start),
  );
  const { interval } = one.props;
  const lag: ILooseLag = prepareLag(one);
  const seconds: readonly number[] = listKnownSeconds(one);
  const spans: ILooseFrame[][] = [];
  const [[from, to]] = listFrames(interval.start, interval.end);
  const begun = beginLag(one, lag, given.start, to - from);
  let state: ILooseState = begun.state;
  for (const [number, end] of seconds.slice(1).entries()) {
    const start: number = seconds[number];
    const span: ILooseSpan = prepareSpan(one, start, end, state);
    const pairs: readonly ILoosePair[] = [...span.pairs, ...(span.meshes?.pairs ?? [])].filter(
      ({ points, rule }) => points.length === 1 && rule.kind !== "passes",
    );
    // What overlaps before anything has moved was laid so.
    if (number === 0 && !begun.goesOn)
      state = { ...state, sunk: keepOut(one, pairs, state.places.slice(), start, null).sunk };
    else if (number === 0 && begun.freshMatters.size > 0) {
      const freshPairs: readonly ILoosePair[] = pairs.filter(({ cord }) => begun.freshMatters.has(cord));
      if (freshPairs.length > 0) {
        const kept: Float64Array = keepOut(one, freshPairs, state.places.slice(), start, null).sunk;
        const sunk: Float64Array = state.sunk.slice();
        for (const { slot } of freshPairs) sunk[slot] = kept[slot];
        state = { ...state, sunk };
      }
    }
    const frames: ILooseFrame[] = [];
    for (const [first, last] of listFrames(start, end)) {
      const frame: ILooseFrame = lagFrame(one, span, lag, pairs, state, first, last);
      frames.push(frame);
      ({ state } = frame);
    }
    spans.push(frames);
    state = { ...state, bases: endBase(one, state.bases, end) };
  }
  const still = one.carried.map((matter) =>
    carryMatter(one, matter, state.rigids),
  );
  const end = packMemory(one, state, interval.end);
  const stored = storeStates(one, spans, one, null).map((blocks, matter) => blocks.map((
    block,
    number,
  ) => (number < blocks.length - 1
    ? block
    : { ...block, memory: end[matter].memory, ...(end[matter].rest ? { rest: end[matter].rest } : {}) })));
  return answerWith<AutoMoviePhysicsLooseSimulation.ISimulated>(
    {
      loose: bodies.map((_, index) => [
        ...stored.filter((_blocks, matter) => one.matters[matter].index === index).flat(),
        ...still.filter((_one, matter) => one.carried[matter].index === index).map(
          ({ block }) => block,
        ),
      ]),
      pieces: [],
      loads: [],
      pushed: [],
      events: [],
      end: [...end, ...still.map((own) => own.end)],
      depth: Math.max(...spans.flat().map(({ depth }) => depth)),
      step: Math.min(...spans.flat().map((frame) => frame.end - frame.start)),
      assumed: [],
      undamped: [],
    },
    report.findings,
  );
}

/** Let a part that nothing holds stand in the shape in which its rig lays it. No strain counts in it. */
function standAsLaid(part: IAutoMovieRigLoose): IAutoMovieRigLoose {
  return part.type !== "joints" && part.begin?.length === part.rest.length && !isHeld(part)
    ? { ...part, rest: part.begin }
    : part;
}
