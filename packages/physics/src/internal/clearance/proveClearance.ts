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
 *
 * Placed-surface procedure: carry local geometry and relative placement through
 * link enclosures, swept bounds, tree queries, wall tests and witness
 * reconstruction, and compare with the same pair near the origin. Use
 * Geometry's triangle predicates for area and parity. For a ball against a
 * packed mesh, bound boxes from the local center and its coordinate error,
 * compare exact squared distances to projections on the original placed
 * triangles, prune by the unsigned nearest distance even inside a closed
 * surface, and resolve the side by exact ray parity with a consistent half-open
 * edge rule when the center can change sides within the coordinate error. Choose
 * the sign for separation or containment before subtracting the radius and
 * rounding, preserve both bounds for the proof, and apply the strict cutoff
 * before publishing either witness. For each ball inside a compound wall choose
 * the greatest signed margin over the individual walls, then the least of these
 * margins over the balls; when bounds coincide compare exact signed projections
 * where available, keep the first witness on an exact tie, never infer order
 * from uncertainty interval width alone, and report the downward-rounded lower
 * bound for the union.
 *
 * Open-mesh procedure: for a convex solid cutting an open mesh search overlapping
 * branches for the deepest signed cut against any one face, including crossings
 * by the core even with zero growth radius; use that depth for witnesses,
 * cutoff and proof and never infer the shortest translation that clears several
 * sheets together from that depth. Check passage separately in both orders; for
 * an open surface other than terrain report the pair as untested if the
 * requested gap plus any opposing solid's growth radius is at most the proof
 * slack; never rule out passage through a sheet from one pose.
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
  const spent: boolean = props.most < 1;
  const tested: IClearancePair[] = [];
  const testedIndex: Int32Array = new Int32Array(spent ? 0 : pairs.length).fill(-1);
  // Contiguous packed ball buffer for all tested pairs and closed loops (zero per-pair Float64Array(8)).
  const totalBallSlots: number = spent ? 0 : pairs.length + (props.closed?.length ?? 0);
  const pairBalls: Float64Array = new Float64Array(8 * totalBallSlots);
  let nextBallOffset: number = 0;
  let shapes: ReturnType<typeof prepareChangingShapes> | undefined;
  /** Where the first row of each question stands among the tested pairs. */
  const firstByPair: Map<string, number> | undefined =
    !spent && pairs.length > 1 ? new Map() : undefined;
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
      if (spent) continue;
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
    // A replacement may make an unsupported rest pair testable, or
    // introduce an open surface. Check the pair actually used at each pose.
    if (props.shapes === undefined && first.length > 0 && second.length > 0) {
      const staticFault: string | null = clearanceFault(pair.type, first, second) ??
        (pair.type === "apart" ? proofFault(pair.gap, first, second, slack) : null);
      if (staticFault !== null) {
        faults[number] = staticFault;
        continue;
      }
    }
    faults[number] = null;
    if (spent) continue;
    // Equal rows ask the same question. One walk answers each of them.
    if (firstByPair !== undefined) {
      const key: string = `${pair.type}/${pair.a}/${pair.b}/${pair.gap}`;
      const known: number | undefined = firstByPair.get(key);
      if (known !== undefined) {
        testedIndex[number] = known;
        continue;
      }
      firstByPair.set(key, tested.length);
    }
    if (props.shapes && !shapes)
      shapes = prepareChangingShapes(links, props.shapes, slack, (error) => {
        errors.push(error);
      }, domain);
    testedIndex[number] = tested.length;
    tested.push(
      buildPair(
        pair,
        number,
        partOf(pair.a, slack),
        // Inside reads the analytic cylinder. Its prism only encloses
        // motion, so the prepared one works across every requested slack.
        partOf(pair.b, pair.type === "inside" && second.some((s) => s.kind === "cylinder")
          ? Infinity : slack),
      ),
    );
  }
  const time: boolean = domain.length === 1 && (!props.closed?.length || until !== "whole");
  // Passage and reference faults are known from the declarations. No pose,
  // motion enclosure or refined cylinder can contribute to a spent proof.
  if (spent || tested.length === 0) {
    const from = Float64Array.from(domain, (range) => range.from);
    const to = Float64Array.from(domain, (range) => range.to);
    const empty = faults.includes(null) && props.empty?.(from, to);
    const value = faults.map((fault, pair): AutoMoviePhysicsClearanceProof.IAnswer => ({
      pair,
      type: fault === null ? "undecided" : "untested",
      least: -Infinity,
      spans: fault !== null || empty ? [] : [{
        from, to, least: -Infinity, worst: null, missed: { from: null, to: null },
      }],
      reason: fault ?? (empty ? "No pose of the domain is admitted." : reasonOf("undecided", false)),
    }));
    return errors.length > 0 ? { success: false, value, errors } : { success: true, value };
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
    ...(shapes && { shapes }),
    met: false,
  };
  const enough: boolean = time ? proveOverTime(walk) : proveOverBox(walk);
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
    let common: number = pair.type === "measured" && !pair.relative
      ? -1 : walkToCommonLink(parents, pair.a, pair.b);
    // Independent roots share no motion. Their solids and change bounds
    // are first needed by the walk, never by this topology lookup.
    if (common >= 0 && pair.type !== "measured" &&
      (shapes ? !shapes.isFixedLocal(pair.a) || !shapes.isFixedLocal(pair.b)
        : hasWorldTerrain(a) || hasWorldTerrain(b))) common = -1;
    return {
      number,
      type: pair.type,
      a,
      b,
      gap: pair.gap,
      balls,
      common,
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
    if (fault !== null) {
      // The time walk records its pending siblings at the fault, preserving
      // previously certified gaps. A box walk can stop on an interior pose.
      const retained = time ? joinUnproven(spans, true) : [...spans];
      if (!time)
        retained.push({
          from: Float64Array.from(domain, (range) => range.from),
          to: Float64Array.from(domain, (range) => range.to),
          least: -Infinity, cause: "unsupported",
          worst: findings[index]!.observed ?? null,
          missed: { from: null, to: null },
        });
      return { pair: number, type: "untested", least: -Infinity, spans: retained, reason: fault };
    }
    if (unbound)
      return {
        pair: number,
        type: "untested",
        least: -Infinity,
        spans: domain.length === 1 ? joinUnproven(spans, true) : spans,
        reason: "No bound of the motion of these two links exists.",
      };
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
        ? joinUnproven(spans, props.preserveLeaves || props.blockedGap !== undefined)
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
