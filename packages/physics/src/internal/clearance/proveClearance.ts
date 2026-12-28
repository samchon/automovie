import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearanceFinding } from "./IClearanceFinding";
import type { IClearanceGrounds } from "./IClearanceGrounds";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceWalk } from "./IClearanceWalk";
import { clearanceFault } from "./clearanceFault";
import { clearanceFinding } from "./clearanceFinding";
import { joinUnproven } from "./joinUnproven";
import { prepareChangingShapes } from "./prepareChangingShapes";
import { proofFault } from "./proofFault";
import { proveOverBox } from "./proveOverBox";
import { proveOverTime } from "./proveOverTime";
import { walkToCommonLink } from "./walkToCommonLink";

/**
 * Fixed-metre fallback slack (`0.001 m`, Drake `MultibodyPlantConfig::penetration_allowance`
 * per `dynamics/SKILL.md#contact-and-clearance`) substituted only when the caller
 * provides a slack that is not above 0, always reported via a `"range"` finding.
 */
const SLACK: number = 0.001;

/**
 * Dimensionless fallback parameter-resolution share (`2^-20`, 20 binary halvings
 * of the domain span) substituted only when the caller omits or invalidates a
 * parameter resolution, always reported via a `"range"` finding. Rescales
 * linearly with the caller's domain width.
 */
const RESOLUTION: number = 1 / 1_048_576;

/**
 * Prove each pair over the domain.
 *
 * A request that cannot be met as it stands is answered for the nearest one, and the
 * difference is told. A pair that names no link is untested. Exhausting `props.most`
 * returns `type: "undecided"` with the unproven `spans` and a `reason` naming the
 * spent pose budget.
 */
export function proveClearance(
  { bodies, partOf, workspace }: IClearanceGrounds,
  asked: AutoMoviePhysicsClearanceProof.IAsked,
): IAutoMovieStagingResult<readonly AutoMoviePhysicsClearanceProof.IAnswer[], readonly AutoMoviePhysicsClearanceProof.IAnswer[]> {
  const { pairs } = asked;
  const { faults: broken, links } = bodies;
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  for (
    const [list, listed] of
    [["pairs", pairs], ["closed", asked.closed ?? []]] as const
  )
    for (const [number, { a, b }] of listed.entries())
      for (const [side, link] of [["a", a], ["b", b]] as const)
        if (links[link] === undefined)
          refuse("reference", [list, number, side], link, `The number of one of the ${links.length} links`, `Number ${number} of the ${list} names link ${link}, and there are ${links.length} links.`, "Name a link that was prepared.");
  const slack: number = asked.slack > 0 ? asked.slack : SLACK;
  if (slack !== asked.slack)
    refuse("range", ["slack"], asked.slack, "A length above 0", `The slack is ${asked.slack}, and without one a pair that touches is halved without an end. ${SLACK} m is taken.`, "Give a slack above 0.");
  const domain: AutoMoviePhysicsClearanceProof.IProps["domain"] = asked.domain.map(
    (range, k) => {
      const { from, to } = range;
      if (from <= to) return range;
      refuse(
        "range",
        ["domain", k],
        [from, to],
        "A range whose first end is not the greater one",
        `Parameter ${k} runs from ${from} to ${to}.`,
        "Exchange the two ends.",
      );
      return { ...range, from: to, to: from };
    },
  );
  // The width of a range can overflow, and halving finds no middle of an infinite one.
  const isBounded: boolean = domain.every(({ from, to }) => to - from < Infinity);
  const resolution: Float64Array = Float64Array.from(
    domain,
    ({ from, to }, k) => {
      if (asked.resolution[k]! > 0) return asked.resolution[k]!;
      refuse(
        "range",
        ["resolution", k],
        k < asked.resolution.length ? asked.resolution[k]! : null,
        "A width above 0 for each parameter",
        `Parameter ${k} has no width at which halving ends. The part ${RESOLUTION} of its range is taken.`,
        "Give one resolution above 0 for each parameter.",
      );
      return RESOLUTION * (to - from) || 1;
    },
  );
  const { bend, ...rest } = asked;
  if (domain.length !== 1 && asked.until !== "whole")
    refuse("unsupported", ["until"], domain.length, "One parameter", `The ${asked.until === "first" ? "first" : "deepest place of each"} breach is asked over ${domain.length} parameters, and only one of them has an order. The whole domain is answered.`, "Ask for the whole domain.");
  if (domain.length !== 1 && bend !== undefined)
    refuse("unsupported", ["bend"], domain.length, "One parameter that is time", `Speeds are given over ${domain.length} parameters, so they are not read.`, "Leave out the speeds.");
  const until: AutoMoviePhysicsClearanceProof.IProps["until"] = domain.length === 1
    ? asked.until
    : "whole";
  const props: AutoMoviePhysicsClearanceProof.IAsked = {
    ...rest,
    slack,
    domain,
    resolution,
    until,
    ...(asked.closed && { closed: asked.closed.filter(({ a, b }) => links[a] && links[b]) }),
    ...(domain.length === 1 && bend && { bend }),
  };

  const parents: readonly number[] = links.map(({ parent }) => parent);
  const faults: (string | null)[] = pairs.map((pair) => {
    if (!isBounded) return "A parameter has a range without a width that a number holds.";
    const lost: number | undefined = [pair.a, pair.b].find(
      (link) => links[link] === undefined,
    );
    if (lost !== undefined) return `There is no link ${lost}.`;
    if (pair.type === "measured") return null;
    const linkFaults: readonly string[] = [broken[pair.a], broken[pair.b]].filter(
      (reason): reason is string => reason !== null,
    );
    if (linkFaults.length > 0) return linkFaults.join(" ");
    return faultOf(pair);
  });
  const tested: IClearancePair[] = [];
  const testedIndex: Int32Array = new Int32Array(pairs.length).fill(-1);
  for (const [number, pair] of pairs.entries())
    if (faults[number] === null) {
      testedIndex[number] = tested.length;
      tested.push(prepare(pair, number));
    }
  const closed: readonly IClearancePair[] = props.closed === undefined
    ? []
    : props.closed.map(prepare);
  const findings: IClearanceFinding[] = tested.map(() => ({
    least: Infinity,
    admitted: false,
    done: false,
    unbound: false,
    fault: null,
    deepest: 0,
    spans: [],
  }));
  const walk: IClearanceWalk = {
    props,
    links,
    pairs: tested,
    closed,
    open: closed.length === 0 ? 0 : LOOP_SHARE * slack,
    findings,
    work: workspace(),
    ...(props.shapes && {
      shapes: prepareChangingShapes(links, props.shapes, slack, (error) => {
        errors.push(error);
      }),
    }),
    met: false,
  };
  const enough: boolean = tested.length === 0 ||
    (domain.length === 1 && (walk.closed.length === 0 || until !== "whole") ? proveOverTime(walk) : proveOverBox(walk));
  const value: readonly AutoMoviePhysicsClearanceProof.IAnswer[] = pairs.map((
    _,
    number,
  ) => {
    const fault: string | null = faults[number]!;
    if (fault !== null)
      return { pair: number, type: "untested", least: -Infinity, spans: [], reason: fault };
    return conclude(number, testedIndex[number]!, enough);
  });
  return errors.length > 0
    ? { success: false, value, errors }
    : { success: true, value };

  function refuse(
    kind: AutoMovieStagingFindingKind,
    segments: readonly (string | number)[],
    value: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>["value"],
    expected: string,
    reason: string,
    fix: string,
  ): void {
    errors.push(
      clearanceFinding("AutoMoviePhysicsClearanceProof.prove", {
        kind,
        segments,
        value,
        expected,
        reason,
        fix,
      }),
    );
  }

  function faultOf(pair: AutoMoviePhysicsClearanceProof.IPair): string | null {
    const [first, second] = [links[pair.a]!.solids, links[pair.b]!.solids];
    if (props.shapes === undefined && (first.length === 0 || second.length === 0))
      return `Link ${first.length === 0 ? pair.a : pair.b} has no solid.`;
    if (first.length === 0 || second.length === 0) return null;
    const fault: string | null = clearanceFault(pair.type, first, second);
    if (fault !== null || pair.type === "inside") return fault;
    return proofFault(
      pair,
      partOf(pair.a, slack),
      partOf(pair.b, slack),
      slack,
    );
  }

  function prepare(
    pair: AutoMoviePhysicsClearanceProof.IPair | AutoMoviePhysicsClearanceProof.IMeasured,
    number: number,
  ): IClearancePair {
    const a: IClearancePart = pair.type === "measured"
      ? around(pair.a, pair.ballA)
      : partOf(pair.a, slack);
    const b: IClearancePart = pair.type === "measured"
      ? around(pair.b, pair.ballB)
      : partOf(pair.b, slack);
    return {
      number,
      type: pair.type,
      a,
      b,
      gap: pair.gap,
      balls: Float64Array.of(...a.ball, ...b.ball),
      common: walkToCommonLink(parents, pair.a, pair.b),
      read: pair.type === "measured" ? pair.read : null,
    };
  }

  function around(
    link: number,
    { centre: { x, y, z }, radius }: AutoMoviePhysicsClearanceProof.IBall,
  ): IClearancePart {
    return {
      link,
      solids: [],
      ball: Float64Array.of(x, y, z, radius),
      hull: null,
      span: 0,
      axes: null,
      spins: false,
    };
  }

  function conclude(
    number: number,
    index: number,
    whole: boolean,
  ): AutoMoviePhysicsClearanceProof.IAnswer {
    const { least, admitted, unbound, fault, spans } = findings[index]!;
    const { gap }: IClearancePair = tested[index]!;
    if (fault !== null)
      return { pair: number, type: "untested", least: -Infinity, spans: [], reason: fault };
    if (unbound)
      return { pair: number, type: "untested", least: -Infinity, spans: [], reason: "No bound of the motion of these two links exists." };
    if (!admitted)
      return { pair: number, type: "undecided", least: -Infinity, spans: [], reason: "No pose of the domain is admitted." };
    const type: "clear" | "below" | "undecided" = spans.length === 0
      ? "clear"
      : spans.some(({ worst }) => worst !== null)
        ? "below"
        : "undecided";
    return {
      pair: number,
      type,
      least: least + gap,
      spans: domain.length === 1 ? joinUnproven(spans) : spans,
      reason: reasonOf(type, whole),
    };
  }

  function reasonOf(
    type: "clear" | "below" | "undecided",
    whole: boolean,
  ): string | null {
    if (type === "clear")
      return walk.met ? null : "No admitted pose was found, though none is ruled out as finely as it was looked for. Every one that exists keeps the gap.";
    if (type === "below") return null;
    return whole
      ? "The distances of these solids, or the pose, are not known well enough to tell."
      : `The ${props.most} poses were used up.`;
  }
}

/**
 * Dimensionless share (`0.1`) of the caller's `slack` within which a kinematic
 * loop counts as closed (bounding loop-closure error to `<= 10%` of the
 * clearance slack). Rescales linearly with `slack` under length-unit changes.
 */
const LOOP_SHARE: number = 0.1;
