import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluenceMeasuring } from "../../services/AutoMoviePhysicsInfluenceMeasuring";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import { FRAME } from "./FRAME";
import type { IForceFit } from "./IForceFit";
import type { IFrameShares } from "./IFrameShares";
import { findRise } from "./findRise";
import { fitForces } from "./fitForces";
import { listFrameSeconds } from "./listFrameSeconds";
import { orderInterval } from "./orderInterval";
import { prepareInfluences } from "./prepareInfluences";
import { readBodyFrames } from "./readBodyFrames";
import { readMoveFrame } from "./readMoveFrame";
import { readSize } from "./readSize";
import { readSolidSphere } from "./readSolidSphere";
import { turnVector } from "./turnVector";
import { writeForceCurves } from "./writeForceCurves";

/** Measure what acts on bodies along movements that are known. */
export function measureInfluence(
  props: AutoMoviePhysicsInfluenceMeasuring.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsInfluenceMeasuring.IMeasured, AutoMoviePhysicsInfluenceMeasuring.IMeasured> {
  const { roots, laws, gravity } = props;
  const told: IFinding[] = [];
  const tolerance: number = props.tolerance > 0
    ? props.tolerance
    : FALLBACK_TOLERANCE;
  if (tolerance !== props.tolerance)
    told.push(
      createFinding(
        PRODUCER,
        "range",
        props.tolerance,
        "a tolerance above 0",
        `The tolerance is ${props.tolerance}. ${FALLBACK_TOLERANCE} is taken instead.`,
        "Give a tolerance above 0.",
      ),
    );
  const interval: IAutoMovieMotionInterval = orderInterval(
    PRODUCER,
    props.interval,
    told,
  );
  const { start, end } = interval;
  if (roots.length !== props.bodies.length)
    told.push(createFinding(PRODUCER, "range", [roots.length, props.bodies.length], "one movement for each body", `${roots.length} movements are given for ${props.bodies.length} bodies. What has no partner is left out.`, "Give each body the movement of its root."));
  const bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[] = props.bodies.slice(
    0,
    roots.length,
  );
  const sample: NonNullable<Parameters<typeof prepareInfluences>[5]> = {
    epoch: 0,
    told: new Map(),
  };
  // Each curve has a knot where a face enters, so a jump there is exact.
  const { influences, pushes, weigh, fill, assume } = prepareInfluences(
    PRODUCER,
    { bodies, laws, gravity, interval },
    told,
    0,
    undefined,
    sample,
  );

  const root: Float64Array = new Float64Array(FRAME);
  const frames: Float64Array[] = [];
  const uses: Uint32Array = new Uint32Array(bodies.length);
  for (const { reads } of influences)
    for (const body of reads) ++uses[body];
  // Keep at most one cubic's seven probes for each body shared by laws.
  // Further subdivisions use the same working frame, regardless of fit depth.
  const shared: Map<number, Float64Array>[] = [];
  const work: Float64Array[] = [];
  const reaches: number[] = [];
  function place(
    second: number,
    reads: readonly number[],
  ): readonly Float64Array[] {
    for (const body of reads) {
      const saved = uses[body] > 1 ? (shared[body] ??= new Map<number, Float64Array>()) : undefined;
      const known = saved?.get(second);
      if (known) {
        frames[body] = known;
        continue;
      }
      const keep = saved !== undefined && saved.size < 7;
      const size: number = FRAME * bodies[body].links.length;
      const out = keep ? new Float64Array(size) : (work[body] ??= new Float64Array(size));
      readMoveFrame(roots[body], second, root, 0);
      readBodyFrames(bodies[body], second, root, out);
      if (keep) saved.set(second, out);
      frames[body] = out;
    }
    return frames;
  }
  /** The mass by which the error of the forces on a body counts. */
  const counted: Map<number, number> = new Map();
  function massOf(body: number): number {
    const known: number | undefined = counted.get(body);
    if (known !== undefined) return known;
    let mass: number = weigh(body).reduce((sum, own) => sum + own, 0);
    if (mass <= 0) {
      mass = assume(body);
      told.push(
        createFinding(
          PRODUCER,
          "missing",
          [bodies[body].body, mass],
          "a mass above 0 kilograms",
          `Body ${bodies[body].body} has no mass, and the error that its forces may have is a share of its weight. ${mass} kilograms are assumed for it.`,
          "Give one of its links a mass.",
        ),
      );
    }
    counted.set(body, mass);
    return mass;
  }

  const applied: AutoMoviePhysicsInfluenceMeasuring.IApplied[] = [];
  const entered: AutoMoviePhysicsInfluenceMeasuring.IEntered[] = [];
  const assumed: AutoMoviePhysicsInfluenceMeasuring.IAssumed[] = [];
  const borne: AutoMoviePhysicsInfluenceMeasuring.IBorne[] = [];
  /** How many bodies are in each fluid. */
  const surrounded: Map<number, number> = new Map();
  const partings: Map<number, number> = new Map();
  for (const { body, source, reads, edges, law } of influences) {
    const { body: number, links } = bodies[body];
    const { inside, parts, entry } = law;
    const limit: number = tolerance * massOf(body) * Gravity.STANDARD;
    const extent: number = reaches[body] ??= bodyReach(links);
    const lever: number = readLever(number, extent, laws[source]);
    const own: AutoMoviePhysicsInfluencePreparing.ILaw = laws[source];
    // A body without any extent is turned by a stated moment alone, whose own size counts then.
    const turn: number = lever > 0
      ? limit * lever
      : own.type === "force" && own.moment
        ? tolerance * Math.sqrt(
            own.moment.x * own.moment.x +
            own.moment.y * own.moment.y +
            own.moment.z * own.moment.z,
          )
        : Infinity;
    const limits: readonly number[] = law.links.flatMap(() => [limit, turn]);

    /** The first reading at which the centre of a field was within a link without a volume. */
    const within: (readonly [link: number, second: number])[] = [];
    let wrench: Float64Array | undefined;
    /** How far a tie is pulled beyond its limit, and how deep the body is in a fluid, by the seconds that were read. */
    const pulls = parts ? new Map<number, number>() : null;
    const depths = entry ? new Map<number, number>() : null;
    const read = (second: number, out: Float64Array): void => {
      ++sample.epoch;
      const placed: readonly Float64Array[] = place(second, reads);
      if (inside && within.length === 0) {
        const [link, depth] = inside(second, placed);
        if (depth > 0) within.push([link, second]);
      }
      if (parts && known === undefined)
        pulls!.set(second, parts.pull(second, placed) - parts.most);
      if (entry) depths!.set(second, -entry(second, placed));
      (wrench ??= new Float64Array(6 * links.length)).fill(0);
      law.act(second, placed, wrench);
      for (const [index, link] of law.links.entries())
        out.set(wrench.subarray(6 * link, 6 * link + 6), 6 * index);
    };
    const readSigns: typeof law.signs = law.signs;
    const signs = readSigns &&
      ((second: number, sign?: number) => {
        ++sample.epoch;
        return readSigns(second, place(second, reads), sign);
      });
    const first: number = Math.max(start, law.during.start);
    const known: number | undefined = partings.get(source);
    // An interval without a length still has its forces, held for a second.
    const until: number = end > start ? end : start + 1;
    const last: number = known ?? Math.min(until, law.during.end);
    const moved: readonly number[] = reads.flatMap((one) =>
      [roots[one], ...bodies[one].links.map(({ moves }) => moves)].flatMap(
        (curve) => listFrameSeconds(curve, first, last),
      ),
    );

    const knots: readonly number[] = [
      first,
      ...[...new Set([...law.seconds, ...moved, ...edges])].filter((second) => second > first && second < last).sort((
        a,
        b,
      ) => a - b),
      last,
    ];
    const nothing = (): IForceFit => ({
      times: [first, last > first ? last : until],
      coefficients: [new Float64Array(24 * law.links.length)],
      marks: [],
      miss: null,
    });
    let fit: IForceFit = last > first
      ? fitForces(read, 6 * law.links.length, knots, signs, limits)
      : nothing();

    const { marks } = fit;
    if (own.type === "fluid") {
      const volume: number = fill(body, source);
      borne.push({
        statement: own.statement,
        body: number,
        volume,
        density: volume > 0 ? massOf(body) / volume : null,
      });
      surrounded.set(source, (surrounded.get(source) ?? 0) + 1);
    }
    if (parts && known === undefined && last > first) {
      const over = (second: number): number => {
        const saved = pulls!.get(second);
        if (saved !== undefined) return saved;
        ++sample.epoch;
        return parts.pull(second, place(second, reads)) - parts.most;
      };
      const second: number | null = over(first) > 0
        ? first
        : findRise(over, marks);
      if (second !== null) {
        partings.set(source, second);
        fit = second > first ? cutFit(fit, second) : nothing();
      }
    }
    if (entry) {
      const second: number | null = findRise(
        (one) => {
          const saved = depths!.get(one);
          if (saved !== undefined) return saved;
          ++sample.epoch;
          return -entry(one, place(one, reads));
        },
        marks,
        ENTRY_EVENT_WIDTH,
      );
      if (second !== null)
        entered.push({ second, statement: law.statement, body: number });
    }
    for (const [link, second] of within)
      told.push(createFinding(PRODUCER, "missing", [law.statement, number, link, second], "solids that bound a volume", `The centre of the field of statement ${law.statement} is within link ${link} of body ${number} at second ${second}, and no solid of that link bounds a volume, so nothing tells how its mass is spread. It is assumed to lie at the centre of mass.`, "Close a mesh of the link, or give it a solid with a volume."));
    if (fit.miss)
      told.push(createFinding(PRODUCER, "missed", [law.statement, number, fit.miss.second, fit.miss.error], "an error of 1 as a multiple of the allowed one", `The force of statement ${law.statement} on body ${number} is missed by ${fit.miss.error} times the allowed error near second ${fit.miss.second}. The nearest curve is given.`, "Allow a greater error, or smooth what jumps there."));

    const curves: readonly IAutoMovieStagedCurve[] = writeForceCurves(
      fit,
      2 * law.links.length,
      { start, end: until },
    );
    for (const [index, link] of law.links.entries()) {
      applied.push({
        statement: law.statement,
        body: number,
        link,
        force: curves[2 * index],
        moment: curves[2 * index + 1],
      });
      const doubt: number = law.doubts[index];
      if (doubt > 0)
        assumed.push({ statement: law.statement, body: number, link, error: doubt });
    }
  }

  for (const [source, count] of surrounded) {
    const law: AutoMoviePhysicsInfluencePreparing.ILaw = laws[source];
    if (law.type !== "fluid" || count < 2) continue;
    const { statement, flow, gusts } = law;
    if (
      gusts &&
      gusts.intensity > 0 &&
      (flow.x !== 0 ||
      flow.y !== 0 ||
      flow.z !== 0)
    )
      told.push(createFinding(PRODUCER, "missing", [statement, gusts.intensity], "how gusts differ across the stream", `The stream of statement ${statement} swells by ${gusts.intensity} of its mean, and nobody states how far that reaches across it. Every body beside another one is assumed to feel the same gust at once.`, "Give each body a stream with a seed of its own where they stand far apart."));
  }

  const point = pushes.length ? new Float64Array(FRAME) : null;
  const axesFrame = pushes.length ? new Float64Array(FRAME) : null;
  let sharedWrench: Float64Array | undefined;
  return answerWith({
    applied, assumed, borne,
    entered: entered.sort((a, b) => a.second - b.second),
    parted: [...partings].map(([source, second]) => ({ second, statement: laws[source].statement })).sort((
      a,
      b,
    ) => a.second - b.second),
    pushes: pushes.flatMap((
      { body, load, reads, law, place: readPlace, axes },
    ): readonly AutoMoviePhysicsInfluenceMeasuring.IPushed[] => {
      const { during: { start: second }, size, impulse, moment, statement } = law;
      ++sample.epoch;
      const placed: readonly Float64Array[] = place(second, reads);
      const at = point!.fill(0);
      const frame = axesFrame!.fill(0);
      const shares: IFrameShares | null = readPlace(second, placed, at);
      axes(second, placed, frame);
      const share: number = readSize(size, second);
      const [x, y, z] = turnVector(frame, impulse, share);
      const [mx, my, mz] = turnVector(frame, moment ?? { x: 0, y: 0, z: 0 }, share);
      if (law.at.type === "link")
        return [{
          second, statement,
          push: {
            on: { body: bodies[body].body, link: law.at.link, answers: true }, point: { x: at[0], y: at[1], z: at[2] },
            impulse: { x, y, z }, moment: moment ? { x: mx, y: my, z: mz } : null,
          },
        }];
      // What several links share is told at the origin of each of them.
      const width = 6 * bodies[body].links.length;
      if (!sharedWrench || sharedWrench.length < width) sharedWrench = new Float64Array(width);
      const wrench = sharedWrench.fill(0, 0, width);
      load.add(shares, placed, at, [x, y, z], [mx, my, mz], wrench);
      return load.links.map((link) => {
        const [origin, own]: readonly Float64Array[] = [placed[body].subarray(FRAME * link, FRAME * link + 3), wrench.subarray(6 * link, 6 * link + 6)];
        return {
          second, statement,
          push: {
            on: { body: bodies[body].body, link, answers: true }, point: { x: origin[0], y: origin[1], z: origin[2] },
            impulse: { x: own[0], y: own[1], z: own[2] }, moment: { x: own[3], y: own[4], z: own[5] },
          },
        };
      });
    }).sort((a, b) => a.second - b.second),
  }, told);
}

const PRODUCER: string = "AutoMoviePhysicsInfluenceMeasuring.measure";

/** Producer name for findings reported by {@link measureInfluence}. */
const FALLBACK_TOLERANCE: number = 1 / 1000;

/**
 * Sided fluid-entry event time bracket (`2^-42` s ≈ 0.23 ps), keeping entry
 * surface height accurate within `1e-12` m independently of the smooth force
 * cubic's knot width.
 */
const ENTRY_EVENT_WIDTH: number = 1 / 4_398_046_511_104;

/** Keep the pieces of a fit up to a second behind its begin. What was missed behind it is no fault any more. */
function cutFit(
  { times, coefficients, marks, miss }: IForceFit,
  second: number,
): IForceFit {
  const count: number = times.findIndex((time) => time >= second);
  if (count < 0) return { times, coefficients, marks, miss };
  return {
    times: [...times.slice(0, count), second],
    coefficients: coefficients.slice(0, count),
    marks: marks.filter((mark) => mark < second),
    miss: miss !== null && miss.second < second ? miss : null,
  };
}

/** Distance from a link origin to its centre or the far side of one of its solids. */
function bodyReach(links: readonly AutoMoviePhysicsInfluencePreparing.ILink[]): number {
  let reach: number = 0;
  for (const { centre: { x, y, z }, solids } of links) {
    reach = Math.max(reach, Math.sqrt(x * x + y * y + z * z));
    for (const solid of solids) {
      const sphere = readSolidSphere(solid);
      if (!sphere) continue;
      const [a, b, c, radius] = sphere;
      reach = Math.max(reach, radius + Math.sqrt(a * a + b * b + c * c));
    }
  }
  return reach;
}

/** Include the distance to this law's grips. */
function readLever(
  body: number,
  extent: number,
  law: AutoMoviePhysicsInfluencePreparing.ILaw,
): number {
  const grips: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = law.type === "tie"
    ? [law.a, ...law.over, law.b]
    : law.type === "force"
      ? [law.at]
      : [];
  function reachOf(
    frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  ): readonly number[] {
    if (frame.type !== "link" && frame.type !== "made") return [];
    const { x, y, z } = frame.at.position;
    const own: number = Math.sqrt(x * x + y * y + z * z);
    if (frame.type === "link") return frame.body === body ? [own] : [];
    return frame.members.flatMap((member) =>
      reachOf(member.frame).map((reach) => reach + own),
    );
  }
  return Math.max(extent, ...grips.flatMap(reachOf));
}
