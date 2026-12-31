import { AutoMovieGeometryGravity, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluenceMeasuring } from "../../services/AutoMoviePhysicsInfluenceMeasuring";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperSum } from "../clearance/upperSum";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import { SPARE } from "../free-flight/SPARE";
import { FRAME } from "./FRAME";
import { FRAME_BOUNDS } from "./FRAME_BOUNDS";
import { FRAME_RATES } from "./FRAME_RATES";
import type { IEntryBound } from "./IEntryBound";
import type { IForceFit } from "./IForceFit";
import type { IFrameBound } from "./IFrameBound";
import type { IFrameRates } from "./IFrameRates";
import type { IFrameShares } from "./IFrameShares";
import type { IInfluenceBound } from "./IInfluenceBound";
import type { ILinkBounds } from "./ILinkBounds";
import type { IPassing } from "./IPassing";
import type { IRateMiss } from "./IRateMiss";
import type { IRateTime } from "./IRateTime";
import type { IWrenchRates } from "./IWrenchRates";
import { boundLinks } from "./boundLinks";
import { boundMove } from "./boundMove";
import { boundMoveRates } from "./boundMoveRates";
import { findImmersion } from "./findImmersion";
import { findPassing } from "./findPassing";
import { fitForces } from "./fitForces";
import { isFixedCurve } from "./isFixedCurve";
import { listFrameSeconds } from "./listFrameSeconds";
import { missOfRates } from "./missOfRates";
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
  // A distant wave may admit only the ordinary precision. Rebuild its bounds
  // and all dependent curves together so no reading uses another sea's proof.
  let refused: RangeError | undefined;
  try {
    return measureAtPrecision(props, (error) => {
      refused = error;
      throw error;
    });
  } catch (error) {
    if (refused === undefined || error !== refused) throw error;
    return measureAtPrecision(props, undefined, refused.message);
  }
}

function measureAtPrecision(
  props: AutoMoviePhysicsInfluenceMeasuring.IProps,
  precisionFailure?: (error: RangeError) => never,
  refusal?: string,
): ReturnType<typeof measureInfluence> {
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
    precisionFailure,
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
  /** For each body that laws share, the rates of its links over the first time that was asked, which is that of a whole cubic. */
  const rated: Map<number, { readonly from: number; readonly to: number; readonly links: (link: number) => IFrameRates }> = new Map();
  function rateBody(body: number, from: number, to: number): (link: number) => IFrameRates {
    const known = rated.get(body);
    if (known && known.from === from && known.to === to) return known.links;
    const links = boundLinks(bodies[body]!, boundMoveRates(roots[body]!, from, to), from, to, FRAME_RATES);
    if (known === undefined && uses[body]! > 1) rated.set(body, { from, to, links });
    return links;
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
  /** Ties of which it is told already that their parting is not decided. */
  const undecided: Set<number> = new Set();
  for (const { body, source, reads, others, law } of influences) {
    const { body: number, links } = bodies[body];
    const { inside, parts, entry } = law;
    const own = laws[source]!;
    const first: number = Math.max(start, law.during.start);
    const known: number | undefined = partings.get(source);
    // An interval without a length still has its forces, held for a second.
    const until: number = end > start ? end : start + 1;
    const last: number = known ?? Math.min(until, law.during.end);
    const limit: number = tolerance * massOf(body) * AutoMovieGeometryGravity.STANDARD;
    // A fixed direction applied at the link origin has no moving lever.
    // Neither the link path nor a tolerance-dependent fit enters its value.
    if (last > first && (own.type === "field" || own.type === "force") &&
      own.size === null && own.in.type === "moves" && isFixedCurve(own.in.move.attitude) &&
      (own.type === "field"
        ? own.central === 0 && law.links.every((link) => {
            const { x, y, z } = links[link]!.centre;
            return x === 0 && y === 0 && z === 0;
          })
        : own.at.type === "link" && own.at.at.position.x === 0 &&
          own.at.at.position.y === 0 && own.at.at.position.z === 0)) {
      readMoveFrame(own.in.move, first, root, 0);
      const coefficients = new Float64Array(24 * law.links.length);
      const masses = own.type === "field" ? weigh(body) : undefined;
      for (const [index, link] of law.links.entries()) {
        const force = own.type === "field" ? own.even : own.force;
        if (force) {
          const value = turnVector(root, force, masses?.[link] ?? 1);
          for (let axis = 0; axis < 3; ++axis) coefficients[24 * index + 4 * axis] = value[axis]!;
        }
        if (own.type === "force" && own.moment) {
          const value = turnVector(root, own.moment, 1);
          for (let axis = 0; axis < 3; ++axis) coefficients[24 * index + 12 + 4 * axis] = value[axis]!;
        }
      }
      publish({ times: [first, last], coefficients: [coefficients], marks: [], miss: null, open: null });
      continue;
    }
    reaches[body] ??= bodyReach(links);
    const extent: number = reaches[body];
    const lever: number = readLever(number, extent, laws[source]);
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
    /**
     * How far a tie is pulled beyond its limit, how deep the centre of a field is within a link and how deep the body is in a
     * fluid, by the seconds that were read.
     */
    const centres = inside ? new Map<number, number>() : null;
    const pulls = parts ? new Map<number, number>() : null;
    const depths = entry ? new Map<number, number>() : null;
    const entryBound: IEntryBound | null = entry && entry.bound();
    const read = (second: number, out: Float64Array): void => {
      ++sample.epoch;
      const placed: readonly Float64Array[] = place(second, reads);
      if (inside && within.length === 0) {
        const [link, depth] = inside.read(second, placed);
        centres!.set(second, depth);
        if (depth > 0) within.push([link, second]);
      }
      if (parts && known === undefined)
        pulls!.set(second, parts.pull(second, placed) - parts.most);
      if (entry) depths!.set(second, -entry.read(second, placed));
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
    const moved: readonly number[] = reads.flatMap((one) =>
      [roots[one], ...bodies[one].links.map(({ moves }) => moves)].flatMap(
        (curve) => listFrameSeconds(curve, first, last),
      ),
    );
    const shaped: readonly number[] = others.flatMap(({ during: { start: from, end: to }, frame, curve }) => [
      from,
      to,
      ...[frame, curve].flatMap((one) => listFrameSeconds(one, Math.max(first, from), Math.min(last, to))),
    ]);

    const knots: readonly number[] = [
      first,
      ...[...new Set([...law.seconds, ...moved, ...shaped])].filter((second) => second > first && second < last).sort((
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
      open: null,
    });
    const { rates } = law;
    /** The frames of the bodies at the ends of the times that are bounded, which no reading writes over. */
    const posed: Map<number, readonly Float64Array[]> = new Map();
    function pose(second: number): readonly Float64Array[] {
      const saved: readonly Float64Array[] | undefined = posed.get(second);
      if (saved !== undefined) return saved;
      const placed: readonly Float64Array[] = place(second, reads);
      const copies: Float64Array[] = [];
      for (const one of reads) copies[one] = placed[one]!.slice();
      posed.set(second, copies);
      return copies;
    }
    function motion(from: number, to: number): IRateTime {
      // Each pass over the fit or the entry marks can drop older endpoints.
      for (const second of posed.keys()) if (second < from) posed.delete(second);
      ++sample.epoch;
      const seconds: number = to - from;
      const moving: Map<number, (link: number) => IFrameRates> = new Map();
      return {
        from, to, seconds,
        begun: pose(from),
        ended: pose(to),
        links: (one, link) => {
          let linkRates: ((link: number) => IFrameRates) | undefined = moving.get(one);
          if (linkRates === undefined) {
            linkRates = rateBody(one, from, to);
            moving.set(one, linkRates);
          }
          return linkRates(link);
        },
      };
    }
    /** Bound how far a cubic misses the forces between two seconds, over what is allowed. */
    const missOf: ((from: number, to: number) => IRateMiss) | null = rates && ((from, to) => {
      const seconds: number = to - from;
      const wrenches: readonly IWrenchRates[] = rates(motion(from, to));
      let magnitude: number = 0;
      let [smooth, rough, chord]: [number, number, number] = [0, 0, 0];
      for (const [index, { force, moment }] of wrenches.entries())
        for (const [group, value] of [force, moment].entries()) {
          const allowed: number = limits[2 * index + group]!;
          // What nothing limits is no error.
          if (allowed === Infinity) continue;
          const missed: IRateMiss = missOfRates(value, seconds);
          magnitude = Math.max(magnitude, ((value.terms[0]! + value.rest) / allowed) * (1 + SPARE));
          const bend: number = value.terms[2] ?? Infinity;
          const off: number = bend === Infinity ? Infinity : bend * seconds * seconds / 4 + 2 * value.rest;
          chord = Math.max(chord, (off / allowed) * (1 + SPARE));
          if (missed.smooth > 0) smooth = Math.max(smooth, missed.smooth / allowed);
          if (missed.rough > 0) rough = Math.max(rough, missed.rough / allowed);
        }
      return { smooth, rough, chord, magnitude };
    });
    let fit: IForceFit = last > first
      ? fitForces(read, 6 * law.links.length, knots, signs, limits, missOf)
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
    /** Bound a value of the law between two marks, with the movements that are given. */
    const boundBy = (
      bound: IInfluenceBound | null,
      offset: number,
    ): ((from: number, to: number) => number) | null => bound && ((from, to) => {
      ++sample.epoch;
      const placed: readonly Float64Array[] = place(from, reads);
      const moving: Map<number, (link: number) => IFrameBound> = new Map();
      const linkBounds: ILinkBounds = (one, link) => {
        let linkBound: ((link: number) => IFrameBound) | undefined = moving.get(one);
        if (linkBound === undefined) {
          linkBound = boundLinks(bodies[one]!, boundMove(roots[one]!, from, to), from, to, FRAME_BOUNDS);
          moving.set(one, linkBound);
        }
        return linkBound(link);
      };
      return upperSum(bound(from, to, placed, linkBounds), -offset);
    });
    if (parts && known === undefined && last > first) {
      const { second, open }: IPassing = findPassing(
        (at) => {
          const saved = pulls!.get(at);
          if (saved !== undefined) return saved;
          ++sample.epoch;
          return parts.pull(at, place(at, reads)) - parts.most;
        },
        boundBy(parts.bound, parts.most),
        marks,
      );
      if (open !== null && !undecided.has(source)) {
        undecided.add(source);
        told.push(createFinding(PRODUCER, "undecided", [law.statement, open, parts.most], "a pull that is proved to stay within what the tie bears", `Behind second ${open} it is not proved that the pull of statement ${law.statement} stays within ${parts.most} newtons between the seconds that were read. The tie parts ${second === null ? "at none of them" : `at second ${second}, and nothing shows that it does before`}.`, "Give its ends movements that are known, or let it bear more than the greatest pull.", "warning"));
      }
      if (second !== null) {
        partings.set(source, second);
        fit = second > first ? cutFit(fit, second) : nothing();
      }
    }
    if (inside && within.length === 0 && last > first) {
      const { second, open }: IPassing = findPassing(
        (at) => {
          const saved = centres!.get(at);
          if (saved !== undefined) return saved;
          ++sample.epoch;
          return inside.read(at, place(at, reads))[1];
        },
        boundBy(inside.bound, 0),
        marks,
      );
      if (second !== null) {
        ++sample.epoch;
        within.push([inside.read(second, place(second, reads))[0], second]);
      } else if (open !== null)
        told.push(createFinding(PRODUCER, "undecided", [law.statement, number, open], "a centre that is proved to stay outside of what bounds no volume", `Behind second ${open} it is not proved that the centre of the field of statement ${law.statement} stays outside of the links of body ${number} whose solids bound no volume. It is outside of them at every second that was read.`, "Close the meshes of the body, or give the field a movement that is known.", "warning"));
    }
    if (entry) {
      const crossing = (kind: keyof IEntryBound): ((from: number, to: number) => number) | null => {
        const bound = boundBy(entryBound && entryBound[kind], 0);
        const { depth } = entry;
        if (!depth || !bound) return bound;
        return (from, to) => {
          const quick: number = bound(from, to);
          if (quick <= 0) return quick;
          const last: number = AutoMovieGeometryMath.adjacentFloat64(to, false);
          if (last <= from) return quick;
          const [least, greatest] = depth(motion(from, last));
          return Math.min(quick, kind === "sinks" ? greatest : -least);
        };
      };
      const { second, open, dry } = findImmersion(
        (one) => {
          const saved = depths!.get(one);
          if (saved !== undefined) return saved;
          ++sample.epoch;
          return -entry.read(one, place(one, reads));
        },
        crossing("sinks"),
        crossing("rises"),
        marks,
      );
      if (second !== null)
        entered.push({ second, statement: law.statement, body: number });
      if (open !== null)
        told.push(createFinding(PRODUCER, "undecided", [law.statement, number, open], "a first touch of the surface that is proved to be the first", `Behind second ${open} it is not proved that body ${number} does not touch the fluid of statement ${law.statement} between the seconds that were read. ${dry === undefined ? "" : `It was first found outside at second ${dry}. `}${second === null ? "It comes into it at none of them" : `It is found to come into it at second ${second}, and nothing shows that it does not before`}.`, "Give the surface a movement that is known, or keep the body clear of it.", "warning"));
    }
    for (const [link, second] of within)
      told.push(createFinding(PRODUCER, "missing", [law.statement, number, link, second], "solids that bound a volume", `The centre of the field of statement ${law.statement} is within link ${link} of body ${number} at second ${second}, and no solid of that link bounds a volume, so nothing tells how its mass is spread. It is assumed to lie at the centre of mass.`, "Close a mesh of the link, or give it a solid with a volume."));
    if (fit.miss)
      told.push(createFinding(PRODUCER, "missed", [law.statement, number, fit.miss.second, fit.miss.error], "an error of 1 as a multiple of the allowed one", `The force of statement ${law.statement} on body ${number} is missed by ${fit.miss.error} times the allowed error near second ${fit.miss.second}. The nearest curve is given.`, "Allow a greater error, or smooth what jumps there."));
    if (fit.open !== null) {
      const detail: string = (fit.unproved && fit.unproved.error < Infinity
        ? ` The error bound up to second ${fit.unproved.end} is ${fit.unproved.error} times the tolerance.` : "") +
        (refusal && own.type === "fluid" && own.waves ? ` The ordinary wave precision was used. ${refusal}` : "");
      told.push(createFinding(PRODUCER, "undecided", [law.statement, number, fit.open], "a force that is proved to stay within the tolerance", `Behind second ${fit.open} it is not proved that the curves for statement ${law.statement} on body ${number} stay within the tolerance.${detail} The fit there meets it by an estimate alone.`, "Give everything that the statement reads a movement that is known, smooth what jumps there, or allow a greater error.", "warning"));
    }

    publish(fit);

    function publish(result: IForceFit): void {
      const curves = writeForceCurves(result, 2 * law.links.length, { start, end: until });
      for (const [index, link] of law.links.entries()) {
        applied.push({
          statement: law.statement,
          body: number,
          link,
          force: curves[2 * index]!,
          moment: curves[2 * index + 1]!,
        });
        const doubt: number = law.doubts[index]!;
        if (doubt > 0)
          assumed.push({ statement: law.statement, body: number, link, error: doubt });
      }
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

/** Keep the pieces of a fit up to a second behind its begin. What was missed behind it is no fault any more. */
function cutFit(
  fit: IForceFit,
  second: number,
): IForceFit {
  const { times, coefficients, marks, miss, open }: IForceFit = fit;
  const count: number = times.findIndex((time) => time >= second);
  if (count < 0) return fit;
  return {
    open: open !== null && open < second ? open : null,
    unproved: fit.unproved && fit.unproved.end <= second ? fit.unproved : undefined,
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
