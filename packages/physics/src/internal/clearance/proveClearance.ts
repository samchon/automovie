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
import { lowerSum } from "./lowerSum";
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
  { bodies, parents, partOf, workspace }: IClearanceGrounds,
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

  const faults: (string | null)[] = new Array<string | null>(pairs.length);
  const tested: IClearancePair[] = [];
  const testedIndex: Int32Array = new Int32Array(pairs.length).fill(-1);
  // Contiguous packed ball buffer for all tested pairs and closed loops (zero per-pair Float64Array(8)).
  const totalBallSlots: number = pairs.length + (props.closed?.length ?? 0);
  const pairBalls: Float64Array = new Float64Array(8 * totalBallSlots);
  let nextBallOffset: number = 0;
  // When `props.shapes` is present, prove per-link static non-terrain status across the root domain
  // once so unaffected static pairs retain common-ancestor motion cancellation.
  let domainFrom: Float64Array | null = null;
  let domainTo: Float64Array | null = null;
  let linkStaticNonTerrain: Int8Array | null = null;
  if (props.shapes !== undefined && isBounded) {
    domainFrom = new Float64Array(domain.length);
    domainTo = new Float64Array(domain.length);
    for (let k: number = 0; k < domain.length; ++k) {
      domainFrom[k] = domain[k]!.from;
      domainTo[k] = domain[k]!.to;
    }
    linkStaticNonTerrain = new Int8Array(links.length); // 0 = unknown, 1 = static non-terrain, -1 = dynamic or terrain
  }
  for (let number: number = 0; number < pairs.length; ++number) {
    const pair = pairs[number]!;
    if (!isBounded) {
      faults[number] = "A parameter has a range without a width that a number holds.";
      continue;
    }
    if (links[pair.a] === undefined) {
      faults[number] = `There is no link ${pair.a}.`;
      continue;
    }
    if (links[pair.b] === undefined) {
      faults[number] = `There is no link ${pair.b}.`;
      continue;
    }
    if (pair.type === "measured") {
      faults[number] = null;
      testedIndex[number] = tested.length;
      tested.push(prepareMeasured(pair, number));
      continue;
    }
    const faultA: string | null = broken[pair.a]!;
    const faultB: string | null = broken[pair.b]!;
    if (faultA !== null || faultB !== null) {
      faults[number] = faultA !== null && faultB !== null
        ? `${faultA} ${faultB}`
        : (faultA ?? faultB);
      continue;
    }
    const [first, second] = [links[pair.a]!.solids, links[pair.b]!.solids];
    if (props.shapes === undefined && (first.length === 0 || second.length === 0)) {
      faults[number] = `Link ${first.length === 0 ? pair.a : pair.b} has no solid.`;
      continue;
    }
    let partA: IClearancePart | undefined;
    let partB: IClearancePart | undefined;
    if (first.length > 0 && second.length > 0) {
      const staticFault: string | null = clearanceFault(pair.type, first, second);
      if (staticFault !== null) {
        faults[number] = staticFault;
        continue;
      }
      if (pair.type !== "inside") {
        partA = partOf(pair.a, slack);
        partB = partOf(pair.b, slack);
        const pf: string | null = proofFault(pair, partA, partB, slack);
        if (pf !== null) {
          faults[number] = pf;
          continue;
        }
      }
    }
    faults[number] = null;
    testedIndex[number] = tested.length;
    tested.push(
      buildPair(
        pair,
        number,
        partA ?? partOf(pair.a, slack),
        partB ?? partOf(pair.b, slack),
      ),
    );
  }
  const closed: readonly IClearancePair[] = props.closed === undefined
    ? []
    : props.closed.map(prepareMeasured);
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

  function prepareMeasured(
    pair: AutoMoviePhysicsClearanceProof.IMeasured,
    number: number,
  ): IClearancePair {
    return buildPair(
      pair, number,
      around(pair.a, pair.ballA, nextBallOffset),
      around(pair.b, pair.ballB, nextBallOffset + 4),
    );
  }

  function isLinkStaticNonTerrain(link: number, part: IClearancePart): boolean {
    if (hasWorldTerrain(part)) return false;
    if (props.shapes === undefined) return true;
    if (linkStaticNonTerrain === null) return false;
    const cached: number = linkStaticNonTerrain[link]!;
    if (cached !== 0) return cached === 1;
    // By `IShapes.change` contract, `change(link, domainFrom, domainTo) === 0` guarantees
    // constant shape across the entire domain; verify its solids at `domainFrom` have no terrain.
    if (props.shapes.change(link, domainFrom!, domainTo!) !== 0) {
      linkStaticNonTerrain[link] = -1;
      return false;
    }
    const overridden = props.shapes.solids(link, domainFrom!);
    if (overridden !== null) {
      for (let i: number = 0; i < overridden.length; ++i) {
        if (overridden[i]!.kind === "terrain") {
          linkStaticNonTerrain[link] = -1;
          return false;
        }
      }
    }
    linkStaticNonTerrain[link] = 1;
    return true;
  }

  function buildPair(
    pair: AutoMoviePhysicsClearanceProof.IPair | AutoMoviePhysicsClearanceProof.IMeasured,
    number: number,
    a: IClearancePart,
    b: IClearancePart,
  ): IClearancePair {
    const ab: Float64Array = a.ball;
    const bb: Float64Array = b.ball;
    const offset: number = nextBallOffset;
    nextBallOffset += 8;
    const balls: Float64Array = pairBalls.subarray(offset, offset + 8);
    if (pair.type !== "measured") {
      balls.set(ab, 0);
      balls.set(bb, 4);
    }
    // Common-ancestor motion cancels only when rigid invariance is established:
    // - measured pairs/loops require explicit `relative: true`;
    // - solid pairs retain cancellation whenever neither link has static or dynamic terrain.
    const cancels: boolean =
      pair.type === "measured"
        ? pair.relative === true
        : isLinkStaticNonTerrain(pair.a, a) && isLinkStaticNonTerrain(pair.b, b);
    return {
      number,
      type: pair.type,
      a,
      b,
      gap: pair.gap,
      balls,
      common: cancels ? walkToCommonLink(parents, pair.a, pair.b) : -1,
      read: pair.type === "measured" ? pair.read : null,
    };
  }

  function hasWorldTerrain(part: IClearancePart): boolean {
    for (let i: number = 0; i < part.solids.length; ++i) {
      const solid = part.solids[i]!;
      if (
        solid.type === "ground" ||
        (solid.type === "surface" && solid.solid.kind === "terrain")
      )
        return true;
    }
    return false;
  }

  function around(
    link: number,
    { centre: { x, y, z }, radius }: AutoMoviePhysicsClearanceProof.IBall,
    offset: number,
  ): IClearancePart {
    const ball = pairBalls.subarray(offset, offset + 4);
    ball[0] = x;
    ball[1] = y;
    ball[2] = z;
    ball[3] = radius;
    return {
      link,
      solids: [],
      ball,
      hull: null,
      span: 0,
      axes: null,
      spins: false,
      measured: true,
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
      least: lowerSum(least, gap),
      spans: domain.length === 1
        ? joinUnproven(spans, until === "each" && !whole)
        : spans,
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
